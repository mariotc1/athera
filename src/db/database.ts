import Dexie, { type EntityTable } from 'dexie';
import type {
  AppStateEntry,
  BodyMeasurement,
  Exercise,
  ExerciseFavorite,
  ExercisePhoto,
  ExerciseSet,
  PersonalRecord,
  ScheduledSession,
  SessionTemplate,
  TrainingPlan,
  UnlockedAchievement,
  UserPreferences,
  WeeklyGoal,
  WeeklySchedule,
  Workout,
  WorkoutExercise,
} from '@/domain/types';

export const DB_NAME = 'athera';

/** Versión actual del esquema. Cada incremento necesita su bloque `version()` y un test de migración. */
export const DB_SCHEMA_VERSION = 2;

export class AtheraDatabase extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  exerciseFavorites!: EntityTable<ExerciseFavorite, 'exerciseId'>;
  exercisePhotos!: EntityTable<ExercisePhoto, 'exerciseId'>;
  plans!: EntityTable<TrainingPlan, 'id'>;
  sessionTemplates!: EntityTable<SessionTemplate, 'id'>;
  weeklySchedules!: EntityTable<WeeklySchedule, 'weekStart'>;
  scheduledSessions!: EntityTable<ScheduledSession, 'id'>;
  workouts!: EntityTable<Workout, 'id'>;
  workoutExercises!: EntityTable<WorkoutExercise, 'id'>;
  exerciseSets!: EntityTable<ExerciseSet, 'id'>;
  personalRecords!: EntityTable<PersonalRecord, 'id'>;
  bodyMeasurements!: EntityTable<BodyMeasurement, 'id'>;
  goals!: EntityTable<WeeklyGoal, 'id'>;
  achievements!: EntityTable<UnlockedAchievement, 'id'>;
  preferences!: EntityTable<UserPreferences, 'id'>;
  appState!: EntityTable<AppStateEntry, 'key'>;

  constructor(name = DB_NAME) {
    super(name);

    this.version(1).stores({
      exercises: 'id, source, category, *primaryMuscles, *equipment, archived, nameEs',
      exerciseFavorites: 'exerciseId',
      plans: 'id, isActive, isDemo',
      sessionTemplates: 'id, planId, [planId+weekday]',
      weeklySchedules: 'weekStart',
      scheduledSessions: 'id, date, weekStart, status, templateId, planId, workoutId',
      workouts: 'id, date, status, startedAt, scheduledSessionId',
      workoutExercises: 'id, workoutId, exerciseId',
      exerciseSets: 'id, workoutId, workoutExerciseId, exerciseId, [exerciseId+completedAt]',
      personalRecords: 'id, exerciseId, type, workoutId, achievedAt',
      bodyMeasurements: 'id, date, kind',
      goals: 'id, active',
      achievements: 'id',
      preferences: 'id',
      appState: 'key',
    });
    // v2: fotos propias de los ejercicios personalizados (tabla nueva; nada que transformar).
    this.version(2).stores({ exercisePhotos: 'exerciseId' });
  }
}

export const db = new AtheraDatabase();

/** Tablas incluidas en las copias de seguridad, en orden de restauración. */
export const BACKUP_TABLES = [
  'exercises',
  'exerciseFavorites',
  'exercisePhotos',
  'plans',
  'sessionTemplates',
  'weeklySchedules',
  'scheduledSessions',
  'workouts',
  'workoutExercises',
  'exerciseSets',
  'personalRecords',
  'bodyMeasurements',
  'goals',
  'achievements',
  'preferences',
] as const;
export type BackupTable = (typeof BACKUP_TABLES)[number];
