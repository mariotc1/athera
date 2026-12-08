import { describe, expect, it } from 'vitest';
import { classifySet, exerciseProgress, groupStats, muscleStats, overview, percentChange, periodRange, previousRange, weeklyBuckets, weeklyStreak, type EffortSettings } from '@/domain/analytics';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

const settings: EffortSettings = { rirThreshold: 3, countUnknown: true, secondaryWeight: 0.5 };

describe('periodos', () => {
  it('calcula rangos que terminan hoy', () => {
    expect(periodRange('week', '2026-11-25')).toEqual({ from: '2026-11-23', to: '2026-11-25' });
    expect(periodRange('month', '2026-11-25')).toEqual({ from: '2026-11-01', to: '2026-11-25' });
    expect(periodRange('3m', '2026-11-25').from).toBe('2026-08-26');
    expect(periodRange('custom', '2026-11-25', { from: '2026-01-01', to: '2026-02-01' })).toEqual({ from: '2026-01-01', to: '2026-02-01' });
    expect(periodRange('custom', '2026-11-25', { from: '2026-03-01', to: '2026-02-01' }).from).toBe('2026-11-23');
  });
});

describe('series efectivas', () => {
  it('clasifica según tipo y RIR', () => {
    const base = { completed: true };
    expect(classifySet({ ...base, type: 'warmup', rir: 0 }, settings)).toBe('warmup');
    expect(classifySet({ ...base, type: 'failure', rir: null }, settings)).toBe('effective');
    expect(classifySet({ ...base, type: 'working', rir: 2 }, settings)).toBe('effective');
    expect(classifySet({ ...base, type: 'working', rir: 4 }, settings)).toBe('easy');
    expect(classifySet({ ...base, type: 'working', rir: null }, settings)).toBe('unknown');
    expect(classifySet({ completed: false, type: 'working', rir: 1 }, settings)).toBeNull();
  });

  it('pondera secundarios, separa esfuerzo desconocido y cuenta sesiones como principal', () => {
    const w1 = workout({ id: 'a', date: '2026-11-02', startedAt: '2026-11-02T10:00:00Z' });
    const w2 = workout({ id: 'b', date: '2026-11-04', startedAt: '2026-11-04T10:00:00Z' });
    const bench1 = workoutExercise('a', 'bench');
    const bench2 = workoutExercise('b', 'bench');
    const data = {
      workouts: [w1, w2],
      exercises: [bench1, bench2],
      sets: [set(bench1, 60, 8, { rir: 2 }), set(bench1, 60, 8, { rir: 4 }), set(bench1, 40, 10, { type: 'warmup' }), set(bench2, 60, 8, { rir: null })],
    };
    const stats = muscleStats(data, settings);
    const chest = stats.get('chest')!;
    expect(chest.workingSets).toBe(3);
    expect(chest.effectiveSets).toBe(2); // RIR 2 + desconocida (cuenta por preferencia)
    expect(chest.unknownEffortSets).toBe(1);
    expect(chest.sessions).toBe(2);
    expect(chest.lastTrained).toBe('2026-11-04');
    expect(stats.get('triceps')!.workingSets).toBe(1.5);
    expect(stats.get('triceps')!.sessions).toBe(0);
    expect(muscleStats(data, { ...settings, countUnknown: false }).get('chest')!.effectiveSets).toBe(1);
    const groups = groupStats(stats);
    expect(groups.find((g) => g.group === 'chest')!.effectiveSets).toBe(2);
  });
});

describe('resumen y semanas', () => {
  it('agrega por semana, excluye abandonados y mide consistencia sin penalizar la semana en curso', () => {
    const a = workout({ id: 'a', date: '2026-11-03', durationSec: 3600 });
    const b = workout({ id: 'b', date: '2026-11-05', durationSec: 1800 });
    const c = workout({ id: 'c', date: '2026-11-12', status: 'abandoned' });
    const d = workout({ id: 'd', date: '2026-11-24' });
    const weA = workoutExercise('a', 'bench');
    const data = { workouts: [a, b, c, d], exercises: [weA], sets: [set(weA, 100, 5), set(weA, 100, 5)] };
    const range = { from: '2026-11-02', to: '2026-11-25' };
    const weeks = weeklyBuckets(data, range);
    expect(weeks.map((w) => w.sessions)).toEqual([2, 0, 0, 1]);
    expect(weeks[0]!.volumeKg).toBe(1000);
    const o = overview(data, [], range, 2, '2026-11-25');
    expect(o.sessions).toBe(3);
    expect(o.durationSec).toBe(5400);
    expect(o.consistency).toEqual({ met: 1, total: 3 });
  });
});

describe('progresión por ejercicio', () => {
  it('obtiene carga máxima, e1RM y volumen por sesión ignorando calentamientos', () => {
    const a = workout({ id: 'a', date: '2026-11-01' });
    const b = workout({ id: 'b', date: '2026-11-08' });
    const weA = workoutExercise('a', 'bench');
    const weB = workoutExercise('b', 'bench');
    const pts = exerciseProgress('bench', {
      workouts: [b, a],
      exercises: [weA, weB],
      sets: [set(weA, 100, 3, { type: 'warmup' }), set(weA, 60, 8), set(weB, 62.5, 8), set(weB, 62.5, 6)],
    });
    expect(pts.map((p) => p.date)).toEqual(['2026-11-01', '2026-11-08']);
    expect(pts[0]).toMatchObject({ topWeightKg: 60, topWeightReps: 8, volumeKg: 480 });
    expect(pts[1]!.bestE1rm).toBe(79.2);
    expect(pts[1]!.volumeKg).toBe(875);
  });

  it('en peso corporal la carga es nula y cuenta reps', () => {
    const a = workout({ id: 'a' });
    const we = workoutExercise('a', 'pull-up', { snapshot: snapshot({ type: 'bodyweight_reps' }) });
    const [p] = exerciseProgress('pull-up', { workouts: [a], exercises: [we], sets: [set(we, null, 10), set(we, null, 12)] });
    expect(p).toMatchObject({ topWeightKg: null, maxReps: 12, bestE1rm: null });
  });
});

describe('racha semanal', () => {
  it('cuenta semanas cumpliendo el objetivo sin romperse por descansos ni por la semana en curso', () => {
    const dates = ['2026-11-02', '2026-11-04', '2026-11-10', '2026-11-12', '2026-11-24'];
    // Semana del 23: 1 día de 2 → no suma pero no rompe.
    const s = weeklyStreak(dates, 2, '2026-11-25');
    expect(s.current).toBe(0); // la semana del 16 no cumplió
    const s2 = weeklyStreak([...dates, '2026-11-17', '2026-11-19'], 2, '2026-11-25');
    expect(s2.current).toBe(3);
    expect(s2.thisWeekActiveDays).toBe(1);
    const s3 = weeklyStreak([...dates, '2026-11-17', '2026-11-19', '2026-11-25'], 2, '2026-11-25');
    expect(s3.current).toBe(4);
    expect(s3.best).toBe(4);
  });
});

describe('comparación con el periodo anterior', () => {
  it('toma un rango de la misma duración justo antes', () => {
    expect(previousRange({ from: '2026-12-01', to: '2026-12-08' })).toEqual({ from: '2026-11-23', to: '2026-11-30' });
    expect(previousRange({ from: '2026-12-07', to: '2026-12-07' })).toEqual({ from: '2026-12-06', to: '2026-12-06' });
  });

  it('calcula la variación solo si hay base', () => {
    expect(percentChange(120, 100)).toBe(20);
    expect(percentChange(50, 200)).toBe(-75);
    expect(percentChange(10, 0)).toBeNull();
  });
});
