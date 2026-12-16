import { muscleStats, type AnalyticsInput, type EffortSettings } from './analytics';
import { validUnlocked, type Tier } from './achievements';
import { MUSCLE_GROUP } from './muscles';
import { workoutTotals } from './workoutMetrics';
import type { DateKey, MuscleId, PersonalRecord, TrainingGroup, UnlockedAchievement } from './types';

/**
 * Lo que cuenta una tarjeta para compartir (un entreno, una semana o un mes), calculado solo con
 * entrenos completados. Los músculos van de 0 a 1 respecto al más trabajado, para pintar la figura.
 */
export interface ShareStats {
  workouts: number;
  /** Días distintos con al menos un entreno. */
  activeDates: DateKey[];
  minutes: number;
  sets: number;
  reps: number;
  volumeKg: number;
  muscles: Map<MuscleId, number>;
  /** Grupos más trabajados (por series), de más a menos; como mucho tres. */
  topGroups: TrainingGroup[];
  records: PersonalRecord[];
  medals: { title: string; tier: Tier }[];
}

export interface ShareStatsInput {
  /** Ya filtrado al periodo (o al entreno) que se comparte. */
  data: AnalyticsInput;
  records: readonly PersonalRecord[];
  unlocked: readonly UnlockedAchievement[];
  /** Días que abarca el periodo, para quedarse con récords y medallas de esas fechas. */
  from: DateKey;
  to: DateKey;
  effort: EffortSettings;
}

export function shareStats({ data, records, unlocked, from, to, effort }: ShareStatsInput): ShareStats {
  const done = data.workouts.filter((w) => w.status === 'completed');
  const ids = new Set(done.map((w) => w.id));
  const exercises = data.exercises.filter((e) => ids.has(e.workoutId));
  const sets = data.sets.filter((s) => ids.has(s.workoutId));
  const totals = workoutTotals(exercises, sets);
  const stats = muscleStats({ workouts: done, exercises, sets }, effort);
  const max = Math.max(0, ...[...stats.values()].map((s) => s.workingSets));
  const muscles = new Map<MuscleId, number>();
  const byGroup = new Map<TrainingGroup, number>();
  for (const s of stats.values()) {
    if (s.workingSets <= 0) continue;
    muscles.set(s.muscle, max ? s.workingSets / max : 0);
    const g = MUSCLE_GROUP[s.muscle];
    byGroup.set(g, (byGroup.get(g) ?? 0) + s.workingSets);
  }
  const inPeriod = (iso: string) => iso.slice(0, 10) >= from && iso.slice(0, 10) <= to;
  return {
    workouts: done.length,
    activeDates: [...new Set(done.map((w) => w.date))].sort(),
    minutes: Math.round(done.reduce((a, w) => a + (w.durationSec ?? 0), 0) / 60),
    sets: totals.workingSets,
    reps: totals.totalReps,
    volumeKg: totals.volumeKg,
    muscles,
    topGroups: [...byGroup].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g),
    records: records.filter((r) => ids.has(r.workoutId) && inPeriod(r.achievedAt)),
    medals: validUnlocked(unlocked)
      .filter((m) => inPeriod(m.unlockedAt))
      .map((m) => ({ title: m.family.title, tier: m.tier })),
  };
}
