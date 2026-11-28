import type { EffortSettings } from '../analytics';
import type { DateKey, Exercise, ExerciseSet, PersonalRecord, ScheduledSession, Workout, WorkoutExercise } from '../types';

export type InsightCategory = 'frequency' | 'recovery' | 'progression' | 'balance' | 'consistency';
export type InsightSeverity = 'positive' | 'info' | 'warning';

export interface Insight {
  /** Identificador estable de la observación (regla + sujeto). */
  id: string;
  category: InsightCategory;
  severity: InsightSeverity;
  title: string;
  message: string;
  /** Datos concretos que justifican la observación. Nunca vacío. */
  evidence: string[];
  action?: { label: string; to: string };
  /** Mayor = más relevante. */
  priority: number;
}

export interface CoachContext {
  today: DateKey;
  now: Date;
  workouts: readonly Workout[];
  exercises: readonly WorkoutExercise[];
  sets: readonly ExerciseSet[];
  sessions: readonly ScheduledSession[];
  records: readonly PersonalRecord[];
  /** Biblioteca completa (incluye archivados) para interpretar sesiones planificadas. */
  exerciseMap: ReadonlyMap<string, Exercise>;
  effort: EffortSettings;
  recoveryMultiplier: number;
  weeklyTarget: number;
  formatKg: (kg: number) => string;
}

export type CoachRule = (ctx: CoachContext) => Insight[];

/**
 * Proveedor de coaching. La versión actual es un motor de reglas local; la interfaz permite
 * añadir en el futuro un proveedor basado en IA que reciba el mismo contexto estructurado
 * y devuelva observaciones con evidencia, sin cambiar la interfaz de usuario.
 */
export interface CoachProvider {
  readonly id: string;
  analyze(ctx: CoachContext): Insight[];
}
