import type { ExerciseSet, ExerciseSnapshot, SetType, Workout, WorkoutExercise } from '@/domain/types';

let seq = 0;
const nextId = (p: string) => `${p}${++seq}`;

export function snapshot(partial: Partial<ExerciseSnapshot> = {}): ExerciseSnapshot {
  return { nameEs: 'Press de banca', primaryMuscles: ['chest'], secondaryMuscles: ['triceps', 'front_delts'], category: 'chest', equipment: ['barbell'], type: 'weight_reps', ...partial };
}

export function workout(partial: Partial<Workout> = {}): Workout {
  const id = partial.id ?? nextId('w');
  return { id, name: 'Entreno', date: '2026-11-20', status: 'completed', kind: 'strength', startedAt: '2026-11-20T10:00:00.000Z', endedAt: '2026-11-20T11:00:00.000Z', createdAt: '', updatedAt: '', ...partial };
}

export function workoutExercise(workoutId: string, exerciseId: string, partial: Partial<WorkoutExercise> = {}): WorkoutExercise {
  return { id: nextId('we'), workoutId, exerciseId, order: 0, snapshot: snapshot(), restSec: 90, createdAt: '', ...partial };
}

export function set(we: WorkoutExercise, weightKg: number | null, reps: number | null, partial: Partial<ExerciseSet> & { type?: SetType } = {}): ExerciseSet {
  return {
    id: nextId('s'), workoutId: we.workoutId, workoutExerciseId: we.id, exerciseId: we.exerciseId, order: 0,
    type: 'working', weightKg, reps, rir: null, rpe: null, durationSec: null, completed: true, completedAt: '2026-11-20T10:10:00.000Z', ...partial,
  };
}
