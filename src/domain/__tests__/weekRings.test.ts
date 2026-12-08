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
  it('compara lo registrado esta semana con lo planificado', () => {
    const a = trained('2026-11-23', 4, 3000);
    const b = trained('2026-11-25', 3, 2400);
    const sessions = [
      session({ id: 'x', exercises: [{ key: 'k', exerciseId: 'bench', sets: 4, repsMin: 6, repsMax: 10, restSec: 90 }], estimatedMin: 50 }),
      session({ id: 'y', date: '2026-11-25', exercises: [{ key: 'k', exerciseId: 'bench', sets: 6, repsMin: 6, repsMax: 10, restSec: 90 }, { key: 'c', exerciseId: 'run', sets: 1, repsMin: 0, repsMax: 0, restSec: 0, durationMin: 20 }], estimatedMin: 60 }),
      session({ id: 'z', status: 'cancelled', exercises: [{ key: 'k', exerciseId: 'bench', sets: 10, repsMin: 6, repsMax: 10, restSec: 90 }], estimatedMin: 90 }),
    ];
    const [days, sets, minutes] = weekRings({
      data: { workouts: [a.w, b.w], exercises: [a.we, b.we], sets: [...a.sets, ...b.sets] },
      weekStart: WEEK,
      sessions,
      weeklyActiveTarget: 4,
    });
    expect(days).toMatchObject({ value: 2, target: 4, targetSource: 'goal' });
    // El cardio por tiempo y las sesiones canceladas no suman series planificadas.
    expect(sets).toMatchObject({ value: 7, target: 10, targetSource: 'plan' });
    expect(minutes).toMatchObject({ value: 90, target: 110, targetSource: 'plan' });
  });

  it('sin plan usa la media de semanas anteriores y la duración del perfil', () => {
    const past1 = trained('2026-11-10', 10);
    const past2 = trained('2026-11-17', 20);
    const [, sets, minutes] = weekRings({
      data: { workouts: [past1.w, past2.w], exercises: [past1.we, past2.we], sets: [...past1.sets, ...past2.sets] },
      weekStart: WEEK,
      sessions: [],
      weeklyActiveTarget: 3,
      minutesPerSession: 60,
    });
    expect(sets).toMatchObject({ value: 0, target: 15, targetSource: 'average' });
    expect(minutes).toMatchObject({ value: 0, target: 180, targetSource: 'profile' });
  });

  it('sin plan ni historial no inventa objetivos', () => {
    const [, sets, minutes] = weekRings({ data: { workouts: [], exercises: [], sets: [] }, weekStart: WEEK, sessions: [], weeklyActiveTarget: 3 });
    expect(sets!.target).toBeNull();
    expect(minutes!.target).toBeNull();
    expect(ringProgress(sets!)).toBe(0);
  });

  it('ignora entrenos fuera de la semana y no completados', () => {
    const before = trained('2026-11-22', 5);
    const abandoned = trained('2026-11-24', 5);
    abandoned.w.status = 'abandoned';
    const [days, sets] = weekRings({
      data: { workouts: [before.w, abandoned.w], exercises: [before.we, abandoned.we], sets: [...before.sets, ...abandoned.sets] },
      weekStart: WEEK,
      sessions: [],
      weeklyActiveTarget: 3,
    });
    expect(days!.value).toBe(0);
    expect(sets!.value).toBe(0);
  });

  it('el progreso se limita al 100 %', () => {
    expect(ringProgress({ key: 'days', value: 6, target: 4, targetSource: 'goal' })).toBe(1);
  });
});
