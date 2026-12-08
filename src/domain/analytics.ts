import { addDaysKey, daysBetween, fromDateKey, toDateKey, weekStartOf } from './dates';
import { MUSCLE_GROUP, MUSCULAR_GROUPS } from './muscles';
import { estimatedOneRepMax, isWorkingSet, setVolumeKg, workoutTotals } from './workoutMetrics';
import type { DateKey, ExerciseSet, MuscleId, PersonalRecord, TrainingGroup, Workout, WorkoutExercise } from './types';
import { MUSCLE_IDS } from './types';
import { addMonths, addYears, startOfMonth } from 'date-fns';

export type Period = 'week' | 'month' | '3m' | '6m' | 'year' | 'custom';

export interface DateRange {
  from: DateKey;
  to: DateKey;
}

/** Rango de fechas de un periodo, terminando hoy. */
export function periodRange(period: Period, today: DateKey, custom?: DateRange): DateRange {
  const d = fromDateKey(today);
  switch (period) {
    case 'week':
      return { from: weekStartOf(today), to: today };
    case 'month':
      return { from: toDateKey(startOfMonth(d)), to: today };
    case '3m':
      return { from: addDaysKey(toDateKey(addMonths(d, -3)), 1), to: today };
    case '6m':
      return { from: addDaysKey(toDateKey(addMonths(d, -6)), 1), to: today };
    case 'year':
      return { from: addDaysKey(toDateKey(addYears(d, -1)), 1), to: today };
    case 'custom':
      return custom && custom.from <= custom.to ? custom : { from: weekStartOf(today), to: today };
  }
}

export interface AnalyticsInput {
  workouts: readonly Workout[];
  exercises: readonly WorkoutExercise[];
  sets: readonly ExerciseSet[];
}

/** Restringe a entrenos completados dentro del rango. */
export function inRange(data: AnalyticsInput, range: DateRange): AnalyticsInput {
  const workouts = data.workouts.filter((w) => w.status === 'completed' && w.date >= range.from && w.date <= range.to);
  const ids = new Set(workouts.map((w) => w.id));
  return { workouts, exercises: data.exercises.filter((e) => ids.has(e.workoutId)), sets: data.sets.filter((s) => ids.has(s.workoutId)) };
}

/** Rango de la misma duración inmediatamente anterior, para comparar periodos de forma justa. */
export function previousRange(range: DateRange): DateRange {
  const days = daysBetween(range.from, range.to) + 1;
  return { from: addDaysKey(range.from, -days), to: addDaysKey(range.from, -1) };
}

/** Variación porcentual redondeada; null si no hay base con la que comparar. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export interface WeekBucket {
  weekStart: DateKey;
  sessions: number;
  activeDays: number;
  workingSets: number;
  volumeKg: number;
  durationSec: number;
}

/** Agregados por semana (lunes) dentro del rango, incluidas las semanas sin actividad. */
export function weeklyBuckets(data: AnalyticsInput, range: DateRange): WeekBucket[] {
  const buckets = new Map<DateKey, WeekBucket & { days: Set<DateKey> }>();
  for (let w = weekStartOf(range.from); w <= range.to; w = addDaysKey(w, 7)) {
    buckets.set(w, { weekStart: w, sessions: 0, activeDays: 0, workingSets: 0, volumeKg: 0, durationSec: 0, days: new Set() });
  }
  const scoped = inRange(data, range);
  for (const w of scoped.workouts) {
    const b = buckets.get(weekStartOf(w.date));
    if (!b) continue;
    const t = workoutTotals(
      scoped.exercises.filter((e) => e.workoutId === w.id),
      scoped.sets.filter((s) => s.workoutId === w.id),
    );
    b.sessions += 1;
    b.days.add(w.date);
    b.workingSets += t.workingSets;
    b.volumeKg += t.volumeKg;
    b.durationSec += w.durationSec ?? 0;
  }
  return [...buckets.values()].map(({ days, ...b }) => ({ ...b, activeDays: days.size, volumeKg: Math.round(b.volumeKg) }));
}

export interface Overview {
  sessions: number;
  activeDays: number;
  workingSets: number;
  volumeKg: number;
  durationSec: number;
  records: number;
  /** Semanas completas que cumplieron el objetivo / semanas completas del rango. */
  consistency: { met: number; total: number };
}

export function overview(data: AnalyticsInput, records: readonly PersonalRecord[], range: DateRange, weeklyTarget: number, today: DateKey): Overview {
  const scoped = inRange(data, range);
  const totals = workoutTotals(scoped.exercises, scoped.sets);
  const weeks = weeklyBuckets(data, range);
  const currentWeek = weekStartOf(today);
  // La semana en curso solo cuenta si ya ha cumplido el objetivo (no se penaliza a mitad de semana).
  const evaluated = weeks.filter((w) => w.weekStart < currentWeek || w.activeDays >= weeklyTarget);
  return {
    sessions: scoped.workouts.length,
    activeDays: new Set(scoped.workouts.map((w) => w.date)).size,
    workingSets: totals.workingSets,
    volumeKg: totals.volumeKg,
    durationSec: scoped.workouts.reduce((a, w) => a + (w.durationSec ?? 0), 0),
    records: records.filter((r) => {
      const d = toDateKey(new Date(r.achievedAt));
      return d >= range.from && d <= range.to;
    }).length,
    consistency: { met: evaluated.filter((w) => w.activeDays >= weeklyTarget).length, total: evaluated.length },
  };
}

// ---------------------------------------------------------------------------
// Series efectivas por músculo
// ---------------------------------------------------------------------------

export interface EffortSettings {
  /** RIR máximo para considerar una serie efectiva. */
  rirThreshold: number;
  /** Si las series sin RIR registrado cuentan como efectivas. */
  countUnknown: boolean;
  /** Contribución de un músculo secundario (0-1). */
  secondaryWeight: number;
}

export type SetEffort = 'warmup' | 'effective' | 'easy' | 'unknown';

/**
 * Clasifica una serie completada:
 * - calentamiento: nunca efectiva;
 * - al fallo o RIR ≤ umbral: efectiva;
 * - RIR > umbral: «fácil» (cuenta como serie de trabajo pero no como efectiva);
 * - sin RIR: esfuerzo desconocido (según preferencia).
 */
export function classifySet(s: Pick<ExerciseSet, 'type' | 'rir' | 'completed'>, settings: EffortSettings): SetEffort | null {
  if (!s.completed) return null;
  if (s.type === 'warmup') return 'warmup';
  if (s.type === 'failure') return 'effective';
  if (s.rir === null) return 'unknown';
  return s.rir <= settings.rirThreshold ? 'effective' : 'easy';
}

export function countsAsEffective(effort: SetEffort | null, settings: EffortSettings): boolean {
  return effort === 'effective' || (effort === 'unknown' && settings.countUnknown);
}

export interface MuscleStats {
  muscle: MuscleId;
  workingSets: number;
  effectiveSets: number;
  unknownEffortSets: number;
  /** Sesiones en las que el músculo fue trabajado como principal. */
  sessions: number;
  lastTrained: DateKey | null;
  lastTrainedAt: string | null;
  /** Series efectivas ponderadas en la última sesión en que se trabajó. */
  lastSessionSets: number;
  lastSessionAvgRir: number | null;
}

export function muscleStats(data: AnalyticsInput, settings: EffortSettings): Map<MuscleId, MuscleStats> {
  const map = new Map<MuscleId, MuscleStats>(
    MUSCLE_IDS.map((m) => [m, { muscle: m, workingSets: 0, effectiveSets: 0, unknownEffortSets: 0, sessions: 0, lastTrained: null, lastTrainedAt: null, lastSessionSets: 0, lastSessionAvgRir: null }]),
  );
  const weById = new Map(data.exercises.map((e) => [e.id, e]));
  const workoutById = new Map(data.workouts.map((w) => [w.id, w]));
  const perWorkout = new Map<string, Map<MuscleId, { sets: number; rirSum: number; rirN: number; primary: boolean }>>();

  for (const s of data.sets) {
    const we = weById.get(s.workoutExerciseId);
    const w = workoutById.get(s.workoutId);
    if (!we || !w || w.status !== 'completed' || we.snapshot.type === 'cardio') continue;
    const effort = classifySet(s, settings);
    if (effort === null || effort === 'warmup') continue;
    const contributions: [MuscleId, number, boolean][] = [
      ...we.snapshot.primaryMuscles.map((m) => [m, 1, true] as [MuscleId, number, boolean]),
      ...we.snapshot.secondaryMuscles.map((m) => [m, settings.secondaryWeight, false] as [MuscleId, number, boolean]),
    ];
    for (const [m, weight, primary] of contributions) {
      const st = map.get(m)!;
      st.workingSets += weight;
      if (countsAsEffective(effort, settings)) st.effectiveSets += weight;
      if (effort === 'unknown') st.unknownEffortSets += weight;
      const pw = perWorkout.get(w.id) ?? new Map();
      const cur = pw.get(m) ?? { sets: 0, rirSum: 0, rirN: 0, primary: false };
      cur.sets += weight;
      if (s.rir !== null) {
        cur.rirSum += s.rir;
        cur.rirN += 1;
      }
      cur.primary ||= primary;
      pw.set(m, cur);
      perWorkout.set(w.id, pw);
    }
  }

  const ordered = [...perWorkout.keys()].map((id) => workoutById.get(id)!).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  for (const w of ordered) {
    for (const [m, v] of perWorkout.get(w.id)!) {
      const st = map.get(m)!;
      if (v.primary) st.sessions += 1;
      st.lastTrained = w.date;
      st.lastTrainedAt = w.endedAt ?? w.startedAt;
      st.lastSessionSets = Math.round(v.sets * 10) / 10;
      st.lastSessionAvgRir = v.rirN ? Math.round((v.rirSum / v.rirN) * 10) / 10 : null;
    }
  }
  for (const st of map.values()) {
    st.workingSets = Math.round(st.workingSets * 10) / 10;
    st.effectiveSets = Math.round(st.effectiveSets * 10) / 10;
    st.unknownEffortSets = Math.round(st.unknownEffortSets * 10) / 10;
  }
  return map;
}

/**
 * Agrega por grupo de entrenamiento tomando el MÁXIMO entre los músculos del grupo. Aproxima
 * «series que llegaron al grupo» sin contar dos veces un remo que trabaja dorsales y espalda alta.
 */
export function groupStats(stats: Map<MuscleId, MuscleStats>): { group: TrainingGroup; effectiveSets: number; workingSets: number; sessions: number }[] {
  return MUSCULAR_GROUPS.map((g) => {
    const members = [...stats.values()].filter((s) => MUSCLE_GROUP[s.muscle] === g);
    return {
      group: g,
      effectiveSets: Math.max(0, ...members.map((m) => m.effectiveSets)),
      workingSets: Math.max(0, ...members.map((m) => m.workingSets)),
      sessions: Math.max(0, ...members.map((m) => m.sessions)),
    };
  });
}

// ---------------------------------------------------------------------------
// Progresión por ejercicio
// ---------------------------------------------------------------------------

export interface ExerciseSessionPoint {
  workoutId: string;
  date: DateKey;
  topWeightKg: number | null;
  topWeightReps: number | null;
  maxReps: number;
  bestE1rm: number | null;
  volumeKg: number;
  workingSets: number;
}

export function exerciseProgress(exerciseId: string, data: AnalyticsInput): ExerciseSessionPoint[] {
  const workoutById = new Map(data.workouts.filter((w) => w.status === 'completed').map((w) => [w.id, w]));
  const weIds = new Set(data.exercises.filter((e) => e.exerciseId === exerciseId && workoutById.has(e.workoutId)).map((e) => e.id));
  const byWorkout = new Map<string, ExerciseSet[]>();
  for (const s of data.sets) if (weIds.has(s.workoutExerciseId) && isWorkingSet(s)) byWorkout.set(s.workoutId, [...(byWorkout.get(s.workoutId) ?? []), s]);
  const points: ExerciseSessionPoint[] = [];
  for (const [wid, sets] of byWorkout) {
    const w = workoutById.get(wid)!;
    let top: ExerciseSet | null = null;
    let bestE1rm: number | null = null;
    for (const s of sets) {
      if ((s.weightKg ?? 0) > (top?.weightKg ?? 0) || (top && s.weightKg === top.weightKg && (s.reps ?? 0) > (top.reps ?? 0))) top = s;
      const e = estimatedOneRepMax(s.weightKg, s.reps);
      if (e !== null && (bestE1rm === null || e > bestE1rm)) bestE1rm = e;
    }
    points.push({
      workoutId: wid,
      date: w.date,
      topWeightKg: top?.weightKg && top.weightKg > 0 ? top.weightKg : null,
      topWeightReps: top?.weightKg && top.weightKg > 0 ? top.reps : null,
      maxReps: Math.max(0, ...sets.map((s) => s.reps ?? 0)),
      bestE1rm,
      volumeKg: Math.round(sets.reduce((a, s) => a + setVolumeKg(s), 0) * 10) / 10,
      workingSets: sets.length,
    });
  }
  return points.sort((a, b) => a.date.localeCompare(b.date));
}

// ---------------------------------------------------------------------------
// Rachas
// ---------------------------------------------------------------------------

export interface StreakInfo {
  /** Semanas consecutivas cumpliendo el objetivo (la semana en curso suma si ya lo cumple). */
  current: number;
  best: number;
  thisWeekActiveDays: number;
  target: number;
}

/**
 * Racha semanal: cuenta semanas seguidas con al menos `target` días activos.
 * Los días de descanso no rompen la racha; la semana en curso no la rompe mientras no termine.
 */
export function weeklyStreak(activeDates: Iterable<DateKey>, target: number, today: DateKey): StreakInfo {
  const perWeek = new Map<DateKey, Set<DateKey>>();
  for (const d of activeDates) {
    if (d > today) continue;
    const w = weekStartOf(d);
    perWeek.set(w, (perWeek.get(w) ?? new Set()).add(d));
  }
  const met = (w: DateKey) => (perWeek.get(w)?.size ?? 0) >= target;
  const currentWeek = weekStartOf(today);
  let current = met(currentWeek) ? 1 : 0;
  for (let w = addDaysKey(currentWeek, -7); met(w); w = addDaysKey(w, -7)) current += 1;

  let best = 0;
  const weeks = [...perWeek.keys()].sort();
  if (weeks.length) {
    let run = 0;
    for (let w = weeks[0]!; w <= currentWeek; w = addDaysKey(w, 7)) {
      run = met(w) ? run + 1 : 0;
      best = Math.max(best, run);
    }
  }
  return { current, best: Math.max(best, current), thisWeekActiveDays: perWeek.get(currentWeek)?.size ?? 0, target };
}

/** Días desde una fecha (null si no hay fecha). */
export function daysSince(date: DateKey | null, today: DateKey): number | null {
  return date ? daysBetween(date, today) : null;
}
