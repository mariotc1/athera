import { describe, expect, it } from 'vitest';
import { detectRecords, recomputeAllRecords } from '@/domain/records';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

describe('detección de récords', () => {
  const prevW = workout({ id: 'prev', startedAt: '2026-11-10T10:00:00.000Z' });
  const prevWe = workoutExercise('prev', 'bench');
  const history = { exercises: [prevWe], sets: [set(prevWe, 60, 8), set(prevWe, 60, 7), set(prevWe, 50, 10, { type: 'warmup' })] };

  it('no anuncia récords la primera vez que se hace un ejercicio', () => {
    const we = workoutExercise('cur', 'bench');
    expect(detectRecords({ exercises: [we], sets: [set(we, 100, 5)] }, { exercises: [], sets: [] })).toEqual([]);
  });

  it('detecta más peso, más e1RM y más volumen', () => {
    const we = workoutExercise('cur', 'bench');
    const r = detectRecords({ exercises: [we], sets: [set(we, 65, 6), set(we, 60, 8), set(we, 60, 8)] }, history);
    const types = r.map((x) => x.type).sort();
    expect(types).toEqual(['e1rm', 'max_weight', 'session_volume']);
    expect(r.find((x) => x.type === 'max_weight')).toMatchObject({ value: 65, previousValue: 60 });
  });

  it('detecta más repeticiones al mismo peso exacto', () => {
    const we = workoutExercise('cur', 'bench');
    const r = detectRecords({ exercises: [we], sets: [set(we, 60, 9)] }, history);
    expect(r.find((x) => x.type === 'max_reps_at_weight')).toMatchObject({ value: 9, previousValue: 8, weightKg: 60 });
  });

  it('ignora el calentamiento y las series no completadas', () => {
    const we = workoutExercise('cur', 'bench');
    const r = detectRecords({ exercises: [we], sets: [set(we, 200, 5, { type: 'warmup' }), set(we, 200, 5, { completed: false })] }, history);
    expect(r).toEqual([]);
  });

  it('no compara un peso nunca usado como récord de repeticiones', () => {
    const we = workoutExercise('cur', 'bench');
    const r = detectRecords({ exercises: [we], sets: [set(we, 55, 12)] }, history);
    expect(r.find((x) => x.type === 'max_reps_at_weight')).toBeUndefined();
  });

  it('en peso corporal solo compara repeticiones', () => {
    const snap = snapshot({ type: 'bodyweight_reps', nameEs: 'Dominadas' });
    const p = workoutExercise('prev', 'pull-up', { snapshot: snap });
    const c = workoutExercise('cur', 'pull-up', { snapshot: snap });
    const r = detectRecords({ exercises: [c], sets: [set(c, null, 11)] }, { exercises: [p], sets: [set(p, null, 9)] });
    expect(r.map((x) => x.type)).toEqual(['max_reps_at_weight']);
  });

  it('recalcula el historial completo en orden cronológico', () => {
    const w2 = workout({ id: 'w2', startedAt: '2026-11-15T10:00:00.000Z' });
    const we2 = workoutExercise('w2', 'bench');
    let n = 0;
    const recs = recomputeAllRecords([w2, prevW], [prevWe, we2], [...history.sets, set(we2, 70, 5)], () => `r${++n}`);
    expect(recs.every((r) => r.workoutId === 'w2')).toBe(true);
    expect(recs.find((r) => r.type === 'max_weight')?.value).toBe(70);
  });
});
