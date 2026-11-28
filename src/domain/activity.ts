import { addDaysKey, weekStartOf } from './dates';
import { completedExerciseIds, isWorkingSet } from './workoutMetrics';
import type { DateKey, ExerciseSet, ScheduledSession, Workout, WorkoutExercise } from './types';

export type DayKind = 'none' | 'rest' | 'completed' | 'partial' | 'missed' | 'cancelled' | 'other';

export interface DayActivity {
  date: DateKey;
  /** Nivel visual 0-4. */
  level: 0 | 1 | 2 | 3 | 4;
  kind: DayKind;
  workoutIds: string[];
  workingSets: number;
  cardioMinutes: number;
  durationSec: number;
}

/**
 * Carga de actividad de un día: series de trabajo + minutos de cardio / 5.
 * Niveles: 1 (<8), 2 (<16), 3 (<24), 4 (≥24). Un entreno con muy poca actividad siempre tiene al menos nivel 1.
 */
export function activityLevel(workingSets: number, cardioMinutes: number): 0 | 1 | 2 | 3 | 4 {
  const score = workingSets + cardioMinutes / 5;
  if (score <= 0) return 0;
  if (score < 8) return 1;
  if (score < 16) return 2;
  if (score < 24) return 3;
  return 4;
}

export function isPartial(w: Workout, completedExercises: number): boolean {
  return w.plannedExercises !== undefined && completedExercises < w.plannedExercises;
}

/**
 * Actividad por día. Solo los entrenos COMPLETADOS cuentan como actividad: una sesión planificada
 * nunca se cuenta como hecha. Los días sin entreno muestran el estado de lo planificado
 * (cancelado / saltado / sin registrar) o descanso.
 */
export function buildDailyActivity(
  workouts: readonly Workout[],
  exercises: readonly WorkoutExercise[],
  sets: readonly ExerciseSet[],
  sessions: readonly ScheduledSession[],
  today: DateKey,
): Map<DateKey, DayActivity> {
  const map = new Map<DateKey, DayActivity>();
  const get = (date: DateKey) => {
    let d = map.get(date);
    if (!d) {
      d = { date, level: 0, kind: 'none', workoutIds: [], workingSets: 0, cardioMinutes: 0, durationSec: 0 };
      map.set(date, d);
    }
    return d;
  };

  const exByWorkout = new Map<string, WorkoutExercise[]>();
  for (const e of exercises) exByWorkout.set(e.workoutId, [...(exByWorkout.get(e.workoutId) ?? []), e]);
  const setsByWorkout = new Map<string, ExerciseSet[]>();
  for (const s of sets) setsByWorkout.set(s.workoutId, [...(setsByWorkout.get(s.workoutId) ?? []), s]);

  for (const w of workouts) {
    if (w.status !== 'completed') continue;
    const d = get(w.date);
    const wEx = exByWorkout.get(w.id) ?? [];
    const wSets = setsByWorkout.get(w.id) ?? [];
    d.workoutIds.push(w.id);
    d.workingSets += wSets.filter(isWorkingSet).length;
    d.cardioMinutes += wEx.reduce((acc, e) => acc + (e.cardio?.durationSec ?? 0) / 60, 0);
    d.durationSec += w.durationSec ?? 0;
    const partial = isPartial(w, completedExerciseIds(wEx, wSets).size);
    d.kind = d.kind === 'completed' || !partial ? 'completed' : 'partial';
  }
  for (const d of map.values()) {
    if (d.workoutIds.length) d.level = Math.max(1, activityLevel(d.workingSets, d.cardioMinutes)) as DayActivity['level'];
  }

  for (const s of sessions) {
    const d = get(s.date);
    if (d.workoutIds.length) continue;
    if (s.status === 'cancelled' || s.status === 'skipped') d.kind = d.kind === 'none' ? 'cancelled' : d.kind;
    else if (s.status === 'planned' && s.date < today) d.kind = 'missed';
    else if (s.status === 'abandoned') d.kind = 'other';
  }
  return map;
}

/** Celdas de un mes en cuadrícula lunes-domingo (con relleno de días de meses vecinos). */
export function monthGrid(year: number, month: number): DateKey[] {
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  const start = weekStartOf(first);
  const days: DateKey[] = [];
  let d = start;
  const lastMonthDay = new Date(year, month, 0).getDate();
  const last = `${year}-${String(month).padStart(2, '0')}-${String(lastMonthDay).padStart(2, '0')}`;
  while (d <= last || days.length % 7 !== 0) {
    days.push(d);
    d = addDaysKey(d, 1);
  }
  return days;
}
