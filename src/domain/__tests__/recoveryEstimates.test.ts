import { describe, expect, it } from 'vitest';
import { recoveryEstimates, setEffortFactor, strengthReference } from '@/domain/coach/recoveryEstimates';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

const effort = { rirThreshold: 3, countUnknown: true, secondaryWeight: 0.5 };

describe('carga y recuperación por músculo', () => {
  const back = workout({ id: 'back', date: '2026-11-24', startedAt: '2026-11-24T08:00:00', endedAt: '2026-11-24T09:00:00' });
  const pull = (id: string) => workoutExercise(back.id, id, { snapshot: snapshot({ nameEs: id, primaryMuscles: ['lats'], secondaryMuscles: ['biceps'] }) });
  const exercises = ['dominadas', 'jalon', 'remo', 'pullover', 'remo-unilateral'].map(pull);
  const fullBack = { workouts: [back], exercises, sets: exercises.flatMap((e) => [set(e, 60, 10, { rir: 2 }), set(e, 60, 10, { rir: 2 }), set(e, 60, 10, { rir: 1 })]) };
  const at = (iso: string, data: typeof fullBack) => new Map(recoveryEstimates(data, effort, 1, iso.slice(0, 10), new Date(iso)).map((e) => [e.muscle, e]));

  it('una sesión dura deja el músculo muy cargado al terminar y tarda días en estar listo', () => {
    const lats = at('2026-11-24T10:00:00', fullBack).get('lats')!;
    expect(lats.level).toBe('high');
    expect(lats.hoursLeft).toBeGreaterThan(60);
  });

  it('pasa por cargado y casi listo antes de estar listo, sin desaparecer en unas horas', () => {
    expect(at('2026-11-24T22:00:00', fullBack).get('lats')!.level).toBe('high');
    expect(at('2026-11-25T23:00:00', fullBack).get('lats')!.level).toBe('moderate');
    expect(at('2026-11-26T22:00:00', fullBack).get('lats')!.level).toBe('light');
    expect(at('2026-11-28T12:00:00', fullBack).get('lats')!.level).toBe('ready');
  });

  it('unas dominadas sueltas no tiñen la espalda, aunque sean tu récord de repeticiones', () => {
    const solo = { workouts: [back], exercises: [exercises[0]!], sets: [set(exercises[0]!, null, 15)] };
    const lats = at('2026-11-24T10:00:00', solo).get('lats');
    expect(lats?.level ?? 'ready').toBe('ready');
  });

  it('sin RIR, una serie cerca de tu máximo pesa mucho más que una lejos de él', () => {
    const ext = workoutExercise(back.id, 'ext', { snapshot: snapshot({ primaryMuscles: ['quads'], secondaryMuscles: [] }) });
    const pyramid = [set(ext, 52, 8), set(ext, 86, 10), set(ext, 116, 5)];
    const ref = strengthReference({ workouts: [back], exercises: [ext], sets: pyramid }, '2026-11-24').get('ext');
    const [light, , top] = pyramid.map((s) => setEffortFactor(s, ref));
    expect(top).toBeGreaterThan(1);
    expect(light).toBeLessThan(0.7);
    // Con RIR apuntado manda el RIR.
    expect(setEffortFactor({ ...pyramid[0]!, rir: 0 }, ref)).toBeGreaterThan(1);
  });

  it('el secundario recibe solo una parte y se recupera antes', () => {
    const est = at('2026-11-24T10:00:00', fullBack);
    expect(est.get('biceps')!.lastSessionSets).toBeLessThan(est.get('lats')!.lastSessionSets);
    expect(est.get('biceps')!.hoursLeft).toBeLessThan(est.get('lats')!.hoursLeft);
    expect(est.get('biceps')!.primary).toBe(false);
  });

  it('volver a cargarlo antes de recuperarse suma lo que quedaba', () => {
    const again = workout({ id: 'again', date: '2026-11-25', startedAt: '2026-11-25T18:00:00', endedAt: '2026-11-25T19:00:00' });
    const e = workoutExercise(again.id, 'jalon', { snapshot: snapshot({ primaryMuscles: ['lats'], secondaryMuscles: [] }) });
    const second = { workouts: [again], exercises: [e], sets: [set(e, 60, 10, { rir: 2 }), set(e, 60, 10, { rir: 2 })] };
    const both = { workouts: [back, again], exercises: [...exercises, e], sets: [...fullBack.sets, ...second.sets] };
    const alone = at('2026-11-25T20:00:00', second).get('lats')!;
    const stacked = at('2026-11-25T20:00:00', both).get('lats')!;
    expect(stacked.hoursLeft).toBeGreaterThan(alone.hoursLeft);
    expect(stacked.level).toBe('high');
  });

  it('dice qué ejercicios lo cargaron', () => {
    const lats = at('2026-11-24T10:00:00', fullBack).get('lats')!;
    expect(lats.lastSession.exercises).toHaveLength(5);
    expect(lats.lastSession.exercises[0]).toMatchObject({ sets: 3, primary: true });
  });
});
