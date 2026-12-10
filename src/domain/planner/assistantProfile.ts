import { EQUIPMENT, type Equipment, type MovementPattern, type PlanningProfile, type TrainingObjective, type Weekday } from '../types';

/**
 * Traducción de respuestas sencillas del asistente («entreno en casa», «me molestan las
 * rodillas») a los datos que usa el motor de planificación. La interfaz pregunta en lenguaje
 * cotidiano; aquí vive la equivalencia técnica, explícita y testeada.
 */

export type TrainingPlace = 'gym' | 'home' | 'bodyweight';

export const PLACE_EQUIPMENT: Record<TrainingPlace, Equipment[]> = {
  gym: [...EQUIPMENT],
  home: ['dumbbell', 'band', 'kettlebell', 'bodyweight'],
  bodyweight: ['bodyweight'],
};

/** Lugar que corresponde a un equipamiento guardado (null si es una selección a medida). */
export function placeOf(equipment: readonly Equipment[]): TrainingPlace | null {
  const same = (a: readonly Equipment[]) => a.length === equipment.length && a.every((e) => equipment.includes(e));
  if (equipment.length === 0) return 'gym';
  return (Object.keys(PLACE_EQUIPMENT) as TrainingPlace[]).find((p) => same(PLACE_EQUIPMENT[p])) ?? null;
}

export type Discomfort = 'knees' | 'lower_back' | 'shoulders';

/**
 * Movimientos que se evitan ante cada molestia. Es conservador y orientativo: no sustituye
 * el criterio de un profesional sanitario.
 */
export const DISCOMFORT_PATTERNS: Record<Discomfort, MovementPattern[]> = {
  knees: ['squat', 'lunge'],
  lower_back: ['hinge', 'carry'],
  shoulders: ['vertical_push'],
};

export function discomfortsOf(patterns: readonly MovementPattern[]): Discomfort[] {
  return (Object.keys(DISCOMFORT_PATTERNS) as Discomfort[]).filter((d) => DISCOMFORT_PATTERNS[d].every((p) => patterns.includes(p)));
}

export function patternsFor(discomforts: readonly Discomfort[]): MovementPattern[] {
  return [...new Set(discomforts.flatMap((d) => DISCOMFORT_PATTERNS[d]))];
}

/** Sesiones de cardio recomendadas para cada objetivo (punto de partida editable). */
export const RECOMMENDED_CARDIO: Record<TrainingObjective, number> = {
  fat_loss: 2,
  endurance: 3,
  health: 1,
  performance: 1,
  hypertrophy: 0,
  strength: 0,
};

/** Cambia el objetivo principal y ajusta el cardio a la recomendación de ese objetivo. */
export function withGoal(profile: PlanningProfile, goal: TrainingObjective): PlanningProfile {
  const cardio = RECOMMENDED_CARDIO[goal];
  return { ...profile, objectives: [goal], includeCardio: cardio > 0, cardioSessions: Math.max(1, cardio) };
}

/** Máximo de días de entreno: al menos uno de descanso a la semana. */
export const MAX_TRAINING_DAYS = 6;

/**
 * Los días marcados son los días que entrenará. Si marca los siete, el motor elige seis y
 * deja uno de descanso. Los días nuevos heredan el tiempo habitual.
 */
export function withDays(profile: PlanningProfile, days: readonly Weekday[]): PlanningProfile {
  const sorted = [...new Set(days)].sort((a, b) => a - b) as Weekday[];
  const usual = Object.values(profile.minutesPerDay)[0] ?? 60;
  const minutesPerDay = Object.fromEntries(sorted.map((d) => [d, profile.minutesPerDay[d] ?? usual]));
  return { ...profile, availableDays: sorted, daysPerWeek: Math.min(sorted.length, MAX_TRAINING_DAYS), minutesPerDay };
}

export function withMinutes(profile: PlanningProfile, minutes: number, day?: Weekday): PlanningProfile {
  if (day !== undefined) return { ...profile, minutesPerDay: { ...profile.minutesPerDay, [day]: minutes } };
  return { ...profile, minutesPerDay: Object.fromEntries(profile.availableDays.map((d) => [d, minutes])) };
}
