import type { Equipment, Exercise, ExerciseCategory, MuscleId, TrainingGroup } from './types';
import { GROUP_MUSCLES } from './muscles';

/** Minúsculas sin acentos para búsquedas tolerantes ("triceps" encuentra "Tríceps"). */
export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export interface ExerciseFilter {
  query?: string;
  categories?: ExerciseCategory[];
  equipment?: Equipment[];
  muscles?: MuscleId[];
  group?: TrainingGroup | null;
  onlyIds?: ReadonlySet<string>;
  source?: 'library' | 'custom' | 'all';
}

function matchesQuery(e: Exercise, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const haystack = normalizeText([e.nameEs, e.nameEn, ...e.aliases].join(' '));
  return tokens.every((t) => haystack.includes(t));
}

/** Relevancia simple: coincidencia al inicio del nombre primero. */
function score(e: Exercise, q: string): number {
  if (!q) return 0;
  const name = normalizeText(e.nameEs);
  if (name.startsWith(q)) return 0;
  if (name.includes(q)) return 1;
  return 2;
}

export function filterExercises(exercises: readonly Exercise[], f: ExerciseFilter): Exercise[] {
  const q = normalizeText(f.query ?? '');
  const tokens = q.split(/\s+/).filter(Boolean);
  const groupMuscles = f.group ? new Set(GROUP_MUSCLES[f.group]) : null;
  const result = exercises.filter((e) => {
    if (f.source && f.source !== 'all' && e.source !== f.source) return false;
    if (f.onlyIds && !f.onlyIds.has(e.id)) return false;
    if (f.categories?.length && !f.categories.includes(e.category)) return false;
    if (f.equipment?.length && !e.equipment.some((eq) => f.equipment!.includes(eq))) return false;
    if (f.muscles?.length && !e.primaryMuscles.some((m) => f.muscles!.includes(m))) return false;
    if (groupMuscles) {
      const isCardioGroup = f.group === 'cardio' && e.category === 'cardio';
      const isMobilityGroup = f.group === 'mobility' && e.category === 'mobility';
      const matchesMuscle = e.category !== 'cardio' && e.category !== 'mobility' && e.primaryMuscles.some((m) => groupMuscles.has(m));
      if (!isCardioGroup && !isMobilityGroup && !matchesMuscle && f.group !== 'full_body') return false;
    }
    return matchesQuery(e, tokens);
  });
  return result.sort((a, b) => score(a, q) - score(b, q) || a.nameEs.localeCompare(b.nameEs, 'es'));
}
