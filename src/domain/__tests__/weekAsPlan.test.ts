import { describe, expect, it } from 'vitest';
import { hasChanges, plannedFromDone, sessionChanges, shouldOfferWeekAsPlan, weekAsPlan } from '@/domain/weekAsPlan';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

// Semana del lunes 7 al domingo 13 de diciembre de 2026.
const mon = workout({ name: 'Pecho', date: '2026-12-07' });
const wed = workout({ name: 'Pierna', date: '2026-12-09' });
const nextWeek = workout({ name: 'Otro', date: '2026-12-14' });
const bench = workoutExercise(mon.id, 'bench', { order: 0, restSec: 120 });
const fly = workoutExercise(mon.id, 'fly', { order: 1, snapshot: snapshot({ nameEs: 'Aperturas' }) });
const skipped = workoutExercise(mon.id, 'dips', { order: 2 });
const squat = workoutExercise(wed.id, 'squat', { order: 0, plannedRepsMin: 6, plannedRepsMax: 10, snapshot: snapshot({ primaryMuscles: ['quads', 'glutes'], category: 'legs' }) });
const run = workoutExercise(wed.id, 'run', { order: 1, cardio: { durationSec: 1500 }, snapshot: snapshot({ type: 'cardio', category: 'cardio', primaryMuscles: [] }) });
const data = {
  workouts: [mon, wed, nextWeek],
  exercises: [bench, fly, skipped, squat, run, workoutExercise(nextWeek.id, 'x')],
  sets: [
    set(bench, 60, 10), set(bench, 60, 8), set(bench, 40, 12, { type: 'warmup' }),
    set(fly, 15, 12),
    set(skipped, 20, 8, { completed: false }),
    set(squat, 80, 8), set(squat, 80, 7), set(squat, 80, 6),
    set(run, null, null, { durationSec: 1500 }),
  ],
};

describe('guardar la semana como plan', () => {
  const sessions = weekAsPlan(data, '2026-12-07');

  it('convierte cada entreno de la semana en una sesión del mismo día', () => {
    expect(sessions.map((s) => [s.weekday, s.name])).toEqual([[0, 'Pecho'], [2, 'Pierna']]);
  });

  it('solo con lo realmente hecho y con una prescripción para progresar', () => {
    const [pecho, pierna] = sessions;
    expect(pecho!.exercises.map((e) => e.exerciseId)).toEqual(['bench', 'fly']);
    expect(pecho!.exercises[0]).toMatchObject({ sets: 2, repsMin: 8, repsMax: 10, restSec: 120 });
    expect(pecho!.exercises[1]).toMatchObject({ sets: 1, repsMin: 12, repsMax: 14 });
    expect(pierna!.exercises[0]).toMatchObject({ sets: 3, repsMin: 6, repsMax: 10 });
    expect(pierna!.exercises[1]).toMatchObject({ durationMin: 25 });
    expect(pierna!.groups).toEqual(expect.arrayContaining(['quads', 'cardio']));
  });

  it('un entreno libre se nombra por lo que trabaja', () => {
    const free = workout({ name: 'Entrenamiento libre', date: '2026-12-11' });
    const sq = workoutExercise(free.id, 'squat', { snapshot: snapshot({ primaryMuscles: ['quads', 'glutes'], category: 'legs' }) });
    const [s] = weekAsPlan({ workouts: [free], exercises: [sq], sets: [set(sq, 80, 8)] }, '2026-12-07');
    expect(s!.name).toBe('Cuádriceps y glúteos');
  });

  it('Atlas lo propone solo el domingo, sin plan, con dos entrenos y si no lo has descartado', () => {
    const base = { today: '2026-12-13', hasPlan: false, sessions: 2 };
    expect(shouldOfferWeekAsPlan(base)).toBe(true);
    expect(shouldOfferWeekAsPlan({ ...base, today: '2026-12-12' })).toBe(false);
    expect(shouldOfferWeekAsPlan({ ...base, hasPlan: true })).toBe(false);
    expect(shouldOfferWeekAsPlan({ ...base, sessions: 1 })).toBe(false);
    expect(shouldOfferWeekAsPlan({ ...base, dismissedWeek: '2026-12-07' })).toBe(false);
    expect(shouldOfferWeekAsPlan({ ...base, dismissedWeek: '2026-11-30' })).toBe(true);
  });
});

describe('cambios en una sesión del plan', () => {
  const planned = [
    { key: 'a', exerciseId: 'bench', sets: 4, repsMin: 6, repsMax: 8, restSec: 150 },
    { key: 'b', exerciseId: 'dips', sets: 3, repsMin: 8, repsMax: 12, restSec: 90 },
  ];
  const done = [bench, fly];

  it('detecta ejercicios añadidos, quitados y cambios de orden', () => {
    expect(sessionChanges(planned, done)).toEqual({ added: ['fly'], removed: ['dips'], reordered: false });
    expect(sessionChanges(planned, [fly, bench].map((e, i) => ({ ...e, order: i })))).toMatchObject({ reordered: false });
    const swapped = sessionChanges([...planned].reverse(), [bench, { ...skipped, exerciseId: 'dips' }]);
    expect(swapped.reordered).toBe(true);
    expect(hasChanges(sessionChanges(planned.slice(0, 1), [bench]))).toBe(false);
  });

  it('al guardar, los ejercicios que ya estaban conservan su prescripción del plan', () => {
    const next = plannedFromDone([bench, fly], data.sets, planned);
    expect(next[0]).toMatchObject({ exerciseId: 'bench', sets: 4, repsMin: 6, repsMax: 8 });
    expect(next[1]).toMatchObject({ exerciseId: 'fly', sets: 1 });
  });
});
