import { describe, expect, it } from 'vitest';
import { loadLevelOf, shareStats } from '../shareStats';
import type { PersonalRecord } from '../types';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

const effort = { rirThreshold: 3, countUnknown: true, secondaryWeight: 0.5 };

function week() {
  const a = workout({ date: '2026-12-14', durationSec: 3600 });
  const b = workout({ date: '2026-12-16', durationSec: 2700 });
  const skipped = workout({ date: '2026-12-15', status: 'abandoned' });
  const bench = workoutExercise(a.id, 'bench');
  const squat = workoutExercise(b.id, 'squat', { snapshot: snapshot({ nameEs: 'Sentadilla', primaryMuscles: ['quads'], secondaryMuscles: ['glutes'], category: 'legs' }) });
  const lost = workoutExercise(skipped.id, 'bench');
  return {
    workouts: [a, b, skipped],
    exercises: [bench, squat, lost],
    sets: [set(bench, 60, 8), set(bench, 60, 8), set(bench, 40, 10, { type: 'warmup' }), set(squat, 80, 5), set(squat, 80, 5), set(squat, 80, 5), set(lost, 100, 10)],
  };
}

const record = (workoutId: string, achievedAt: string): PersonalRecord => ({ id: achievedAt, exerciseId: 'squat', exerciseName: 'Sentadilla', type: 'max_weight', value: 80, workoutId, achievedAt });

describe('shareStats', () => {
  it('suma solo entrenos completados y series de trabajo', () => {
    const data = week();
    const s = shareStats({ data, records: [], unlocked: [], from: '2026-12-14', to: '2026-12-20', effort });
    expect(s).toMatchObject({ workouts: 2, activeDates: ['2026-12-14', '2026-12-16'], minutes: 105, sets: 5, reps: 31, volumeKg: 60 * 16 + 80 * 15 });
  });

  it('cuenta las series de cada músculo (los secundarios, una fracción) y ordena los grupos', () => {
    const s = shareStats({ data: week(), records: [], unlocked: [], from: '2026-12-14', to: '2026-12-20', effort });
    expect(s.muscleSets.get('quads')).toBe(3);
    expect(s.muscleSets.get('glutes')).toBe(1.5);
    expect(s.muscleSets.has('lats')).toBe(false);
    expect(s.topGroups[0]).toBe('quads');
  });

  it('el color de la carga depende de si es una sesión o una semana', () => {
    expect(loadLevelOf(2, 'session')).toBe('light');
    expect(loadLevelOf(4, 'session')).toBe('moderate');
    expect(loadLevelOf(6, 'session')).toBe('high');
    expect(loadLevelOf(6, 'week')).toBe('light');
    expect(loadLevelOf(14, 'week')).toBe('high');
  });

  it('se queda con los récords y medallas del periodo', () => {
    const data = week();
    const s = shareStats({
      data,
      records: [record(data.workouts[1]!.id, '2026-12-16T18:00:00.000Z'), record('otro', '2026-12-16T18:00:00.000Z')],
      unlocked: [
        { id: 'sessions:bronze', unlockedAt: '2026-12-16T18:00:00.000Z', evidence: '' },
        { id: 'sessions:silver', unlockedAt: '2026-11-01T18:00:00.000Z', evidence: '' },
      ],
      from: '2026-12-14',
      to: '2026-12-20',
      effort,
    });
    expect(s.records).toHaveLength(1);
    expect(s.medals).toEqual([{ title: expect.any(String), tier: 'bronze', icon: expect.any(String) }]);
  });
});
