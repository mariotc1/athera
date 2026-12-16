import { z } from 'zod';
import { EQUIPMENT, EXERCISE_CATEGORIES, MOVEMENT_PATTERNS, MUSCLE_IDS, SESSION_STATUSES, SET_TYPES, TRAINING_GROUPS } from './types';

/**
 * Formato de copia de seguridad. Cada tabla se valida en tiempo de ejecución antes de tocar la
 * base de datos: un archivo corrupto o manipulado nunca llega a escribirse.
 */
export const BACKUP_FORMAT = 'athera-backup';
export const BACKUP_FORMAT_VERSION = 1;

const id = z.string().min(1).max(200);
const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha con formato inválido');
const iso = z.string().min(10).max(40);
const muscle = z.enum(MUSCLE_IDS);
const group = z.enum(TRAINING_GROUPS);
const num = z.number().finite();

const plannedExercise = z.object({
  key: id,
  exerciseId: id,
  sets: z.number().int().min(0).max(50),
  repsMin: z.number().int().min(0).max(500),
  repsMax: z.number().int().min(0).max(500),
  restSec: z.number().min(0).max(3600),
  notes: z.string().max(500).optional(),
  durationMin: num.min(0).max(1440).optional(),
});

const sessionKind = z.enum(['strength', 'cardio', 'core', 'mobility', 'mixed', 'custom']);

const snapshot = z.object({
  nameEs: z.string().max(120),
  primaryMuscles: z.array(muscle),
  secondaryMuscles: z.array(muscle),
  category: z.enum(EXERCISE_CATEGORIES),
  equipment: z.array(z.enum(EQUIPMENT)),
  type: z.enum(['weight_reps', 'bodyweight_reps', 'duration', 'cardio']),
  cardioActivity: z.string().max(30).optional(),
});

export const backupTableSchemas = {
  exercises: z.object({
    id,
    source: z.enum(['library', 'custom']),
    nameEs: z.string().min(1).max(120),
    nameEn: z.string().max(120),
    aliases: z.array(z.string().max(120)),
    primaryMuscles: z.array(muscle),
    secondaryMuscles: z.array(muscle),
    category: z.enum(EXERCISE_CATEGORIES),
    equipment: z.array(z.enum(EQUIPMENT)),
    movementPattern: z.enum(MOVEMENT_PATTERNS),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    type: z.enum(['weight_reps', 'bodyweight_reps', 'duration', 'cardio']),
    cardioActivity: z.string().max(30).optional(),
    instructions: z.array(z.string().max(500)),
    tips: z.array(z.string().max(500)),
    commonMistakes: z.array(z.string().max(500)),
    imageRef: z.string().max(500).optional(),
    defaultRestSec: num.min(0).max(3600),
    archived: z.boolean(),
    createdAt: iso,
    updatedAt: iso,
  }),
  exerciseFavorites: z.object({ exerciseId: id, createdAt: iso }),
  // Solo imágenes JPEG o WebP en base64 y de tamaño razonable (unos 3 MB como mucho).
  exercisePhotos: z.object({ exerciseId: id, dataUrl: z.string().regex(/^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/).max(4_000_000), updatedAt: iso }),
  plans: z.object({
    id,
    name: z.string().max(120),
    splitType: z.enum(['push_pull_legs', 'upper_lower', 'full_body', 'bro_split', 'custom']),
    origin: z.enum(['manual', 'assistant', 'demo']),
    isActive: z.boolean(),
    isDemo: z.boolean(),
    explanation: z.array(z.string().max(1000)).optional(),
    createdAt: iso,
    updatedAt: iso,
  }),
  sessionTemplates: z.object({
    id,
    planId: id,
    weekday: z.number().int().min(0).max(6),
    order: z.number().int().min(0),
    name: z.string().max(120),
    kind: sessionKind,
    groups: z.array(group),
    customActivity: z.string().max(120).optional(),
    exercises: z.array(plannedExercise),
    estimatedMin: num.min(0).max(1440),
    notes: z.string().max(2000).optional(),
    createdAt: iso,
    updatedAt: iso,
  }),
  weeklySchedules: z.object({ weekStart: dateKey, planId: id.nullable(), materializedAt: iso }),
  scheduledSessions: z.object({
    id,
    date: dateKey,
    weekStart: dateKey,
    planId: id.nullable(),
    templateId: id.nullable(),
    name: z.string().max(120),
    kind: sessionKind,
    groups: z.array(group),
    customActivity: z.string().max(120).optional(),
    exercises: z.array(plannedExercise),
    estimatedMin: num.min(0).max(1440),
    notes: z.string().max(2000).optional(),
    status: z.enum(SESSION_STATUSES),
    customized: z.boolean(),
    isDemo: z.boolean(),
    movedFrom: dateKey.optional(),
    movedTo: dateKey.optional(),
    originSessionId: id.optional(),
    workoutId: id.optional(),
    statusReason: z.string().max(200).optional(),
    createdAt: iso,
    updatedAt: iso,
  }),
  workouts: z.object({
    id,
    name: z.string().max(120),
    date: dateKey,
    status: z.enum(['in_progress', 'completed', 'abandoned']),
    scheduledSessionId: id.optional(),
    planId: id.optional(),
    kind: sessionKind,
    startedAt: iso,
    endedAt: iso.optional(),
    durationSec: num.min(0).optional(),
    feedback: z
      .object({
        energy: z.number().int().min(1).max(5).optional(),
        difficulty: z.number().int().min(1).max(10).optional(),
        feeling: z.enum(['great', 'good', 'ok', 'tired', 'bad']).optional(),
        notes: z.string().max(2000).optional(),
      })
      .optional(),
    notes: z.string().max(2000).optional(),
    plannedExercises: z.number().int().min(0).optional(),
    currentWorkoutExerciseId: id.optional(),
    loggedAfter: z.boolean().optional(),
    createdAt: iso,
    updatedAt: iso,
  }),
  workoutExercises: z.object({
    id,
    workoutId: id,
    exerciseId: id,
    order: z.number().int(),
    snapshot,
    restSec: num.min(0).max(3600),
    notes: z.string().max(2000).optional(),
    plannedSets: z.number().int().optional(),
    plannedRepsMin: z.number().int().optional(),
    plannedRepsMax: z.number().int().optional(),
    cardio: z
      .object({
        durationSec: num.min(0).optional(),
        distanceKm: num.min(0).optional(),
        inclinePct: num.optional(),
        avgHeartRate: num.min(0).optional(),
        calories: num.min(0).optional(),
      })
      .optional(),
    createdAt: z.string().max(40),
  }),
  exerciseSets: z.object({
    id,
    workoutId: id,
    workoutExerciseId: id,
    exerciseId: id,
    order: z.number().int(),
    type: z.enum(SET_TYPES),
    weightKg: num.min(0).max(2000).nullable(),
    reps: z.number().int().min(0).max(1000).nullable(),
    rir: num.min(0).max(10).nullable(),
    rpe: num.min(0).max(10).nullable(),
    durationSec: num.min(0).nullable(),
    completed: z.boolean(),
    completedAt: iso.nullable(),
    notes: z.string().max(500).optional(),
  }),
  personalRecords: z.object({
    id,
    exerciseId: id,
    exerciseName: z.string().max(120),
    type: z.enum(['max_weight', 'max_reps_at_weight', 'e1rm', 'session_volume']),
    value: num,
    weightKg: num.optional(),
    reps: num.optional(),
    previousValue: num.optional(),
    workoutId: id,
    setId: id.optional(),
    achievedAt: iso,
  }),
  bodyMeasurements: z.object({
    id,
    date: dateKey,
    kind: z.enum(['weight', 'body_fat', 'chest', 'waist', 'hips', 'arm', 'thigh', 'custom']),
    value: num.min(0).max(1000),
    customLabel: z.string().max(60).optional(),
    notes: z.string().max(500).optional(),
    createdAt: iso,
  }),
  goals: z.object({
    id,
    type: z.enum(['strength_sessions', 'cardio_sessions', 'group_sessions', 'active_days']),
    target: z.number().int().min(1).max(14),
    group: group.optional(),
    active: z.boolean(),
    createdAt: iso,
  }),
  achievements: z.object({ id, unlockedAt: iso, evidence: z.string().max(500) }),
  preferences: z.object({ id: z.literal('user') }).passthrough(),
} as const;

export type BackupTableName = keyof typeof backupTableSchemas;
export const BACKUP_TABLE_NAMES = Object.keys(backupTableSchemas) as BackupTableName[];

export const backupFileSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  formatVersion: z.number().int().min(1),
  schemaVersion: z.number().int().min(1),
  exportedAt: iso,
  app: z.object({ name: z.string(), version: z.string() }).optional(),
  tables: z.record(z.string(), z.array(z.unknown())),
});

export interface ParsedBackup {
  exportedAt: string;
  schemaVersion: number;
  tables: { [K in BackupTableName]: z.infer<(typeof backupTableSchemas)[K]>[] };
  counts: Record<BackupTableName, number>;
}

export class BackupValidationError extends Error {}

/** Valida un archivo de copia. Lanza `BackupValidationError` con un mensaje comprensible. */
export function parseBackup(raw: unknown, currentSchemaVersion: number): ParsedBackup {
  const file = backupFileSchema.safeParse(raw);
  if (!file.success) throw new BackupValidationError('El archivo no es una copia de seguridad de ATHÉRA válida.');
  if (file.data.formatVersion > BACKUP_FORMAT_VERSION || file.data.schemaVersion > currentSchemaVersion) {
    throw new BackupValidationError('La copia procede de una versión más reciente de ATHÉRA. Actualiza la aplicación antes de importarla.');
  }
  const tables = {} as ParsedBackup['tables'];
  const counts = {} as ParsedBackup['counts'];
  for (const name of BACKUP_TABLE_NAMES) {
    const rows = file.data.tables[name] ?? [];
    const parsed = z.array(backupTableSchemas[name]).safeParse(rows);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const where = issue ? `fila ${String(issue.path[0] ?? '?')}${issue.path.length > 1 ? `, campo «${issue.path.slice(1).join('.')}»` : ''}` : '';
      throw new BackupValidationError(`Datos inválidos en «${name}» (${where}). No se ha importado nada.`);
    }
    (tables as Record<string, unknown[]>)[name] = parsed.data;
    counts[name] = parsed.data.length;
  }
  // Integridad referencial mínima: las series deben pertenecer a ejercicios de entreno incluidos.
  const weIds = new Set(tables.workoutExercises.map((w) => w.id));
  const orphan = tables.exerciseSets.find((s) => !weIds.has(s.workoutExerciseId));
  if (orphan) throw new BackupValidationError('La copia contiene series sin su ejercicio correspondiente. No se ha importado nada.');
  return { exportedAt: file.data.exportedAt, schemaVersion: file.data.schemaVersion, tables, counts };
}
