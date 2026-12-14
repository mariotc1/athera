import { describe, expect, it } from 'vitest';
import { FATIGUE_READY, recoveryEstimates } from '@/domain/coach/recoveryEstimates';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

const effort = { rirThreshold: 3, countUnknown: true, secondaryWeight: 0.5 };

describe('fatiga por músculo', () => {
  const back = workout({ id: 'back', date: '2026-11-24', startedAt: '2026-11-24T08:00:00', endedAt: '2026-11-24T09:00:00' });
  const pull = (id: string) => workoutExercise(back.id, id, { snapshot: snapshot({ nameEs: id, primaryMuscles: ['lats'], secondaryMuscles: ['biceps'] }) });
  const exercises = ['dominadas', 'jalon', 'remo', 'pullover', 'remo-unilateral'].map(pull);
  const fullBack = { workouts: [back], exercises, sets: exercises.flatMap((e) => [set(e, 60, 10, { rir: 2 }), set(e, 60, 10, { rir: 2 }), set(e, 60, 10, { rir: 1 })]) };
  const fewPullups = { workouts: [back], exercises: [exercises[0]!], sets: [set(exercises[0]!, 0, 5, { rir: 2 })] };
  const at = (iso: string, data: typeof fullBack) => new Map(recoveryEstimates(data, effort, 1, iso.slice(0, 10), new Date(iso)).map((e) => [e.muscle, e]));

  it('una sesión completa de espalda carga mucho más que unas dominadas sueltas', () => {
    const full = at('2026-11-24T12:00:00', fullBack).get('lats')!;
    expect(full.level).toBe('high');
    expect(full.hoursLeft).toBeGreaterThan(40);
    // Una serie suelta no llega a cargar el músculo: no aparece como cargado.
    expect(at('2026-11-24T12:00:00', fewPullups).get('lats')).toMatchObject({ level: 'ready', hoursLeft: 0 });
  });

  it('el músculo secundario recibe solo una fracción y se recupera antes', () => {
    const est = at('2026-11-24T12:00:00', fullBack);
    expect(est.get('biceps')!.fatigue).toBeLessThan(est.get('lats')!.fatigue);
    expect(est.get('biceps')!.hoursLeft).toBeLessThan(est.get('lats')!.hoursLeft);
    expect(est.get('biceps')!.primary).toBe(false);
  });

  it('la carga se disipa con el tiempo hasta quedar lista', () => {
    const later = at('2026-11-27T12:00:00', fullBack).get('lats')!;
    expect(later.fatigue).toBeLessThan(FATIGUE_READY);
    expect(later.level).toBe('ready');
  });

  it('dice qué ejercicios lo cargaron', () => {
    const lats = at('2026-11-24T12:00:00', fullBack).get('lats')!;
    expect(lats.lastSession.exercises).toHaveLength(5);
    expect(lats.lastSession.exercises[0]).toMatchObject({ sets: 3, primary: true });
  });
});
