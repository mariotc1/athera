import { describe, expect, it } from 'vitest';
import { ringProgress, weekRings } from '../weekRings';
import type { ScheduledSession } from '../types';
import { set, workout, workoutExercise } from '@/test/factories';

const WEEK = '2026-11-23';

function session(partial: Partial<ScheduledSession>): ScheduledSession {
  return {
    id: partial.id ?? 's1', date: WEEK, weekStart: WEEK, planId: null, templateId: null, name: 'S', kind: 'strength', groups: [],
    exercises: [], estimatedMin: 45, status: 'planned', customized: false, isDemo: false, createdAt: '', updatedAt: '', ...partial,
  };
}

function trained(date: string, sets: number, durationSec = 3600) {
  const w = workout({ date, durationSec });
  const we = workoutExercise(w.id, 'bench');
  return { w, we, sets: Array.from({ length: sets }, () => set(we, 60, 8)) };
}

describe('weekRings', () => {
  it('días frente al objetivo y minutos frente a lo planificado (sin canceladas)', () => {
    const a = trained('2026-11-23', 4, 3000);
    const b = trained('2026-11-25', 3, 2400);
    const sessions = [session({ id: 'x', estimatedMin: 50 }), session({ id: 'y', date: '2026-11-25', estimatedMin: 60 }), session({ id: 'z', status: 'cancelled', estimatedMin: 90 })];
    const [days, minutes, goals] = weekRings({ data: { workouts: [a.w, b.w], exercises: [a.we, b.we], sets: [...a.sets, ...b.sets] }, weekStart: WEEK, sessions, weeklyActiveTarget: 4 });
    expect(days).toMatchObject({ key: 'days', value: 2, target: 4, targetSource: 'goal' });
    expect(minutes).toMatchObject({ key: 'minutes', value: 90, target: 110, targetSource: 'plan' });
    expect(goals).toMatchObject({ key: 'goals', value: 0, target: null, targetSource: null });
  });

  it('sin plan, los minutos salen del perfil; sin perfil no se inventan', () => {
    const [, minutes] = weekRings({ data: { workouts: [], exercises: [], sets: [] }, weekStart: WEEK, sessions: [], weeklyActiveTarget: 3, minutesPerSession: 60 });
    expect(minutes).toMatchObject({ target: 180, targetSource: 'profile' });
    const [, none] = weekRings({ data: { workouts: [], exercises: [], sets: [] }, weekStart: WEEK, sessions: [], weeklyActiveTarget: 3 });
    expect(none!.target).toBeNull();
    expect(ringProgress(none!)).toBe(0);
  });

  it('los minutos fijados a mano mandan sobre el plan', () => {
    const [, minutes] = weekRings({ data: { workouts: [], exercises: [], sets: [] }, weekStart: WEEK, sessions: [session({ estimatedMin: 60 })], weeklyActiveTarget: 3, minutesTarget: 150 });
    expect(minutes).toMatchObject({ target: 150, targetSource: 'manual' });
  });

  it('el anillo de objetivos suma lo hecho de cada objetivo propio, cada uno hasta su tope', () => {
    const a = trained('2026-11-23', 4);
    const b = trained('2026-11-24', 4);
    const c = trained('2026-11-25', 4);
    const goals = [
      { id: 'g1', type: 'strength_sessions' as const, target: 2, active: true, createdAt: '' },
      { id: 'g2', type: 'cardio_sessions' as const, target: 2, active: true, createdAt: '' },
      { id: 'g3', type: 'active_days' as const, target: 9, active: true, createdAt: '' },
    ];
    const [, , ring] = weekRings({ data: { workouts: [a.w, b.w, c.w], exercises: [a.we, b.we, c.we], sets: [...a.sets, ...b.sets, ...c.sets] }, weekStart: WEEK, sessions: [], weeklyActiveTarget: 3, goals });
    // Fuerza: 3 de 2 (cuenta 2); cardio: 0 de 2. Los días no cuentan aquí: ya tienen su anillo.
    expect(ring).toMatchObject({ value: 2, target: 4, targetSource: 'custom' });
  });

  it('ignora entrenos fuera de la semana y no completados', () => {
    const before = trained('2026-11-22', 5);
    const abandoned = trained('2026-11-24', 5);
    abandoned.w.status = 'abandoned';
    const [days] = weekRings({ data: { workouts: [before.w, abandoned.w], exercises: [before.we, abandoned.we], sets: [...before.sets, ...abandoned.sets] }, weekStart: WEEK, sessions: [], weeklyActiveTarget: 3 });
    expect(days!.value).toBe(0);
  });
});
