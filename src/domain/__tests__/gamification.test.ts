import { describe, expect, it } from 'vitest';
import { evaluateAchievements, type AchievementContext } from '@/domain/achievements';
import { weeklyGoalProgress } from '@/domain/goals';
import type { WeeklyGoal } from '@/domain/types';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

const base = (p: Partial<AchievementContext>): AchievementContext => ({ today: '2026-11-25', workouts: [], exercises: [], sets: [], records: [], goals: [], weeklyTarget: 2, ...p });
const unlocked = (ctx: AchievementContext) => evaluateAchievements(ctx).filter((a) => a.result.unlocked).map((a) => a.def.id);

describe('logros', () => {
  it('no concede nada sin datos', () => {
    expect(unlocked(base({}))).toEqual([]);
  });

  it('concede primer entreno y semana completa con eventos reales', () => {
    const w = [workout({ date: '2026-11-17' }), workout({ date: '2026-11-19' })];
    const ids = unlocked(base({ workouts: w }));
    expect(ids).toContain('first_workout');
    expect(ids).toContain('first_week');
    expect(ids).not.toContain('first_month');
  });

  it('ignora entrenos abandonados', () => {
    expect(unlocked(base({ workouts: [workout({ status: 'abandoned' })] }))).toEqual([]);
  });

  it('mide la progresión de fuerza con el 1RM estimado', () => {
    const a = workout({ id: 'a', date: '2026-10-01' });
    const b = workout({ id: 'b', date: '2026-11-01' });
    const wa = workoutExercise('a', 'bench');
    const wb = workoutExercise('b', 'bench');
    const res = evaluateAchievements(base({ workouts: [a, b], exercises: [wa, wb], sets: [set(wa, 60, 5), set(wb, 70, 5)] }));
    const strength = res.find((r) => r.def.id === 'strength_progress')!;
    expect(strength.result.unlocked).toBe(true);
    expect(strength.result.evidence).toMatch(/\+17 %/);
  });
});

describe('objetivos semanales', () => {
  it('calcula el progreso por tipo de objetivo', () => {
    const goals: WeeklyGoal[] = [
      { id: 'g1', type: 'strength_sessions', target: 2, active: true, createdAt: '' },
      { id: 'g2', type: 'cardio_sessions', target: 1, active: true, createdAt: '' },
      { id: 'g3', type: 'group_sessions', target: 1, group: 'chest', active: true, createdAt: '' },
      { id: 'g4', type: 'active_days', target: 3, active: true, createdAt: '' },
      { id: 'g5', type: 'active_days', target: 1, active: false, createdAt: '' },
    ];
    const a = workout({ id: 'a', date: '2026-11-23' });
    const b = workout({ id: 'b', date: '2026-11-24' });
    const wa = workoutExercise('a', 'bench');
    const wb = workoutExercise('b', 'running', { snapshot: snapshot({ type: 'cardio', category: 'cardio', primaryMuscles: [] }), cardio: { durationSec: 1200 } });
    const p = weeklyGoalProgress(goals, '2026-11-23', { workouts: [a, b], exercises: [wa, wb], sets: [set(wa, 60, 8)] });
    expect(p.map((x) => [x.goal.id, x.current, x.met])).toEqual([
      ['g1', 1, false],
      ['g2', 1, true],
      ['g3', 1, true],
      ['g4', 2, false],
    ]);
  });
});
