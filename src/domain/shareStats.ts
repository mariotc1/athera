import { muscleStats, type AnalyticsInput, type EffortSettings } from './analytics';
import { validUnlocked, type AchievementIcon, type Tier } from './achievements';
import { MUSCLE_GROUP } from './muscles';
import type { FatigueLevel } from './coach/recoveryEstimates';
import { workoutTotals } from './workoutMetrics';
import type { DateKey, MuscleId, PersonalRecord, TrainingGroup, UnlockedAchievement } from './types';

/**
 * Lo que cuenta una tarjeta para compartir (un entreno, una semana o un mes), calculado solo con
 * entrenos completados. Cada músculo lleva su nivel de carga (ver `loadLevelOf`) para pintar la figura.
 */
export type ShareLoad = 'light' | 'moderate' | 'high';

/**
 * Series ponderadas (los secundarios cuentan una fracción) a partir de las que un músculo está
 * «cargado» o «muy cargado»: en una sesión, las mismas cifras que el mapa del cuerpo (3,5 y 6);
 * en una semana, la zona media y alta de las series semanales habituales por músculo (8 y 14).
 */
export const LOAD_THRESHOLDS = { session: [3.5, 6], week: [8, 14] } as const;

export function loadLevelOf(sets: number, scope: keyof typeof LOAD_THRESHOLDS): ShareLoad {
  const [moderate, high] = LOAD_THRESHOLDS[scope];
  return sets >= high ? 'high' : sets >= moderate ? 'moderate' : 'light';
}

export interface ShareStats {
  workouts: number;
  /** Días distintos con al menos un entreno. */
  activeDates: DateKey[];
  minutes: number;
  sets: number;
  reps: number;
  volumeKg: number;
  /** Series ponderadas por músculo trabajado. */
  muscleSets: Map<MuscleId, number>;
  /** Grupos más trabajados (por series), de más a menos; como mucho tres. */
  topGroups: TrainingGroup[];
  records: PersonalRecord[];
  medals: { title: string; tier: Tier; icon: AchievementIcon }[];
  /**
   * Cómo quedó cada músculo al terminar (solo en la tarjeta de un entreno): el mismo cálculo que el
   * mapa de Progreso, así lo que compartes es lo que ves en la app.
   */
  bodyAfter?: Map<MuscleId, FatigueLevel>;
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
  bodyAfter?: Map<MuscleId, FatigueLevel>;
}

export function shareStats({ data, records, unlocked, from, to, effort, bodyAfter }: ShareStatsInput): ShareStats {
  const done = data.workouts.filter((w) => w.status === 'completed');
  const ids = new Set(done.map((w) => w.id));
  const exercises = data.exercises.filter((e) => ids.has(e.workoutId));
  const sets = data.sets.filter((s) => ids.has(s.workoutId));
  const totals = workoutTotals(exercises, sets);
  const stats = muscleStats({ workouts: done, exercises, sets }, effort);
  const muscleSets = new Map<MuscleId, number>();
  const byGroup = new Map<TrainingGroup, number>();
  for (const s of stats.values()) {
    if (s.workingSets <= 0) continue;
    muscleSets.set(s.muscle, s.workingSets);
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
    muscleSets,
    topGroups: [...byGroup].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g),
    records: records.filter((r) => ids.has(r.workoutId) && inPeriod(r.achievedAt)),
    medals: validUnlocked(unlocked)
      .filter((m) => inPeriod(m.unlockedAt))
      .map((m) => ({ title: m.family.title, tier: m.tier, icon: m.family.icon })),
    bodyAfter,
  };
}
