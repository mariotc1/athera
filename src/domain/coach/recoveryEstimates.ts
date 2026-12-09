import { addDaysKey, hoursBetween } from '../dates';
import { inRange, muscleStats, type AnalyticsInput, type EffortSettings } from '../analytics';
import { recoveryState, recoveryWindowHours, type RecoveryState } from '../recovery';
import type { DateKey, MuscleId } from '../types';

export interface RecoveryEstimate {
  muscle: MuscleId;
  hoursSince: number;
  windowHours: number;
  state: RecoveryState;
  /** Series ponderadas de la sesión que marca la recuperación (principal = 1, secundario = peso configurado). */
  lastSessionSets: number;
  /** Si la sesión que marca la recuperación lo trabajó como músculo principal. */
  primary: boolean;
}

/** Por debajo de esta carga ponderada una sesión no se considera fatigante para el músculo. */
export const MIN_FATIGUE_SETS = 1;

/**
 * Estimación orientativa por músculo (nunca un estado fisiológico real).
 *
 * Cada sesión reciente genera, para cada músculo que trabajó, su propia ventana de recuperación
 * según el tamaño del músculo, las series ponderadas (un músculo secundario suma solo una
 * fracción de cada serie), el RIR medio y la energía registrada. Manda la sesión cuya ventana
 * termina más tarde: así un roce ligero como secundario nunca «borra» la fatiga de una sesión
 * dura anterior. Es el criterio conservador que comparten el mapa, Atlas, el coach y el plan.
 */
export function recoveryEstimates(data: AnalyticsInput, effort: EffortSettings, multiplier: number, today: DateKey, now: Date, days = 6): RecoveryEstimate[] {
  const scoped = inRange(data, { from: addDaysKey(today, -days), to: today });
  const binding = new Map<MuscleId, RecoveryEstimate & { readyAt: number }>();
  for (const w of scoped.workouts) {
    const single = { workouts: [w], exercises: scoped.exercises.filter((e) => e.workoutId === w.id), sets: scoped.sets.filter((s) => s.workoutId === w.id) };
    const end = w.endedAt ?? w.startedAt;
    for (const st of muscleStats(single, effort).values()) {
      if (st.lastSessionSets < MIN_FATIGUE_SETS) continue;
      const windowHours = recoveryWindowHours(st.muscle, { sets: st.lastSessionSets, avgRir: st.lastSessionAvgRir, energy: w.feedback?.energy ?? null, multiplier });
      const readyAt = Date.parse(end) + windowHours * 3_600_000;
      const prev = binding.get(st.muscle);
      if (prev && prev.readyAt >= readyAt) continue;
      const hoursSince = Math.max(0, Math.round(hoursBetween(end, now)));
      binding.set(st.muscle, { muscle: st.muscle, hoursSince, windowHours, state: recoveryState(hoursSince, windowHours), lastSessionSets: st.lastSessionSets, primary: st.sessions > 0, readyAt });
    }
  }
  return [...binding.values()]
    .map(({ readyAt: _readyAt, ...e }) => e)
    .sort((a, b) => a.hoursSince / a.windowHours - b.hoursSince / b.windowHours);
}
