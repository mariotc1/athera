import { addDaysKey, hoursBetween } from '../dates';
import { inRange, muscleStats, type AnalyticsInput, type EffortSettings } from '../analytics';
import { recoveryState, recoveryWindowHours, type RecoveryState } from '../recovery';
import type { DateKey, MuscleId } from '../types';

export interface RecoveryEstimate {
  muscle: MuscleId;
  hoursSince: number;
  windowHours: number;
  state: RecoveryState;
  lastSessionSets: number;
}

/** Estimación orientativa por músculo trabajado en los últimos días (nunca un estado fisiológico real). */
export function recoveryEstimates(data: AnalyticsInput, effort: EffortSettings, multiplier: number, today: DateKey, now: Date, days = 6): RecoveryEstimate[] {
  const scoped = inRange(data, { from: addDaysKey(today, -days), to: today });
  const energy = new Map(scoped.workouts.map((w) => [w.date, w.feedback?.energy ?? null]));
  const out: RecoveryEstimate[] = [];
  for (const st of muscleStats(scoped, effort).values()) {
    if (!st.lastTrainedAt || st.lastSessionSets < 1) continue;
    const hoursSince = Math.max(0, Math.round(hoursBetween(st.lastTrainedAt, now)));
    const windowHours = recoveryWindowHours(st.muscle, { sets: st.lastSessionSets, avgRir: st.lastSessionAvgRir, energy: energy.get(st.lastTrained!) ?? null, multiplier });
    out.push({ muscle: st.muscle, hoursSince, windowHours, state: recoveryState(hoursSince, windowHours), lastSessionSets: st.lastSessionSets });
  }
  return out.sort((a, b) => a.hoursSince / a.windowHours - b.hoursSince / b.windowHours);
}
