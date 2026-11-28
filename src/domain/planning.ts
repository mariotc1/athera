import { CATEGORY_GROUPS, GROUP_MUSCLES, MUSCLE_GROUP } from './muscles';
import type { Exercise, ExerciseSnapshot, MuscleId, PlannedExercise, SessionKind, TrainingGroup } from './types';

/** Segundos medios de trabajo por serie (ejecución + preparación). */
const WORK_SEC_PER_SET = 45;
const SETUP_SEC_PER_EXERCISE = 60;
const WARMUP_MIN = 5;

/**
 * Duración estimada de una sesión (minutos, redondeada a 5).
 * Fuerza: series × (trabajo + descanso) + preparación por ejercicio + calentamiento general.
 * Cardio / por tiempo: duración planificada (o 20 min si no se indica).
 */
export function estimateSessionMinutes(exercises: readonly PlannedExercise[], exerciseMap: ReadonlyMap<string, Exercise>): number {
  if (exercises.length === 0) return 0;
  let sec = WARMUP_MIN * 60;
  for (const pe of exercises) {
    const ex = exerciseMap.get(pe.exerciseId);
    if (ex?.type === 'cardio' || (ex?.type === 'duration' && pe.durationMin)) {
      sec += (pe.durationMin ?? 20) * 60;
      continue;
    }
    sec += SETUP_SEC_PER_EXERCISE + pe.sets * WORK_SEC_PER_SET + Math.max(0, pe.sets - 1) * pe.restSec;
  }
  return Math.max(5, Math.round(sec / 300) * 5);
}

/** Grupos de entrenamiento inferidos de los ejercicios (músculos primarios). */
export function groupsFromExercises(exercises: readonly PlannedExercise[], exerciseMap: ReadonlyMap<string, Exercise>): TrainingGroup[] {
  return groupsFromSnapshots(exercises.map((pe) => exerciseMap.get(pe.exerciseId)).filter((e): e is Exercise => !!e));
}

/** Grupos a partir de datos mínimos de ejercicio (sirve para ejercicios y snapshots históricos). */
export function groupsFromSnapshots(items: readonly Pick<ExerciseSnapshot, 'category' | 'primaryMuscles'>[]): TrainingGroup[] {
  const set = new Set<TrainingGroup>();
  for (const ex of items) {
    if (ex.category === 'cardio' || ex.category === 'mobility') {
      for (const g of CATEGORY_GROUPS[ex.category]) set.add(g);
      continue;
    }
    for (const m of ex.primaryMuscles) set.add(MUSCLE_GROUP[m]);
  }
  return [...set];
}

/** Tipo de sesión sugerido a partir de sus grupos. */
export function inferSessionKind(groups: readonly TrainingGroup[]): SessionKind {
  const muscular = groups.filter((g) => g !== 'cardio' && g !== 'mobility' && g !== 'core');
  if (groups.length === 0) return 'strength';
  if (muscular.length === 0) {
    if (groups.every((g) => g === 'cardio')) return 'cardio';
    if (groups.every((g) => g === 'core')) return 'core';
    if (groups.every((g) => g === 'mobility')) return 'mobility';
    return 'mixed';
  }
  return groups.includes('cardio') ? 'mixed' : 'strength';
}

/** Series planificadas por músculo. Primario = 1, secundario = `secondaryWeight`. */
export function plannedSetsByMuscle(
  exercises: readonly PlannedExercise[],
  groups: readonly TrainingGroup[],
  exerciseMap: ReadonlyMap<string, Exercise>,
  secondaryWeight = 0.5,
): Map<MuscleId, number> {
  const map = new Map<MuscleId, number>();
  const add = (m: MuscleId, v: number) => map.set(m, (map.get(m) ?? 0) + v);
  let counted = false;
  for (const pe of exercises) {
    const ex = exerciseMap.get(pe.exerciseId);
    if (!ex || ex.type === 'cardio' || ex.category === 'mobility') continue;
    counted = true;
    for (const m of ex.primaryMuscles) add(m, pe.sets);
    for (const m of ex.secondaryMuscles) add(m, pe.sets * secondaryWeight);
  }
  // Sesión sin ejercicios concretos: asumimos un volumen moderado (6 series) por músculo principal de cada grupo.
  if (!counted) {
    const assumed = groups.includes('full_body') ? 3 : 6;
    const muscular = groups.includes('full_body')
      ? (['chest', 'lats', 'upper_back', 'front_delts', 'quads', 'hamstrings', 'glutes'] as MuscleId[])
      : groups.flatMap((g) => GROUP_MUSCLES[g].slice(0, 2));
    for (const m of muscular) add(m, assumed);
  }
  return map;
}

/**
 * Series planificadas por grupo de entrenamiento. Cada serie cuenta una sola vez por grupo
 * (un remo que implica dorsales y espalda alta suma sus series a «Espalda» una vez, no dos):
 * peso 1 si algún músculo principal pertenece al grupo, `secondaryWeight` si solo un secundario.
 */
export function plannedSetsByGroup(
  exercises: readonly PlannedExercise[],
  groups: readonly TrainingGroup[],
  exerciseMap: ReadonlyMap<string, Exercise>,
  secondaryWeight = 0.5,
): Map<TrainingGroup, number> {
  const map = new Map<TrainingGroup, number>();
  let counted = false;
  for (const pe of exercises) {
    const ex = exerciseMap.get(pe.exerciseId);
    if (!ex || ex.type === 'cardio' || ex.category === 'mobility') continue;
    counted = true;
    const weights = new Map<TrainingGroup, number>();
    for (const m of ex.secondaryMuscles) weights.set(MUSCLE_GROUP[m], secondaryWeight);
    for (const m of ex.primaryMuscles) weights.set(MUSCLE_GROUP[m], 1);
    for (const [g, w] of weights) map.set(g, (map.get(g) ?? 0) + pe.sets * w);
  }
  if (!counted) {
    const assumed = groups.includes('full_body') ? 3 : 6;
    const target = groups.includes('full_body') ? (['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes'] as TrainingGroup[]) : groups;
    for (const g of target) if (GROUP_MUSCLES[g].length) map.set(g, assumed);
  }
  return map;
}

/** Patrones de los ejercicios multiarticulares principales. */
const MAIN_PATTERNS = new Set(['horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull', 'squat', 'hinge', 'lunge']);

/**
 * Prescripción por defecto según el tipo de ejercicio:
 * - multiarticulares principales con carga (barra, máquina, mancuernas): 6–10 repeticiones;
 * - multiarticulares accesorios o con peso corporal: 8–12;
 * - aislamiento, core y gemelos: 10–15.
 */
export function defaultPlannedExercise(ex: Exercise, key: string, experience: 'beginner' | 'intermediate' | 'advanced' = 'intermediate'): PlannedExercise {
  if (ex.type === 'cardio') return { key, exerciseId: ex.id, sets: 1, repsMin: 0, repsMax: 0, restSec: 0, durationMin: 25 };
  if (ex.type === 'duration') return { key, exerciseId: ex.id, sets: 3, repsMin: 0, repsMax: 0, restSec: ex.defaultRestSec, durationMin: 1 };
  const isolation = !MAIN_PATTERNS.has(ex.movementPattern) || ex.category === 'core' || ex.category === 'calves';
  const heavy = !isolation && ex.type === 'weight_reps' && ex.defaultRestSec >= 120;
  const [repsMin, repsMax] = isolation ? [10, 15] : heavy ? [6, 10] : [8, 12];
  const sets = experience === 'beginner' ? (isolation ? 2 : 3) : 3;
  return { key, exerciseId: ex.id, sets, repsMin, repsMax, restSec: ex.defaultRestSec };
}
