import { describe, expect, it } from 'vitest';
import { describeMedal, evaluateFamilies, familyStatus, FAMILIES, perfectWeeks, reachedMedals, TOTAL_MEDALS, validUnlocked, type AchievementContext } from '@/domain/achievements';
import { weeklyGoalProgress } from '@/domain/goals';
import type { WeeklyGoal } from '@/domain/types';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

const base = (p: Partial<AchievementContext>): AchievementContext => ({ today: '2026-11-25', workouts: [], exercises: [], sets: [], records: [], goals: [], weeklyTarget: 2, ...p });
const medals = (ctx: AchievementContext) => reachedMedals(evaluateFamilies(ctx)).map((m) => m.id);
const family = (id: string) => FAMILIES.find((f) => f.id === id)!;

describe('medallas por niveles', () => {
  it('40 medallas: 8 familias × 5 niveles, cada nivel más difícil que el anterior', () => {
    expect(TOTAL_MEDALS).toBe(40);
    for (const f of FAMILIES) for (let i = 1; i < 5; i++) expect(f.thresholds[i]).toBeGreaterThan(f.thresholds[i - 1]!);
  });

  it('no concede nada sin datos ni con entrenos abandonados', () => {
    expect(medals(base({}))).toEqual([]);
    expect(medals(base({ workouts: [workout({ status: 'abandoned' })] }))).toEqual([]);
  });

  it('cada nivel alcanzado es una medalla y se sabe cuánto falta para el siguiente', () => {
    expect(familyStatus(family('constancy'), 5)).toMatchObject({ tier: 'silver', next: { tier: 'gold', target: 12 } });
    expect(familyStatus(family('constancy'), 0)).toMatchObject({ tier: null, next: { tier: 'bronze', target: 1 } });
    expect(familyStatus(family('constancy'), 60)).toMatchObject({ tier: 'titanium', next: null });
    const w = [workout({ date: '2026-11-17' }), workout({ date: '2026-11-19' })];
    expect(medals(base({ workouts: w }))).toEqual(expect.arrayContaining(['constancy:bronze', 'perfect_weeks:bronze']));
    expect(medals(base({ workouts: w }))).not.toContain('constancy:silver');
  });

  it('mide la mejora de fuerza con el 1RM estimado', () => {
    const a = workout({ id: 'a', date: '2026-10-01' });
    const b = workout({ id: 'b', date: '2026-11-01' });
    const wa = workoutExercise('a', 'bench');
    const wb = workoutExercise('b', 'bench');
    const st = evaluateFamilies(base({ workouts: [a, b], exercises: [wa, wb], sets: [set(wa, 60, 5), set(wb, 70, 5)] })).find((s) => s.family.id === 'stronger')!;
    expect(st).toMatchObject({ value: 17, tier: 'bronze' });
  });

  it('una semana perfecta exige el objetivo de días y todos los objetivos activos', () => {
    const w = [workout({ id: 'x', date: '2026-11-17' }), workout({ id: 'y', date: '2026-11-19' })];
    const goal: WeeklyGoal = { id: 'g', type: 'cardio_sessions', target: 1, active: true, createdAt: '' };
    expect(perfectWeeks(base({ workouts: w }))).toBe(1);
    expect(perfectWeeks(base({ workouts: w, goals: [goal] }))).toBe(0);
  });

  it('lee las medallas guardadas e ignora los logros del sistema anterior', () => {
    expect(describeMedal('records:gold')).toMatchObject({ tier: 'gold', family: { title: 'Récords' } });
    expect(describeMedal('first_workout')).toBeNull();
    const list = validUnlocked([
      { id: 'first_workout', unlockedAt: '2026-11-01T00:00:00Z', evidence: '' },
      { id: 'sessions:bronze', unlockedAt: '2026-11-02T00:00:00Z', evidence: '10 entrenos' },
      { id: 'constancy:silver', unlockedAt: '2026-11-05T00:00:00Z', evidence: '4 semanas' },
    ]);
    expect(list.map((u) => u.id)).toEqual(['constancy:silver', 'sessions:bronze']);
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
