import type { Exercise } from './types';

/**
 * Alternativas a un ejercicio cuando la máquina está ocupada o algo molesta: mismo músculo
 * principal y mismo tipo de registro (peso y reps, reps, tiempo…). Primero las del mismo patrón
 * de movimiento (trabajan igual) y, a igualdad, las que ya has hecho (las conoces y tienen
 * referencia para Atlas). Nunca propone el mismo ejercicio ni uno archivado.
 */
export function exerciseAlternatives(
  current: Pick<Exercise, 'id' | 'primaryMuscles' | 'movementPattern' | 'type'>,
  library: readonly Exercise[],
  usage: ReadonlyMap<string, number>,
  limit = 8,
): Exercise[] {
  const main = current.primaryMuscles[0];
  if (!main) return [];
  const sameKind = (e: Exercise) => (current.type === 'weight_reps' || current.type === 'bodyweight_reps' ? e.type === 'weight_reps' || e.type === 'bodyweight_reps' : e.type === current.type);
  return library
    .filter((e) => e.id !== current.id && !e.archived && sameKind(e) && e.primaryMuscles.includes(main))
    .map((e) => {
      const used = usage.get(e.id) ?? 0;
      return { e, score: (e.movementPattern === current.movementPattern ? 100 : 0) + (used ? 40 + Math.min(10, used) : 0) + (e.primaryMuscles[0] === main ? 20 : 0) };
    })
    .sort((a, b) => b.score - a.score || a.e.nameEs.localeCompare(b.e.nameEs, 'es'))
    .slice(0, limit)
    .map((x) => x.e);
}
