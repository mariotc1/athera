import type { ExerciseSet, WorkoutExercise } from './types';

/** Lo que toca después del descanso: la primera serie sin completar, en el orden del entreno. */
export interface NextUp {
  workoutExercise: WorkoutExercise;
  /** Posición de la serie (1, 2…) y total de series del ejercicio. */
  setNumber: number;
  setCount: number;
  weightKg: number | null;
  reps: number | null;
  /** Si es otro ejercicio distinto del de la última serie completada (cambio de máquina). */
  newExercise: boolean;
}

export function nextUp(exercises: readonly WorkoutExercise[], sets: readonly ExerciseSet[]): NextUp | null {
  const last = sets.filter((s) => s.completed && s.completedAt).sort((a, b) => b.completedAt!.localeCompare(a.completedAt!))[0];
  for (const we of [...exercises].sort((a, b) => a.order - b.order)) {
    if (we.snapshot.type === 'cardio') continue;
    const own = sets.filter((s) => s.workoutExerciseId === we.id).sort((a, b) => a.order - b.order);
    const i = own.findIndex((s) => !s.completed);
    if (i === -1) continue;
    const s = own[i]!;
    return { workoutExercise: we, setNumber: i + 1, setCount: own.length, weightKg: s.weightKg, reps: s.reps, newExercise: last?.workoutExerciseId !== we.id };
  }
  return null;
}
