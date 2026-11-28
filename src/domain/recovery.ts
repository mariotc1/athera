import { MUSCLE_SIZE, type MuscleSize } from './muscles';
import type { MuscleId } from './types';

/**
 * Heurística de recuperación (documentada en docs/METHODOLOGY.md).
 *
 * No existe una regla universal de 48 h. Estimamos una ventana orientativa entre estímulos
 * exigentes para un mismo músculo a partir de:
 * - tamaño relativo del músculo,
 * - número de series efectivas acumuladas,
 * - proximidad al fallo (RIR medio) cuando se conoce,
 * - energía reportada por el usuario al terminar la sesión,
 * - un multiplicador global configurable.
 *
 * El resultado es una ESTIMACIÓN; nunca se presenta como estado fisiológico real.
 */
export const BASE_RECOVERY_HOURS: Record<MuscleSize, number> = { small: 36, medium: 48, large: 60 };

export interface RecoveryInputs {
  sets: number;
  avgRir?: number | null;
  /** Energía 1-5 reportada al terminar. */
  energy?: number | null;
  multiplier?: number;
}

export function setsFactor(sets: number): number {
  if (sets <= 3) return 0.75;
  if (sets <= 6) return 0.9;
  if (sets <= 10) return 1;
  if (sets <= 15) return 1.15;
  return 1.3;
}

export function rirFactor(avgRir: number | null | undefined): number {
  if (avgRir === null || avgRir === undefined) return 1;
  if (avgRir <= 1) return 1.15;
  if (avgRir <= 3) return 1;
  return 0.85;
}

export function energyFactor(energy: number | null | undefined): number {
  if (energy === 1) return 1.2;
  if (energy === 2) return 1.1;
  return 1;
}

export function recoveryWindowHours(muscle: MuscleId, input: RecoveryInputs): number {
  const base = BASE_RECOVERY_HOURS[MUSCLE_SIZE[muscle]];
  const h = base * setsFactor(input.sets) * rirFactor(input.avgRir) * energyFactor(input.energy) * (input.multiplier ?? 1);
  return Math.round(h);
}

export type RecoveryState = 'recent' | 'recovering' | 'likely_ready' | 'no_data';

/** Clasifica el tiempo transcurrido respecto a la ventana estimada. */
export function recoveryState(hoursSince: number | null, windowHours: number): RecoveryState {
  if (hoursSince === null) return 'no_data';
  if (hoursSince < windowHours * 0.5) return 'recent';
  if (hoursSince < windowHours) return 'recovering';
  return 'likely_ready';
}
