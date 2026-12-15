import { describe, expect, it } from 'vitest';
import { exerciseBoard } from '@/domain/exerciseBoard';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

describe('tablero de ejercicios', () => {
  const w1 = workout({ date: '2026-11-10' });
  const w2 = workout({ date: '2026-11-17' });
  const w3 = workout({ date: '2026-11-24', status: 'abandoned' });
  const bench1 = workoutExercise(w1.id, 'bench');
  const bench2 = workoutExercise(w2.id, 'bench');
  const bench3 = workoutExercise(w3.id, 'bench');
  const squat = workoutExercise(w2.id, 'squat', { snapshot: snapshot({ nameEs: 'Sentadilla', primaryMuscles: ['quads'] }) });
  const pull1 = workoutExercise(w1.id, 'pullup', { snapshot: snapshot({ nameEs: 'Dominadas', primaryMuscles: ['lats'], type: 'bodyweight_reps' }) });
  const pull2 = workoutExercise(w2.id, 'pullup', { snapshot: snapshot({ nameEs: 'Dominadas', primaryMuscles: ['lats'], type: 'bodyweight_reps' }) });
  const run = workoutExercise(w2.id, 'run', { snapshot: snapshot({ nameEs: 'Carrera', type: 'cardio', primaryMuscles: [] }) });
  const data = {
    workouts: [w1, w2, w3],
    exercises: [bench1, bench2, bench3, squat, pull1, pull2, run],
    sets: [
      set(bench1, 70, 5), set(bench1, 60, 8),
      set(bench2, 65, 6), set(bench2, 20, 10, { type: 'warmup' }),
      set(bench3, 100, 1),
      set(squat, 90, 5),
      set(pull1, null, 8), set(pull2, null, 10),
    ],
  };
  const board = exerciseBoard(data);

  it('agrupa por grupo muscular en orden fijo y excluye cardio', () => {
    expect(board.map((s) => s.group)).toEqual(['chest', 'back', 'quads']);
  });

  it('el mejor peso es real y la tendencia compara las dos últimas sesiones', () => {
    const bench = board[0]!.entries[0]!;
    expect(bench.best).toEqual({ weightKg: 70, reps: 5, date: '2026-11-10' });
    expect(bench.last).toEqual({ weightKg: 65, reps: 6, date: '2026-11-17' });
    expect(bench.delta).toBe(-5);
    expect(bench.sessions).toBe(2); // el entreno abandonado no cuenta
  });

  it('sin carga compara repeticiones', () => {
    const pull = board[1]!.entries[0]!;
    expect(pull.best).toMatchObject({ weightKg: null, reps: 10 });
    expect(pull.delta).toBe(2);
  });

  it('con una sola sesión no hay tendencia', () => {
    expect(board[2]!.entries[0]!.delta).toBeNull();
  });
});

describe('tendencia de un ejercicio', () => {
  const pts = (perfs: number[]) => perfs.map((v, i) => ({ workoutId: `w${i}`, date: `2026-11-${String(i + 1).padStart(2, '0')}`, topWeightKg: v, topWeightReps: 5, maxReps: 5, bestE1rm: v, volumeKg: 0, workingSets: 3 }));
  it('a más, estancado, a menos o recién empezado', async () => {
    const { trendStatus } = await import('@/domain/exerciseBoard');
    expect(trendStatus(pts([80]))).toBe('new');
    expect(trendStatus(pts([80, 82, 85]))).toBe('up');
    expect(trendStatus(pts([80, 80, 80, 80]))).toBe('stalled');
    expect(trendStatus(pts([90, 90, 80, 80]))).toBe('down');
  });
});
