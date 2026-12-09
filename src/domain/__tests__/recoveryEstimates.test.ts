import { describe, expect, it } from 'vitest';
import { recoveryEstimates } from '@/domain/coach/recoveryEstimates';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

const effort = { rirThreshold: 3, countUnknown: true, secondaryWeight: 0.5 };
const now = new Date('2026-11-25T18:00:00');

describe('estimación de recuperación', () => {
  const heavy = workout({ id: 'heavy', date: '2026-11-24', startedAt: '2026-11-24T08:00:00', endedAt: '2026-11-24T09:00:00' });
  const light = workout({ id: 'light', date: '2026-11-25', startedAt: '2026-11-25T08:00:00', endedAt: '2026-11-25T09:00:00' });
  const squat = workoutExercise(heavy.id, 'squat', { snapshot: snapshot({ primaryMuscles: ['quads'], secondaryMuscles: ['glutes'] }) });
  const hip = workoutExercise(light.id, 'hip', { snapshot: snapshot({ primaryMuscles: ['glutes'], secondaryMuscles: ['quads'] }) });
  const data = {
    workouts: [heavy, light],
    exercises: [squat, hip],
    sets: [...Array.from({ length: 8 }, () => set(squat, 100, 5, { rir: 1 })), set(hip, 80, 10), set(hip, 80, 10)],
  };
  const byMuscle = new Map(recoveryEstimates(data, effort, 1, '2026-11-25', now).map((e) => [e.muscle, e]));

  it('un roce como secundario no borra la fatiga de una sesión dura anterior', () => {
    const quads = byMuscle.get('quads')!;
    // Manda la sesión pesada: 8 series de principal, no la serie ponderada de ayer.
    expect(quads).toMatchObject({ hoursSince: 33, lastSessionSets: 8, primary: true });
    expect(quads.windowHours).toBeGreaterThan(60);
  });

  it('un músculo secundario recibe una fracción de cada serie y una ventana más corta', () => {
    const glutesHeavy = 8 * 0.5; // secundarios en la sentadilla
    const glutes = byMuscle.get('glutes')!;
    expect(glutes.windowHours).toBeLessThan(byMuscle.get('quads')!.windowHours);
    expect([glutesHeavy, 2]).toContain(glutes.lastSessionSets);
  });

  it('una sola serie de secundario no se considera fatigante', () => {
    const single = { ...data, sets: [set(hip, 80, 10)], workouts: [light], exercises: [hip] };
    expect(recoveryEstimates(single, effort, 1, '2026-11-25', now).map((e) => e.muscle)).toEqual(['glutes']);
  });
});
