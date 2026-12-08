import { describe, expect, it } from 'vitest';
import { fillFromSuggestion, suggestSetValues } from '@/domain/setSuggestion';
import type { ExerciseSet } from '@/domain/types';

function set(order: number, values: Partial<ExerciseSet> = {}): ExerciseSet {
  return {
    id: `s${order}`,
    workoutId: 'w',
    workoutExerciseId: 'we',
    exerciseId: 'e',
    order,
    type: 'working',
    weightKg: null,
    reps: null,
    rir: null,
    rpe: null,
    durationSec: null,
    completed: false,
    completedAt: null,
    ...values,
  };
}

describe('sugerencia de valores de una serie', () => {
  const lastTime = [set(0, { type: 'warmup', weightKg: 20, reps: 10 }), set(1, { weightKg: 60, reps: 8 }), set(2, { weightKg: 62.5, reps: 6 })];

  it('sin nada escrito hoy, propone la serie equivalente de la última vez', () => {
    const today = [set(0), set(1)];
    expect(suggestSetValues(today[0]!, today, lastTime)).toEqual({ weightKg: 60, reps: 8, durationSec: null });
    expect(suggestSetValues(today[1]!, today, lastTime)).toEqual({ weightKg: 62.5, reps: 6, durationSec: null });
  });

  it('más allá de las series de la última vez repite la última de ese tipo', () => {
    const today = [set(0, { weightKg: null }), set(1), set(2)];
    expect(suggestSetValues(today[2]!, [today[2]!], lastTime).weightKg).toBe(60);
    expect(suggestSetValues(today[2]!, today.slice(0, 2).concat(today[2]!), lastTime).weightKg).toBe(62.5);
  });

  it('lo hecho hoy manda sobre la última vez, campo a campo', () => {
    const today = [set(0, { weightKg: 70, reps: null }), set(1)];
    expect(suggestSetValues(today[1]!, today, lastTime)).toEqual({ weightKg: 70, reps: 6, durationSec: null });
  });

  it('los calentamientos solo se sugieren a partir de calentamientos', () => {
    const today = [set(0, { type: 'warmup' })];
    expect(suggestSetValues(today[0]!, today, lastTime)).toMatchObject({ weightKg: 20, reps: 10 });
  });

  it('sin historial no sugiere nada', () => {
    expect(suggestSetValues(set(0), [set(0)])).toEqual({ weightKg: null, reps: null, durationSec: null });
  });

  it('solo rellena los campos vacíos', () => {
    expect(fillFromSuggestion(set(0, { reps: 5 }), { weightKg: 60, reps: 8, durationSec: null })).toEqual({ weightKg: 60 });
  });
});
