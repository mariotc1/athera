import { describe, expect, it } from 'vitest';
import { activityLevel, buildDailyActivity, monthGrid } from '@/domain/activity';
import type { ScheduledSession } from '@/domain/types';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

const session = (date: string, status: ScheduledSession['status']): ScheduledSession => ({
  id: `${date}-${status}`, date, weekStart: date, planId: null, templateId: null, name: 'S', kind: 'strength', groups: [], exercises: [], estimatedMin: 30,
  status, customized: false, isDemo: false, createdAt: '', updatedAt: '',
});

describe('actividad diaria', () => {
  it('asigna niveles crecientes', () => {
    expect(activityLevel(0, 0)).toBe(0);
    expect(activityLevel(4, 0)).toBe(1);
    expect(activityLevel(10, 0)).toBe(2);
    expect(activityLevel(20, 0)).toBe(3);
    expect(activityLevel(10, 100)).toBe(4);
  });

  it('cuenta solo entrenos completados y distingue parciales, cancelados y no registrados', () => {
    const full = workout({ id: 'a', date: '2026-11-02', plannedExercises: 1 });
    const partial = workout({ id: 'b', date: '2026-11-03', plannedExercises: 3 });
    const abandoned = workout({ id: 'c', date: '2026-11-04', status: 'abandoned' });
    const weA = workoutExercise('a', 'bench');
    const weB = workoutExercise('b', 'bench');
    const weC = workoutExercise('c', 'bench');
    const run = workoutExercise('a', 'running', { snapshot: snapshot({ type: 'cardio' }), cardio: { durationSec: 1500 } });
    const map = buildDailyActivity(
      [full, partial, abandoned],
      [weA, weB, weC, run],
      [set(weA, 60, 8), set(weA, 60, 8, { type: 'warmup' }), set(weB, 60, 8), set(weC, 60, 8)],
      [session('2026-11-05', 'cancelled'), session('2026-11-06', 'planned'), session('2026-11-30', 'planned'), session('2026-11-02', 'completed')],
      '2026-11-20',
    );
    expect(map.get('2026-11-02')).toMatchObject({ kind: 'completed', workingSets: 1, cardioMinutes: 25, level: 1 });
    expect(map.get('2026-11-03')?.kind).toBe('partial');
    expect(map.get('2026-11-04')?.level ?? 0).toBe(0);
    expect(map.get('2026-11-05')?.kind).toBe('cancelled');
    expect(map.get('2026-11-06')?.kind).toBe('missed');
    expect(map.get('2026-11-30')?.kind).toBe('none'); // futura: planificada, no cuenta
  });

  it('genera la cuadrícula del mes empezando en lunes', () => {
    const grid = monthGrid(2026, 11);
    expect(grid[0]).toBe('2026-10-26');
    expect(grid.length % 7).toBe(0);
    expect(grid).toContain('2026-11-30');
  });
});
