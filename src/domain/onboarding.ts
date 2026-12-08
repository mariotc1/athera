import { MUSCULAR_GROUPS } from './muscles';
import { EQUIPMENT, type ExperienceLevel, type PlanningProfile, type TrainingObjective, type Weekday } from './types';

/**
 * Reparte `count` días de entrenamiento en la semana (0 = lunes) dejando huecos
 * de descanso lo más regulares posible. Es solo un punto de partida: el
 * asistente permite cambiar los días concretos.
 */
const SPREADS: Record<number, Weekday[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};

export function spreadTrainingDays(count: number): Weekday[] {
  const n = Math.min(7, Math.max(1, Math.round(count)));
  return [...SPREADS[n]!];
}

export interface PlanningSeed {
  experience: ExperienceLevel;
  objectives: TrainingObjective[];
  daysPerWeek?: number;
  minutesPerSession?: number;
}

/** Perfil de planificación inicial a partir de las respuestas básicas del usuario. */
export function defaultPlanningProfile({ experience, objectives, daysPerWeek = 3, minutesPerSession = 60 }: PlanningSeed): PlanningProfile {
  const availableDays = spreadTrainingDays(daysPerWeek);
  return {
    daysPerWeek: availableDays.length,
    availableDays,
    minutesPerDay: Object.fromEntries(availableDays.map((d) => [d, minutesPerSession])),
    objectives: objectives.length ? objectives : ['hypertrophy'],
    priorityGroups: [],
    includedGroups: MUSCULAR_GROUPS.filter((g) => g !== 'forearms'),
    includeCardio: objectives.includes('fat_loss') || objectives.includes('endurance'),
    cardioSessions: 1,
    dedicatedCore: false,
    equipment: [...EQUIPMENT],
    preferredExerciseIds: [],
    dislikedExerciseIds: [],
    experience,
    avoidPatterns: [],
  };
}
