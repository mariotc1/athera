import type { ExperienceLevel, Exercise, MuscleId, TrainingGroup, TrainingObjective } from '../types';

/**
 * Conocimiento de programación del entrenamiento que usa Atlas. Todo es explícito y está
 * documentado en docs/METHODOLOGY.md («Cómo programa Atlas»):
 *
 * - Prescripción (series, repeticiones y descanso) según el objetivo y el papel del ejercicio en
 *   la sesión: el básico pesado del día, un multiarticular accesorio o un aislamiento.
 * - Volumen semanal orientativo por grupo muscular según el nivel y el objetivo.
 * - Huecos de cada tipo de sesión definidos por patrón de movimiento (no solo por músculo): una
 *   sesión de empuje tiene un press horizontal, un press vertical, elevaciones laterales y
 *   tríceps; nunca un ejercicio de deltoide posterior ni cuatro presses de pecho seguidos.
 */

export type ExerciseRole = 'main' | 'secondary' | 'isolation';

export interface Dose {
  sets: number;
  repsMin: number;
  repsMax: number;
  restSec: number;
}

/**
 * Prescripción base (nivel intermedio) por objetivo y papel. Rangos habituales en la
 * literatura y la práctica: fuerza con pocas repeticiones y descansos largos; hipertrofia en
 * 6–15 repeticiones cerca del fallo; resistencia con más repeticiones y descansos cortos.
 */
const DOSES: Record<TrainingObjective, Record<ExerciseRole, Dose>> = {
  strength: {
    main: { sets: 4, repsMin: 4, repsMax: 6, restSec: 180 },
    secondary: { sets: 3, repsMin: 6, repsMax: 8, restSec: 150 },
    isolation: { sets: 3, repsMin: 8, repsMax: 12, restSec: 90 },
  },
  hypertrophy: {
    main: { sets: 3, repsMin: 6, repsMax: 10, restSec: 150 },
    secondary: { sets: 3, repsMin: 8, repsMax: 12, restSec: 105 },
    isolation: { sets: 3, repsMin: 10, repsMax: 15, restSec: 75 },
  },
  fat_loss: {
    main: { sets: 3, repsMin: 6, repsMax: 10, restSec: 120 },
    secondary: { sets: 3, repsMin: 8, repsMax: 12, restSec: 90 },
    isolation: { sets: 3, repsMin: 12, repsMax: 15, restSec: 60 },
  },
  health: {
    main: { sets: 3, repsMin: 8, repsMax: 12, restSec: 105 },
    secondary: { sets: 3, repsMin: 10, repsMax: 12, restSec: 90 },
    isolation: { sets: 2, repsMin: 12, repsMax: 15, restSec: 60 },
  },
  endurance: {
    main: { sets: 3, repsMin: 10, repsMax: 15, restSec: 75 },
    secondary: { sets: 3, repsMin: 12, repsMax: 15, restSec: 60 },
    isolation: { sets: 2, repsMin: 15, repsMax: 20, restSec: 45 },
  },
  performance: {
    main: { sets: 4, repsMin: 3, repsMax: 6, restSec: 180 },
    secondary: { sets: 3, repsMin: 6, repsMax: 10, restSec: 120 },
    isolation: { sets: 3, repsMin: 10, repsMax: 12, restSec: 75 },
  },
};

/**
 * Series, repeticiones y descanso para un ejercicio en un papel dado.
 * - Principiante: nunca por debajo de 6 repeticiones (primero se aprende la técnica) y una serie
 *   menos en aislamientos.
 * - Ejercicios con el propio peso sencillos (flexiones, puentes, crunch): 10–20 repeticiones,
 *   porque no se puede ajustar la carga.
 * - Gemelos y core: rangos altos, que es donde mejor responden y más seguros son.
 */
export function prescribe(ex: Pick<Exercise, 'type' | 'difficulty' | 'category' | 'primaryMuscles'>, role: ExerciseRole, goal: TrainingObjective, experience: ExperienceLevel): Dose {
  const base = { ...DOSES[goal][role] };
  if (experience === 'beginner') {
    base.repsMin = Math.max(6, base.repsMin);
    base.repsMax = Math.max(base.repsMin + 2, base.repsMax);
    if (role === 'isolation') base.sets = Math.max(2, base.sets - 1);
    if (role === 'main') base.sets = Math.min(3, base.sets);
  }
  if (ex.type === 'bodyweight_reps' && ex.difficulty === 'beginner') {
    base.repsMin = Math.max(10, base.repsMin);
    base.repsMax = Math.max(20, base.repsMax);
    base.restSec = Math.min(base.restSec, 90);
  }
  if (ex.category === 'calves' || ex.category === 'core') {
    base.repsMin = Math.max(10, base.repsMin);
    base.repsMax = Math.max(15, base.repsMax);
    base.restSec = Math.min(base.restSec, 75);
  }
  return base;
}

// ---------------------------------------------------------------------------------------------
// Volumen semanal
// ---------------------------------------------------------------------------------------------

/**
 * Series semanales orientativas por grupo grande (principales = 1 serie, secundarios = 0,5).
 * Rangos conservadores dentro de lo que la evidencia asocia a progreso: más nivel tolera y
 * necesita más volumen. Los grupos pequeños (brazos, gemelos, hombro) reciben menos trabajo
 * directo porque ya trabajan en los multiarticulares.
 */
const WEEKLY_SETS: Record<ExperienceLevel, [number, number]> = {
  beginner: [6, 10],
  intermediate: [10, 16],
  advanced: [12, 20],
};

const GOAL_VOLUME: Record<TrainingObjective, number> = {
  hypertrophy: 1,
  fat_loss: 0.9,
  strength: 0.85,
  performance: 0.8,
  health: 0.7,
  endurance: 0.7,
};

const SMALL_GROUPS: readonly TrainingGroup[] = ['biceps', 'triceps', 'calves', 'core', 'forearms'];

export function weeklySetTarget(group: TrainingGroup, experience: ExperienceLevel, goal: TrainingObjective, priority: boolean): [number, number] {
  const [min, max] = WEEKLY_SETS[experience];
  const scale = GOAL_VOLUME[goal] * (SMALL_GROUPS.includes(group) ? 0.6 : 1) * (priority ? 1.25 : 1);
  // El glúteo trabaja en todas las sentadillas, zancadas y bisagras: tolera más volumen.
  return [Math.round(min * scale), Math.round(max * scale * (group === 'glutes' ? 1.5 : 1))];
}

/** Por encima de esto, en una sola sesión, más series de un mismo grupo apenas suman. */
export const MAX_SETS_PER_GROUP_PER_SESSION = 10;

/**
 * Ejercicios por sesión según el tiempo y el nivel. Llenar una sesión larga de ejercicios no da
 * más resultado: el tiempo extra se usa en más series de los básicos y en descansar bien.
 */
export function maxExercisesPerSession(minutes: number, experience: ExperienceLevel): number {
  const cap = experience === 'beginner' ? 6 : experience === 'intermediate' ? 7 : 8;
  return Math.max(3, Math.min(cap, Math.round((minutes - 10) / 8)));
}

/** Series máximas de un mismo ejercicio. */
export const MAX_SETS_PER_EXERCISE = 5;

// ---------------------------------------------------------------------------------------------
// Huecos de sesión
// ---------------------------------------------------------------------------------------------

export type SlotId =
  | 'chest_press'
  | 'chest_press_2'
  | 'chest_fly'
  | 'shoulder_press'
  | 'lateral_raise'
  | 'rear_delt'
  | 'triceps'
  | 'vertical_pull'
  | 'row'
  | 'biceps'
  | 'squat'
  | 'hinge'
  | 'unilateral'
  | 'leg_curl'
  | 'leg_extension'
  | 'glute'
  | 'calves'
  | 'core';

type Ex = Pick<Exercise, 'id' | 'movementPattern' | 'primaryMuscles' | 'category' | 'type' | 'equipment'>;
const has = (e: Ex, ...m: MuscleId[]) => e.primaryMuscles.some((x) => m.includes(x));

export interface SlotDef {
  group: TrainingGroup;
  /** Papel por defecto del ejercicio en este hueco. */
  role: ExerciseRole;
  matches: (e: Ex) => boolean;
  /** Preferencia extra dentro del hueco (más alto = mejor). */
  prefer?: (e: Ex) => number;
  /** Huecos alternativos si este no tiene ningún ejercicio posible (material, molestias…). */
  fallback?: SlotId[];
}

export const SLOTS: Record<SlotId, SlotDef> = {
  chest_press: {
    group: 'chest',
    role: 'main',
    matches: (e) => e.movementPattern === 'horizontal_push' && has(e, 'chest'),
    // El primer press del día, plano; el inclinado queda para la segunda variante.
    prefer: (e) => (e.id.includes('incline') ? 0 : 1),
  },
  chest_press_2: {
    group: 'chest',
    role: 'secondary',
    matches: (e) => (e.movementPattern === 'horizontal_push' || e.id === 'dips-chest') && has(e, 'chest'),
    // La segunda variante de pecho, mejor inclinada o con mancuernas que otra vez lo mismo.
    prefer: (e) => (e.id.includes('incline') ? 2 : 0) + (e.equipment.includes('dumbbell') || e.equipment.includes('machine') ? 1 : 0),
  },
  chest_fly: { group: 'chest', role: 'isolation', matches: (e) => e.movementPattern === 'isolation' && has(e, 'chest'), fallback: ['chest_press_2'] },
  shoulder_press: { group: 'shoulders', role: 'secondary', matches: (e) => e.movementPattern === 'vertical_push' && has(e, 'front_delts') },
  lateral_raise: { group: 'shoulders', role: 'isolation', matches: (e) => has(e, 'side_delts') },
  rear_delt: { group: 'shoulders', role: 'isolation', matches: (e) => has(e, 'rear_delts') && e.category !== 'mobility' },
  triceps: { group: 'triceps', role: 'isolation', matches: (e) => has(e, 'triceps') && e.category === 'triceps', prefer: (e) => (e.movementPattern === 'isolation' ? 1 : 0) },
  vertical_pull: { group: 'back', role: 'main', matches: (e) => e.movementPattern === 'vertical_pull', fallback: ['row'] },
  row: { group: 'back', role: 'secondary', matches: (e) => e.movementPattern === 'horizontal_pull' && has(e, 'lats', 'upper_back') },
  biceps: { group: 'biceps', role: 'isolation', matches: (e) => has(e, 'biceps') && e.category === 'biceps' && e.movementPattern === 'isolation' },
  squat: { group: 'quads', role: 'main', matches: (e) => e.movementPattern === 'squat', fallback: ['unilateral'] },
  hinge: {
    group: 'hamstrings',
    role: 'secondary',
    matches: (e) => e.movementPattern === 'hinge' && has(e, 'hamstrings', 'glutes') && e.category !== 'mobility',
    // Bisagra de verdad (rumano, peso muerto) antes que un puente de glúteo; el swing es un
    // ejercicio de potencia y acondicionamiento, no la bisagra de fuerza de una sesión.
    prefer: (e) => (has(e, 'hamstrings') ? 2 : 0) + (e.id === 'romanian-deadlift' ? 2 : e.id === 'deadlift' ? 1 : 0) - (e.id === 'kettlebell-swing' ? 3 : 0),
    fallback: ['leg_curl', 'glute'],
  },
  unilateral: { group: 'quads', role: 'secondary', matches: (e) => e.movementPattern === 'lunge', fallback: ['squat'] },
  leg_curl: { group: 'hamstrings', role: 'isolation', matches: (e) => e.movementPattern === 'isolation' && has(e, 'hamstrings'), fallback: ['hinge'] },
  leg_extension: { group: 'quads', role: 'isolation', matches: (e) => e.movementPattern === 'isolation' && has(e, 'quads') },
  glute: {
    group: 'glutes',
    role: 'secondary',
    matches: (e) => has(e, 'glutes', 'abductors') && !has(e, 'quads') && e.category !== 'mobility' && e.movementPattern !== 'squat',
    prefer: (e) => (e.id === 'hip-thrust' ? 2 : e.movementPattern === 'hinge' ? 1 : 0) - (e.id === 'kettlebell-swing' ? 3 : 0),
  },
  calves: { group: 'calves', role: 'isolation', matches: (e) => has(e, 'calves') && e.category === 'calves' },
  core: { group: 'core', role: 'isolation', matches: (e) => e.category === 'core' && e.movementPattern !== 'carry' },
};

/** Un hueco dentro de una sesión: obligatorio (se intenta siempre) u opcional (si sobra tiempo). */
export interface SessionSlot {
  slot: SlotId;
  role?: ExerciseRole;
  optional?: boolean;
}

export interface SessionBlueprint {
  name: string;
  groups: TrainingGroup[];
  slots: SessionSlot[];
}

const s = (slot: SlotId, role?: ExerciseRole): SessionSlot => ({ slot, role });
const o = (slot: SlotId, role?: ExerciseRole): SessionSlot => ({ slot, role, optional: true });

/**
 * Sesiones tipo. El orden de los huecos es el orden de importancia y de ejecución: básicos
 * pesados primero, accesorios después y aislamientos al final. Si el tiempo no da para todo,
 * se cae lo último.
 */
export const BLUEPRINTS = {
  push: { name: 'Empuje', groups: ['chest', 'shoulders', 'triceps'], slots: [s('chest_press'), s('shoulder_press'), s('chest_press_2'), s('lateral_raise'), s('triceps'), o('chest_fly'), o('triceps')] },
  pull: { name: 'Tirón', groups: ['back', 'biceps', 'shoulders'], slots: [s('vertical_pull'), s('row'), s('rear_delt'), s('biceps'), o('row'), o('biceps')] },
  legs: { name: 'Pierna', groups: ['quads', 'hamstrings', 'glutes', 'calves'], slots: [s('squat'), s('hinge'), s('unilateral'), s('leg_curl'), s('calves'), o('leg_extension'), o('glute')] },
  upperA: { name: 'Torso A', groups: ['chest', 'back', 'shoulders', 'biceps', 'triceps'], slots: [s('chest_press'), s('row', 'main'), s('vertical_pull', 'secondary'), s('shoulder_press'), s('lateral_raise'), s('biceps'), s('triceps'), o('rear_delt')] },
  upperB: { name: 'Torso B', groups: ['chest', 'back', 'shoulders', 'biceps', 'triceps'], slots: [s('vertical_pull'), s('chest_press_2', 'main'), s('row'), s('shoulder_press'), s('lateral_raise'), s('triceps'), s('biceps'), o('chest_fly')] },
  lowerA: { name: 'Pierna A', groups: ['quads', 'hamstrings', 'glutes', 'calves', 'core'], slots: [s('squat'), s('hinge'), s('leg_curl'), s('unilateral'), s('calves'), o('core'), o('leg_extension')] },
  lowerB: { name: 'Pierna B', groups: ['hamstrings', 'glutes', 'quads', 'calves', 'core'], slots: [s('hinge', 'main'), s('unilateral'), s('glute'), s('leg_curl'), s('leg_extension'), s('calves'), o('core')] },
  fullA: { name: 'Cuerpo completo A', groups: ['quads', 'chest', 'back', 'hamstrings', 'shoulders', 'biceps', 'triceps', 'core'], slots: [s('squat'), s('chest_press'), s('row'), s('leg_curl'), s('lateral_raise'), s('biceps'), o('triceps'), o('core')] },
  fullB: { name: 'Cuerpo completo B', groups: ['hamstrings', 'glutes', 'shoulders', 'back', 'quads', 'chest', 'calves', 'core'], slots: [s('hinge', 'main'), s('shoulder_press'), s('vertical_pull'), s('unilateral'), s('chest_press_2'), s('calves'), o('core'), o('triceps')] },
  fullC: { name: 'Cuerpo completo C', groups: ['quads', 'glutes', 'chest', 'back', 'shoulders', 'biceps', 'triceps', 'core'], slots: [s('squat', 'secondary'), s('chest_press_2', 'main'), s('row'), s('glute'), s('rear_delt'), s('triceps'), o('biceps'), o('core')] },
  chestDay: { name: 'Pecho y tríceps', groups: ['chest', 'triceps'], slots: [s('chest_press'), s('chest_press_2'), s('chest_fly'), s('triceps'), s('triceps'), o('chest_press_2')] },
  backDay: { name: 'Espalda y bíceps', groups: ['back', 'biceps'], slots: [s('vertical_pull'), s('row'), s('row'), s('biceps'), s('biceps'), o('rear_delt')] },
  legsDay: { name: 'Pierna', groups: ['quads', 'hamstrings', 'glutes', 'calves'], slots: [s('squat'), s('unilateral'), s('leg_extension'), s('leg_curl'), s('calves'), o('glute')] },
  armsDay: { name: 'Hombro y brazo', groups: ['shoulders', 'biceps', 'triceps'], slots: [s('shoulder_press', 'main'), s('lateral_raise'), s('rear_delt'), s('biceps'), s('triceps'), o('lateral_raise')] },
  posteriorDay: { name: 'Glúteo e isquios', groups: ['glutes', 'hamstrings', 'core'], slots: [s('hinge', 'main'), s('glute'), s('leg_curl'), s('unilateral'), s('core'), o('calves')] },
} satisfies Record<string, SessionBlueprint>;

/**
 * Sesión improvisada para unos grupos cualesquiera (sesión a mano, «Proponer ejercicios»): se
 * eligen los huecos de cada grupo en orden de importancia.
 */
const GROUP_SLOTS: Partial<Record<TrainingGroup, SlotId[]>> = {
  chest: ['chest_press', 'chest_press_2', 'chest_fly'],
  back: ['vertical_pull', 'row', 'row'],
  shoulders: ['shoulder_press', 'lateral_raise', 'rear_delt'],
  biceps: ['biceps', 'biceps'],
  triceps: ['triceps', 'triceps'],
  quads: ['squat', 'unilateral', 'leg_extension'],
  hamstrings: ['hinge', 'leg_curl'],
  glutes: ['glute', 'unilateral'],
  calves: ['calves'],
  core: ['core', 'core'],
};

/** Huecos de cada grupo en orden de importancia (también para completar volumen que falta). */
export function slotsForGroup(group: TrainingGroup): SlotId[] {
  return GROUP_SLOTS[group] ?? [];
}

export function blueprintForGroups(groups: readonly TrainingGroup[]): SessionBlueprint {
  const lists = groups.map((g) => GROUP_SLOTS[g] ?? []).filter((l) => l.length);
  // Ronda a ronda: primero el ejercicio más importante de cada grupo, luego el segundo…
  const slots: SessionSlot[] = [];
  for (let round = 0; round < 3; round++) for (const l of lists) if (l[round]) slots.push({ slot: l[round]!, optional: round > 0 && lists.length > 1 });
  // Los huecos de aislamiento van al final aunque se hayan añadido en la primera ronda.
  const weight = (x: SessionSlot) => (SLOTS[x.slot].role === 'main' ? 0 : SLOTS[x.slot].role === 'secondary' ? 1 : 2) + (x.optional ? 3 : 0);
  return { name: '', groups: [...groups], slots: slots.sort((a, b) => weight(a) - weight(b)) };
}
