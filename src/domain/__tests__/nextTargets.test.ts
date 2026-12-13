import { describe, expect, it } from 'vitest';
import { loadIncrementKg, nextTargets } from '@/domain/nextTargets';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

const increment = () => 2.5;

describe('próximo objetivo', () => {
  const w1 = workout({ date: '2026-11-10' });
  const w2 = workout({ date: '2026-11-17' });
  const bench1 = workoutExercise(w1.id, 'bench', { plannedRepsMin: 6, plannedRepsMax: 10 });
  const bench2 = workoutExercise(w2.id, 'bench', { plannedRepsMin: 6, plannedRepsMax: 10 });
  const curl = workoutExercise(w2.id, 'curl', { snapshot: snapshot({ nameEs: 'Curl' }) });
  const pull = workoutExercise(w2.id, 'pull', { snapshot: snapshot({ nameEs: 'Dominadas', type: 'bodyweight_reps' }) });
  const old = workoutExercise(workout({ id: 'old', date: '2026-09-01' }).id, 'old');
  const data = {
    workouts: [w1, w2, workout({ id: 'old', date: '2026-09-01' })],
    exercises: [bench1, bench2, curl, pull, old],
    sets: [set(bench1, 60, 10), set(bench2, 60, 10), set(curl, 20, 9), set(pull, null, 7), set(old, 50, 5)],
  };
  const targets = new Map(nextTargets(data, { today: '2026-11-20', increment }).map((t) => [t.exerciseId, t]));

  it('al llegar al techo del rango sube peso y vuelve al suelo', () => {
    expect(targets.get('bench')).toMatchObject({ next: { weightKg: 62.5, reps: 6 }, reason: 'more_weight', flatSessions: 1 });
  });

  it('por debajo del techo pide una repetición más con el mismo peso', () => {
    expect(targets.get('curl')).toMatchObject({ next: { weightKg: 20, reps: 10 }, reason: 'more_reps' });
  });

  it('sin carga progresa en repeticiones', () => {
    expect(targets.get('pull')).toMatchObject({ next: { weightKg: null, reps: 8 }, reason: 'more_reps' });
  });

  it('ignora ejercicios de hace más de cuatro semanas y prioriza los indicados', () => {
    expect(targets.has('old')).toBe(false);
    expect(nextTargets(data, { today: '2026-11-20', increment, priority: ['pull'] })[0]!.exerciseId).toBe('pull');
  });

  it('si solo la primera serie llega al techo, mantiene el peso hasta hacerlo en todas', () => {
    const w = workout({ date: '2026-11-18' });
    const row = workoutExercise(w.id, 'row', { plannedRepsMin: 8, plannedRepsMax: 12 });
    const d = { workouts: [w], exercises: [row], sets: [set(row, 50, 12), set(row, 50, 10), set(row, 50, 9)] };
    expect(nextTargets(d, { today: '2026-11-20', increment })[0]).toMatchObject({ next: { weightKg: 50, reps: 12 }, reason: 'all_sets' });
    const all = { ...d, sets: [set(row, 50, 12), set(row, 50, 12), set(row, 50, 12)] };
    expect(nextTargets(all, { today: '2026-11-20', increment })[0]).toMatchObject({ next: { weightKg: 52.5, reps: 8 }, reason: 'more_weight' });
  });

  it('por debajo del suelo del rango, el objetivo es volver a él con el mismo peso', () => {
    const w = workout({ date: '2026-11-18' });
    const sq = workoutExercise(w.id, 'sq', { plannedRepsMin: 6, plannedRepsMax: 10 });
    const d = { workouts: [w], exercises: [sq], sets: [set(sq, 100, 4)] };
    expect(nextTargets(d, { today: '2026-11-20', increment })[0]).toMatchObject({ next: { weightKg: 100, reps: 6 }, reason: 'more_reps' });
  });

  it('el incremento de carga depende del material y del peso', () => {
    const db = { equipment: ['dumbbell' as const], category: 'shoulders' as const, primaryMuscles: ['side_delts' as const] };
    const squat = { equipment: ['barbell' as const], category: 'legs' as const, primaryMuscles: ['quads' as const] };
    const bench = { equipment: ['barbell' as const], category: 'chest' as const, primaryMuscles: ['chest' as const] };
    expect(loadIncrementKg(db, 6)).toBe(1);
    expect(loadIncrementKg(db, 20)).toBe(2);
    expect(loadIncrementKg(squat, 80)).toBe(5);
    expect(loadIncrementKg(squat, 30)).toBe(2.5);
    expect(loadIncrementKg(bench, 80)).toBe(2.5);
    expect(loadIncrementKg(bench, 80, 'lb')).toBeCloseTo(2.27, 2);
  });
});
