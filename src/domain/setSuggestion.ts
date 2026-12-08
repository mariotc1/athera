import type { ExerciseSet } from './types';

export type SetValues = Pick<ExerciseSet, 'weightKg' | 'reps' | 'durationSec'>;

const FIELDS = ['weightKg', 'reps', 'durationSec'] as const;

/**
 * Valores sugeridos para una serie vacía, campo a campo:
 * 1. la serie anterior del mismo tipo en este entreno (lo que acabas de hacer manda);
 * 2. la serie equivalente de la última vez (mismo tipo y posición, o la última de ese tipo).
 *
 * Se muestran en gris y se aplican solo si el usuario completa la serie sin escribir nada:
 * nunca se guardan como si los hubiera introducido él.
 */
export function suggestSetValues(set: ExerciseSet, siblings: readonly ExerciseSet[], previous: readonly ExerciseSet[] = []): SetValues {
  const sameType = (s: ExerciseSet) => (s.type === 'warmup') === (set.type === 'warmup');
  const before = siblings.filter((s) => s.order < set.order && sameType(s)).sort((a, b) => b.order - a.order);
  const position = siblings.filter((s) => s.order < set.order && sameType(s)).length;
  const prevOfType = previous.filter(sameType);
  const prevMatch = prevOfType[position] ?? prevOfType[prevOfType.length - 1];

  const out: SetValues = { weightKg: null, reps: null, durationSec: null };
  for (const k of FIELDS) {
    out[k] = before.find((s) => s[k] !== null)?.[k] ?? prevMatch?.[k] ?? null;
  }
  return out;
}

/** Campos vacíos de la serie que se rellenarían con la sugerencia. */
export function fillFromSuggestion(set: ExerciseSet, suggestion: SetValues): Partial<SetValues> {
  const fill: Partial<SetValues> = {};
  for (const k of FIELDS) if (set[k] === null && suggestion[k] !== null) fill[k] = suggestion[k];
  return fill;
}
