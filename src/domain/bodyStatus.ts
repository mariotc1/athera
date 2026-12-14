import type { FatigueLevel, RecoveryEstimate } from './coach/recoveryEstimates';
import { MUSCLE_IDS, type DateKey, type MuscleId } from './types';

/**
 * Estado de cada músculo contado como lo entendería cualquiera: cuánto hace que lo entrenaste,
 * cuánto suele necesitar y cuándo estará listo. Se apoya en `recoveryEstimates` (la misma
 * heurística del coach) y nunca afirma un estado fisiológico: es una estimación.
 */
export type BodyState = 'recent' | 'recovering' | 'ready' | 'rested';

export interface MuscleStatus {
  muscle: MuscleId;
  state: BodyState;
  hoursSince: number | null;
  windowHours: number | null;
  /** Horas que faltan para cumplir la ventana orientativa (0 si ya se cumplió). */
  hoursLeft: number;
  readyAt: Date | null;
  /** Nivel de carga ahora (null si no lo has entrenado estos días). */
  level: FatigueLevel | null;
  /** Fatiga actual en series duras equivalentes. */
  fatigue: number;
  /** La última sesión que lo cargó: cuánto y con qué ejercicios (y si fue principal o secundario). */
  last: Pick<RecoveryEstimate, 'lastSessionSets' | 'primary' | 'lastSession'> | null;
}

/** Días hacia atrás que mira el estado del cuerpo (más allá, el músculo se considera descansado). */
export const BODY_LOOKBACK_DAYS = 6;

export function bodyStatus(estimates: readonly RecoveryEstimate[], now: Date): Map<MuscleId, MuscleStatus> {
  const byMuscle = new Map(estimates.map((e) => [e.muscle, e]));
  const out = new Map<MuscleId, MuscleStatus>();
  for (const muscle of MUSCLE_IDS) {
    const e = byMuscle.get(muscle);
    if (!e) {
      out.set(muscle, { muscle, state: 'rested', hoursSince: null, windowHours: null, hoursLeft: 0, readyAt: null, level: null, fatigue: 0, last: null });
      continue;
    }
    const hoursLeft = e.hoursLeft;
    const state: BodyState = e.state === 'recent' ? 'recent' : e.state === 'recovering' ? 'recovering' : 'ready';
    out.set(muscle, {
      muscle,
      state,
      hoursSince: e.hoursSince,
      windowHours: e.windowHours,
      hoursLeft,
      readyAt: hoursLeft ? new Date(now.getTime() + hoursLeft * 3_600_000) : null,
      level: e.level,
      fatigue: e.fatigue,
      last: { lastSessionSets: e.lastSessionSets, primary: e.primary, lastSession: e.lastSession },
    });
  }
  return out;
}

export function isRecovering(s: MuscleStatus): boolean {
  return s.state === 'recent' || s.state === 'recovering';
}

/** Músculos que aún se recuperan, del que más le falta al que menos. */
export function recoveringMuscles(status: Map<MuscleId, MuscleStatus>): MuscleStatus[] {
  return [...status.values()].filter(isRecovering).sort((a, b) => b.hoursLeft - a.hoursLeft);
}

/** "28 h" hasta dos días; después, en días. */
export function formatAgo(hours: number): string {
  if (hours < 48) return `${Math.max(1, Math.round(hours))} h`;
  return `${Math.round(hours / 24)} días`;
}

function partOfDay(d: Date): string {
  const h = d.getHours();
  if (h < 6) return 'de madrugada';
  if (h < 13) return 'por la mañana';
  if (h < 20) return 'por la tarde';
  return 'por la noche';
}

const WEEKDAY = new Intl.DateTimeFormat('es-ES', { weekday: 'long' });

/** Cuándo estará listo, en lenguaje natural: "en 3 h", "esta noche", "mañana por la tarde", "el jueves". */
export function readyWhen(readyAt: Date, now: Date): string {
  const hours = (readyAt.getTime() - now.getTime()) / 3_600_000;
  if (hours <= 4) return `en unas ${Math.max(1, Math.round(hours))} h`;
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(readyAt) - day(now)) / 86_400_000);
  if (days === 0) return readyAt.getHours() >= 20 ? 'esta noche' : `hoy ${partOfDay(readyAt)}`;
  if (days === 1) return readyAt.getHours() < 6 ? 'esta noche' : `mañana ${partOfDay(readyAt)}`;
  return `el ${WEEKDAY.format(readyAt)}`;
}

/** Titular y explicación de un músculo, sin jerga. */
export function statusText(s: MuscleStatus, now: Date): { title: string; body: string } {
  if (s.state === 'rested' || s.hoursSince === null || s.windowHours === null) {
    return { title: 'Descansado', body: `No lo has entrenado en los últimos ${BODY_LOOKBACK_DAYS} días. Puedes trabajarlo cuando quieras.` };
  }
  const ago = `Lo cargaste hace ${formatAgo(s.hoursSince)}`;
  if (s.state === 'ready') return { title: 'Listo para entrenar', body: `${ago} y esa carga ya se ha disipado.` };
  return {
    title: `Le quedan unas ${Math.max(1, Math.round(s.hoursLeft))} h`,
    body: `${ago}; con esa carga necesita unas ${s.windowHours} h. Estará listo ${readyWhen(s.readyAt!, now)}.`,
  };
}

/** Series ponderadas que una sesión pide a un músculo para considerar que lo carga de verdad. */
export const CONFLICT_SETS = 3;

/** Momento de referencia de un día de entreno: ahora si es hoy (o ya pasó), o las 17:00 de ese día. */
export function trainingMoment(date: DateKey, now: Date): Date {
  const at = new Date(`${date}T17:00:00`);
  return at.getTime() < now.getTime() ? now : at;
}

/**
 * Músculos que una sesión cargaría (al menos `CONFLICT_SETS` series ponderadas) antes de que
 * terminen su descanso orientativo. Es la única regla de «aún se recupera» de la app: la usan
 * Atlas, el coach y el plan, así nunca se contradicen.
 */
export function sessionConflicts(plannedSets: ReadonlyMap<MuscleId, number>, status: ReadonlyMap<MuscleId, MuscleStatus>, at: Date): MuscleStatus[] {
  const out: MuscleStatus[] = [];
  for (const [muscle, sets] of plannedSets) {
    const s = status.get(muscle);
    if (!s?.readyAt || sets < CONFLICT_SETS || s.readyAt.getTime() <= at.getTime()) continue;
    out.push(s);
  }
  return out.sort((a, b) => b.readyAt!.getTime() - a.readyAt!.getTime());
}
