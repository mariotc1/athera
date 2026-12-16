import { describe, expect, it } from 'vitest';
import { nextUp } from '../nextUp';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

describe('nextUp', () => {
  const w = workout({ status: 'in_progress' });
  const bench = workoutExercise(w.id, 'bench', { order: 0 });
  const row = workoutExercise(w.id, 'row', { order: 1 });
  const run = workoutExercise(w.id, 'run', { order: 2, snapshot: snapshot({ type: 'cardio' }) });

  it('sigue con la siguiente serie del mismo ejercicio', () => {
    const sets = [set(bench, 60, 8, { order: 0, completedAt: '2026-12-16T10:00:00.000Z' }), set(bench, 60, 8, { order: 1, completed: false, completedAt: null }), set(row, 50, 10, { order: 0, completed: false, completedAt: null })];
    expect(nextUp([row, bench], sets)).toMatchObject({ workoutExercise: { id: bench.id }, setNumber: 2, setCount: 2, weightKg: 60, reps: 8, newExercise: false });
  });

  it('avisa del cambio de ejercicio y salta el cardio', () => {
    const sets = [set(bench, 60, 8, { order: 0, completedAt: '2026-12-16T10:00:00.000Z' }), set(row, 50, 10, { order: 0, completed: false, completedAt: null })];
    expect(nextUp([bench, row, run], sets)).toMatchObject({ workoutExercise: { id: row.id }, setNumber: 1, newExercise: true });
    expect(nextUp([bench, run], sets.slice(0, 1))).toBeNull();
  });
});
