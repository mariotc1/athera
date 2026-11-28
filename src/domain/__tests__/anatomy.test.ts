import { describe, expect, it } from 'vitest';
import { heatLevel, muscleDetail, muscleHeat } from '@/domain/anatomy';
import { set, workout, workoutExercise } from '@/test/factories';

const effort = { rirThreshold: 3, countUnknown: true, secondaryWeight: 0.5 };

describe('anatomía', () => {
  const a = workout({ id: 'a', date: '2026-11-10', startedAt: '2026-11-10T10:00:00Z', endedAt: '2026-11-10T11:00:00Z' });
  const b = workout({ id: 'b', date: '2026-11-24', startedAt: '2026-11-24T10:00:00Z', endedAt: '2026-11-24T11:00:00Z' });
  const wa = workoutExercise('a', 'bench');
  const wb = workoutExercise('b', 'bench');
  const data = { workouts: [a, b], exercises: [wa, wb], sets: [set(wa, 60, 8), set(wa, 60, 8), set(wb, 70, 8), set(wb, 70, 8), set(wb, 70, 6), set(wb, 40, 10, { type: 'warmup' })] };

  it('calcula calor por músculo con ponderación de secundarios', () => {
    const heat = muscleHeat(data, effort, '2026-11-20', '2026-11-25');
    expect(heat.get('chest')).toBe(3);
    expect(heat.get('triceps')).toBe(1.5);
    expect(heat.get('quads')).toBe(0);
    expect(heatLevel(0, 10)).toBe(0);
    expect(heatLevel(3, 3)).toBe(2); // referencia mínima de 10 series
    expect(heatLevel(12, 12)).toBe(4);
  });

  it('describe el músculo con historial real, frecuencia y tendencia', () => {
    const d = muscleDetail('chest', data, effort, '2026-11-25', new Date('2026-11-25T11:00:00Z'), 1);
    expect(d.lastTrained).toBe('2026-11-24');
    expect(d.hoursSince).toBe(24);
    expect(d.recovery).toBe('recovering');
    expect(d.sessionsThisWeek).toBe(1);
    expect(d.sessionsThisMonth).toBe(2);
    expect(d.workingSets30d).toBe(5);
    expect(d.history[0]).toMatchObject({ date: '2026-11-24', role: 'primary', workingSets: 3, topSet: { weightKg: 70, reps: 8 } });
    expect(d.trend).toMatchObject({ sessions: 2 });
    expect(d.trend!.last).toBeGreaterThan(d.trend!.first);

    const triceps = muscleDetail('triceps', data, effort, '2026-11-25', new Date('2026-11-25T11:00:00Z'), 1);
    expect(triceps.history[0]?.role).toBe('secondary');
    expect(triceps.sessionsThisMonth).toBe(0);

    const none = muscleDetail('calves', data, effort, '2026-11-25', new Date(), 1);
    expect(none.lastTrained).toBeNull();
    expect(none.recommendations[0]).toMatch(/Aún no hay/);
  });
});
