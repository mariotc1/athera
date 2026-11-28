import type { ExerciseCategory, MuscleId, TrainingGroup } from './types';

/** Músculos que componen cada grupo de entrenamiento. */
export const GROUP_MUSCLES: Record<TrainingGroup, MuscleId[]> = {
  chest: ['chest'],
  back: ['lats', 'upper_back', 'traps', 'lower_back'],
  shoulders: ['front_delts', 'side_delts', 'rear_delts'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  quads: ['quads', 'adductors'],
  hamstrings: ['hamstrings'],
  glutes: ['glutes', 'abductors'],
  calves: ['calves'],
  forearms: ['forearms'],
  core: ['abs', 'obliques'],
  cardio: [],
  mobility: [],
  full_body: [],
};

/** Grupo de entrenamiento principal al que pertenece cada músculo. */
export const MUSCLE_GROUP: Record<MuscleId, TrainingGroup> = {
  chest: 'chest',
  front_delts: 'shoulders',
  side_delts: 'shoulders',
  rear_delts: 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'forearms',
  upper_back: 'back',
  lats: 'back',
  traps: 'back',
  lower_back: 'back',
  abs: 'core',
  obliques: 'core',
  quads: 'quads',
  hamstrings: 'hamstrings',
  glutes: 'glutes',
  adductors: 'quads',
  abductors: 'glutes',
  calves: 'calves',
};

/** Grupos que representan músculos concretos (excluye cardio, movilidad y cuerpo completo). */
export const MUSCULAR_GROUPS: TrainingGroup[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'forearms',
  'core',
];

export const UPPER_BODY_GROUPS: TrainingGroup[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms'];
export const LOWER_BODY_GROUPS: TrainingGroup[] = ['quads', 'hamstrings', 'glutes', 'calves'];

/**
 * Tamaño relativo de cada músculo. Se usa para estimar ventanas de recuperación:
 * los grupos grandes con mucho volumen suelen necesitar más tiempo entre estímulos duros.
 */
export type MuscleSize = 'small' | 'medium' | 'large';
export const MUSCLE_SIZE: Record<MuscleId, MuscleSize> = {
  chest: 'medium',
  front_delts: 'small',
  side_delts: 'small',
  rear_delts: 'small',
  biceps: 'small',
  triceps: 'small',
  forearms: 'small',
  upper_back: 'medium',
  lats: 'medium',
  traps: 'small',
  lower_back: 'medium',
  abs: 'small',
  obliques: 'small',
  quads: 'large',
  hamstrings: 'large',
  glutes: 'large',
  adductors: 'medium',
  abductors: 'small',
  calves: 'small',
};

/** Grupos de entrenamiento implicados por una lista de músculos (primarios). */
export function groupsForMuscles(muscles: readonly MuscleId[]): TrainingGroup[] {
  const set = new Set<TrainingGroup>();
  for (const m of muscles) set.add(MUSCLE_GROUP[m]);
  return [...set];
}

/** Músculos implicados en un conjunto de grupos. `full_body` implica todos los músculos. */
export function musclesForGroups(groups: readonly TrainingGroup[]): MuscleId[] {
  if (groups.includes('full_body')) return Object.keys(MUSCLE_GROUP) as MuscleId[];
  const set = new Set<MuscleId>();
  for (const g of groups) for (const m of GROUP_MUSCLES[g]) set.add(m);
  return [...set];
}

/** Grupo de entrenamiento asociado a una categoría de ejercicio. */
export const CATEGORY_GROUPS: Record<ExerciseCategory, TrainingGroup[]> = {
  chest: ['chest'],
  back: ['back'],
  shoulders: ['shoulders'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  legs: ['quads', 'hamstrings'],
  glutes: ['glutes'],
  calves: ['calves'],
  core: ['core'],
  cardio: ['cardio'],
  mobility: ['mobility'],
};
