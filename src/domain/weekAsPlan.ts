import { addDaysKey, weekdayOf, weekStartOf } from './dates';
import { groupsFromSnapshots, inferSessionKind } from './planning';
import { defaultSessionName } from './sessionPresets';
import type { DateKey, ExerciseSet, PlannedExercise, SessionKind, TrainingGroup, Weekday, Workout, WorkoutExercise } from './types';

/**
 * Lo entrenado, convertido en plan:
 * - «Guarda esta semana como tu plan»: los entrenos de la semana se vuelven sesiones que se
 *   repiten cada semana, el mismo día.
 * - «¿Guardo los cambios en tu plan?»: si al entrenar una sesión planificada cambiaste ejercicios
 *   u orden, se puede actualizar la sesión del plan con lo que hiciste.
 */

export interface TrainingData {
  workouts: readonly Workout[];
  exercises: readonly WorkoutExercise[];
  sets: readonly ExerciseSet[];
}

const effective = (s: ExerciseSet) => s.completed && s.type !== 'warmup';

/** Ejercicios realmente hechos en un entreno (con al menos una serie completada), en su orden. */
export function doneExercises(exercises: readonly WorkoutExercise[], sets: readonly ExerciseSet[]): WorkoutExercise[] {
  return [...exercises].sort((a, b) => a.order - b.order).filter((we) => sets.some((s) => s.workoutExerciseId === we.id && effective(s)));
}

/**
 * Prescripción a partir de lo hecho: tantas series como completaste, el rango de repeticiones que
 * tenías planificado (o, si no, el que hiciste, con al menos dos de margen para progresar) y tu
 * descanso. Si el ejercicio ya estaba en el plan, se conserva su prescripción.
 */
export function plannedFromDone(exercises: readonly WorkoutExercise[], sets: readonly ExerciseSet[], keep: readonly PlannedExercise[] = []): PlannedExercise[] {
  return doneExercises(exercises, sets).map((we, i) => {
    const previous = keep.find((p) => p.exerciseId === we.exerciseId);
    const key = `${we.exerciseId}-${i}`;
    if (previous) return { ...previous, key };
    const own = sets.filter((s) => s.workoutExerciseId === we.id && effective(s));
    if (we.snapshot.type === 'cardio') {
      const sec = we.cardio?.durationSec ?? own.reduce((n, s) => n + (s.durationSec ?? 0), 0);
      return { key, exerciseId: we.exerciseId, sets: 1, repsMin: 0, repsMax: 0, restSec: 0, durationMin: Math.max(5, Math.round(sec / 60) || 20) };
    }
    const count = Math.min(6, Math.max(1, own.length));
    if (we.snapshot.type === 'duration') {
      const avg = own.reduce((n, s) => n + (s.durationSec ?? 0), 0) / Math.max(1, own.length);
      return { key, exerciseId: we.exerciseId, sets: count, repsMin: 0, repsMax: 0, restSec: we.restSec, durationMin: Math.max(10, avg) / 60 };
    }
    const reps = own.map((s) => s.reps ?? 0).filter((r) => r > 0);
    const lo = we.plannedRepsMin ?? (reps.length ? Math.min(...reps) : 8);
    const hi = we.plannedRepsMax ?? Math.max(reps.length ? Math.max(...reps) : 12, lo + 2);
    return { key, exerciseId: we.exerciseId, sets: count, repsMin: lo, repsMax: hi, restSec: we.restSec };
  });
}

const GENERIC_NAMES = new Set(['entrenamiento', 'entrenamiento libre', 'entreno', 'entreno libre']);

export interface WeekSession {
  weekday: Weekday;
  workoutId: string;
  name: string;
  kind: SessionKind;
  groups: TrainingGroup[];
  exercises: PlannedExercise[];
}

/** Entrenos completados de la semana (lunes a domingo) convertidos en sesiones del plan. */
export function weekAsPlan(data: TrainingData, weekStart: DateKey): WeekSession[] {
  const end = addDaysKey(weekStart, 6);
  return data.workouts
    .filter((w) => w.status === 'completed' && w.date >= weekStart && w.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startedAt.localeCompare(b.startedAt))
    .map((w) => {
      const exercises = data.exercises.filter((e) => e.workoutId === w.id);
      const sets = data.sets.filter((s) => s.workoutId === w.id);
      const planned = plannedFromDone(exercises, sets);
      const groups = groupsFromSnapshots(doneExercises(exercises, sets).map((e) => e.snapshot));
      const kind = inferSessionKind(groups);
      // Un entreno libre se llama «Entrenamiento»: en el plan, mejor por lo que trabaja.
      const name = GENERIC_NAMES.has(w.name.trim().toLowerCase()) ? defaultSessionName(groups, kind) : w.name;
      return { weekday: weekdayOf(w.date), workoutId: w.id, name, kind, groups, exercises: planned };
    })
    .filter((s) => s.exercises.length > 0);
}

/**
 * Atlas lo propone el último día de la semana (domingo), solo a quien no tiene plan semanal,
 * con al menos dos entrenos esa semana y si no lo ha descartado ya esa misma semana.
 */
export function shouldOfferWeekAsPlan({ today, hasPlan, sessions, dismissedWeek }: { today: DateKey; hasPlan: boolean; sessions: number; dismissedWeek?: DateKey | null }): boolean {
  return !hasPlan && weekdayOf(today) === 6 && sessions >= 2 && dismissedWeek !== weekStartOf(today);
}

export interface SessionChanges {
  added: string[];
  removed: string[];
  reordered: boolean;
}

/** Qué cambió entre la sesión del plan y lo que se hizo (ejercicios añadidos, quitados u orden). */
export function sessionChanges(planned: readonly PlannedExercise[], done: readonly WorkoutExercise[]): SessionChanges {
  const plannedIds = planned.map((p) => p.exerciseId);
  const doneIds = done.map((d) => d.exerciseId);
  const added = doneIds.filter((id) => !plannedIds.includes(id));
  const removed = plannedIds.filter((id) => !doneIds.includes(id));
  const common = doneIds.filter((id) => plannedIds.includes(id));
  const reordered = common.join() !== plannedIds.filter((id) => doneIds.includes(id)).join();
  return { added, removed, reordered };
}

export const hasChanges = (c: SessionChanges) => c.added.length > 0 || c.removed.length > 0 || c.reordered;
