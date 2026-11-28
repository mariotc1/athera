import { describe, expect, it } from 'vitest';
import { estimatedOneRepMax, isWorkingSet, setVolumeKg, workoutTotals } from '@/domain/workoutMetrics';
import { set, snapshot, workoutExercise } from '@/test/factories';

describe('métricas de entrenamiento', () => {
  it('calcula el volumen como peso × repeticiones', () => {
    expect(setVolumeKg({ weightKg: 60, reps: 8 })).toBe(480);
    expect(setVolumeKg({ weightKg: null, reps: 8 })).toBe(0);
    expect(setVolumeKg({ weightKg: 60, reps: 0 })).toBe(0);
  });

  it('estima el 1RM con Epley solo entre 1 y 12 repeticiones', () => {
    expect(estimatedOneRepMax(100, 1)).toBe(100);
    expect(estimatedOneRepMax(100, 10)).toBe(133.3);
    expect(estimatedOneRepMax(100, 13)).toBeNull();
    expect(estimatedOneRepMax(0, 5)).toBeNull();
    expect(estimatedOneRepMax(null, 5)).toBeNull();
  });

  it('no cuenta el calentamiento ni las series sin completar', () => {
    const we = workoutExercise('w1', 'bench');
    expect(isWorkingSet(set(we, 40, 10, { type: 'warmup' }))).toBe(false);
    expect(isWorkingSet(set(we, 60, 8, { completed: false }))).toBe(false);
    expect(isWorkingSet(set(we, 60, 8, { type: 'failure' }))).toBe(true);
  });

  it('agrega totales sin mezclar cardio con volumen de fuerza', () => {
    const bench = workoutExercise('w1', 'bench');
    const pushups = workoutExercise('w1', 'push-up', { snapshot: snapshot({ type: 'bodyweight_reps' }) });
    const run = workoutExercise('w1', 'running', { snapshot: snapshot({ type: 'cardio', category: 'cardio' }), cardio: { durationSec: 1200, distanceKm: 4 } });
    const unused = workoutExercise('w1', 'fly');
    const sets = [
      set(bench, 40, 10, { type: 'warmup' }),
      set(bench, 60, 8),
      set(bench, 60, 7),
      set(bench, 60, 6, { completed: false }),
      set(pushups, null, 20),
      set(unused, 20, 12, { completed: false }),
    ];
    const t = workoutTotals([bench, pushups, run, unused], sets);
    expect(t.workingSets).toBe(3);
    expect(t.warmupSets).toBe(1);
    expect(t.totalReps).toBe(35);
    expect(t.volumeKg).toBe(900);
    expect(t.completedExercises).toBe(3);
    expect(t.cardioSeconds).toBe(1200);
    expect(t.cardioDistanceKm).toBe(4);
  });
});
