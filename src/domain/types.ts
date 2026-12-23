/**
 * Modelos de dominio de ATHÉRA.
 *
 * Convenciones:
 * - `DateKey`: fecha de calendario local en formato `yyyy-MM-dd`.
 * - `IsoInstant`: instante absoluto en ISO 8601 (UTC).
 * - Pesos siempre en kilogramos; la preferencia de unidades solo afecta a la presentación.
 * - `Weekday`: 0 = lunes … 6 = domingo.
 */

export type DateKey = string;
export type IsoInstant = string;
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const MUSCLE_IDS = [
  'chest',
  'front_delts',
  'side_delts',
  'rear_delts',
  'biceps',
  'triceps',
  'forearms',
  'upper_back',
  'lats',
  'traps',
  'lower_back',
  'abs',
  'obliques',
  'quads',
  'hamstrings',
  'glutes',
  'adductors',
  'abductors',
  'calves',
] as const;
export type MuscleId = (typeof MUSCLE_IDS)[number];

/** Grupos de entrenamiento con los que el usuario organiza sus sesiones. */
export const TRAINING_GROUPS = [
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
  'cardio',
  'mobility',
  'full_body',
] as const;
export type TrainingGroup = (typeof TRAINING_GROUPS)[number];

export const EXERCISE_CATEGORIES = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'legs',
  'glutes',
  'calves',
  'core',
  'cardio',
  'mobility',
] as const;
export type ExerciseCategory = (typeof EXERCISE_CATEGORIES)[number];

export const EQUIPMENT = [
  'machine',
  'dumbbell',
  'barbell',
  'cable',
  'bodyweight',
  'band',
  'kettlebell',
  'cardio_machine',
  'other',
] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export const MOVEMENT_PATTERNS = [
  'horizontal_push',
  'vertical_push',
  'horizontal_pull',
  'vertical_pull',
  'squat',
  'hinge',
  'lunge',
  'isolation',
  'carry',
  'core_stability',
  'core_flexion',
  'rotation',
  'locomotion',
  'mobility',
] as const;
export type MovementPattern = (typeof MOVEMENT_PATTERNS)[number];

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

/** Cómo se registra un ejercicio. */
export type ExerciseType = 'weight_reps' | 'bodyweight_reps' | 'duration' | 'cardio';

export type CardioActivity = 'running' | 'walking' | 'cycling' | 'swimming' | 'jump_rope' | 'rowing' | 'elliptical' | 'other';

export interface Exercise {
  id: string;
  source: 'library' | 'custom';
  nameEs: string;
  nameEn: string;
  aliases: string[];
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  category: ExerciseCategory;
  equipment: Equipment[];
  movementPattern: MovementPattern;
  difficulty: Difficulty;
  type: ExerciseType;
  cardioActivity?: CardioActivity;
  instructions: string[];
  tips: string[];
  commonMistakes: string[];
  /**
   * Ilustración de técnica (`ek:NNNN`, ver `illustrationFrames`). Si falta o no carga, se usa la
   * miniatura anatómica. Las fotos propias de un ejercicio viven aparte (`ExercisePhoto`).
   */
  imageRef?: string;
  defaultRestSec: number;
  /** Los ejercicios personalizados con historial se archivan en lugar de borrarse. */
  archived: boolean;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

/** Copia inmutable de los datos de un ejercicio en el momento de usarse en un entreno. */
export interface ExerciseSnapshot {
  nameEs: string;
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  category: ExerciseCategory;
  equipment: Equipment[];
  type: ExerciseType;
  cardioActivity?: CardioActivity;
}

/** Foto propia de un ejercicio personalizado: reducida y guardada solo en este dispositivo. */
export interface ExercisePhoto {
  exerciseId: string;
  /** Imagen JPEG como data URL (unos 900 px de lado como mucho). */
  dataUrl: string;
  updatedAt: IsoInstant;
}

export interface ExerciseFavorite {
  exerciseId: string;
  createdAt: IsoInstant;
}

// ---------------------------------------------------------------------------
// Planificación
// ---------------------------------------------------------------------------

export type SplitType = 'push_pull_legs' | 'upper_lower' | 'full_body' | 'bro_split' | 'custom';
export type SessionKind = 'strength' | 'cardio' | 'core' | 'mobility' | 'mixed' | 'custom';

export interface PlannedExercise {
  /** Identificador estable dentro de la sesión (permite reordenar y editar). */
  key: string;
  exerciseId: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  restSec: number;
  notes?: string;
  /** Para cardio o ejercicios por tiempo. */
  durationMin?: number;
}

export interface TrainingPlan {
  id: string;
  name: string;
  splitType: SplitType;
  origin: 'manual' | 'assistant' | 'demo';
  isActive: boolean;
  isDemo: boolean;
  /** Explicación generada por el asistente (si aplica). */
  explanation?: string[];
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

export interface SessionTemplate {
  id: string;
  planId: string;
  weekday: Weekday;
  /** Orden si hay varias sesiones el mismo día. */
  order: number;
  name: string;
  kind: SessionKind;
  groups: TrainingGroup[];
  customActivity?: string;
  exercises: PlannedExercise[];
  estimatedMin: number;
  notes?: string;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

export interface WeeklySchedule {
  /** Lunes de la semana. */
  weekStart: DateKey;
  planId: string | null;
  materializedAt: IsoInstant;
}

export const SESSION_STATUSES = [
  'planned',
  'in_progress',
  'completed',
  'moved',
  'cancelled',
  'skipped',
  'abandoned',
] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export interface ScheduledSession {
  id: string;
  date: DateKey;
  weekStart: DateKey;
  planId: string | null;
  templateId: string | null;
  name: string;
  kind: SessionKind;
  groups: TrainingGroup[];
  customActivity?: string;
  exercises: PlannedExercise[];
  estimatedMin: number;
  notes?: string;
  status: SessionStatus;
  /** Editada manualmente: los cambios del plan ya no la sobrescriben. */
  customized: boolean;
  isDemo: boolean;
  movedFrom?: DateKey;
  movedTo?: DateKey;
  /** Sesión creada a partir de otra al moverla. */
  originSessionId?: string;
  workoutId?: string;
  statusReason?: string;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

// ---------------------------------------------------------------------------
// Entrenamientos
// ---------------------------------------------------------------------------

export type WorkoutStatus = 'in_progress' | 'completed' | 'abandoned';

export interface WorkoutFeedback {
  energy?: 1 | 2 | 3 | 4 | 5;
  /** Dificultad percibida 1-10. */
  difficulty?: number;
  feeling?: 'great' | 'good' | 'ok' | 'tired' | 'bad';
  notes?: string;
}

export interface Workout {
  id: string;
  name: string;
  date: DateKey;
  status: WorkoutStatus;
  scheduledSessionId?: string;
  planId?: string;
  kind: SessionKind;
  startedAt: IsoInstant;
  endedAt?: IsoInstant;
  durationSec?: number;
  feedback?: WorkoutFeedback;
  notes?: string;
  /** Número de ejercicios planificados (para distinguir entrenos completos de parciales). */
  plannedExercises?: number;
  /** Ejercicio que el usuario tenía abierto (para reanudar). */
  currentWorkoutExerciseId?: string;
  /** Registrado después de entrenar (fecha pasada): la duración la indica el usuario. */
  loggedAfter?: boolean;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

export interface CardioMetrics {
  durationSec?: number;
  distanceKm?: number;
  inclinePct?: number;
  avgHeartRate?: number;
  calories?: number;
}

export interface WorkoutExercise {
  id: string;
  workoutId: string;
  exerciseId: string;
  order: number;
  snapshot: ExerciseSnapshot;
  restSec: number;
  notes?: string;
  plannedSets?: number;
  plannedRepsMin?: number;
  plannedRepsMax?: number;
  cardio?: CardioMetrics;
  createdAt: IsoInstant;
}

export const SET_TYPES = ['warmup', 'working', 'drop', 'failure'] as const;
export type SetType = (typeof SET_TYPES)[number];

export interface ExerciseSet {
  id: string;
  workoutId: string;
  workoutExerciseId: string;
  exerciseId: string;
  order: number;
  type: SetType;
  weightKg: number | null;
  reps: number | null;
  /** Repeticiones en reserva (0-5+). */
  rir: number | null;
  /** Esfuerzo percibido opcional 1-10. */
  rpe: number | null;
  durationSec: number | null;
  completed: boolean;
  completedAt: IsoInstant | null;
  notes?: string;
}

export type PersonalRecordType = 'max_weight' | 'max_reps_at_weight' | 'e1rm' | 'session_volume';

export interface PersonalRecord {
  id: string;
  exerciseId: string;
  exerciseName: string;
  type: PersonalRecordType;
  value: number;
  weightKg?: number;
  reps?: number;
  previousValue?: number;
  workoutId: string;
  setId?: string;
  achievedAt: IsoInstant;
}

// ---------------------------------------------------------------------------
// Perfil, objetivos, logros y medidas
// ---------------------------------------------------------------------------

export type MeasurementKind = 'weight' | 'body_fat' | 'chest' | 'waist' | 'hips' | 'arm' | 'thigh' | 'custom';

export interface BodyMeasurement {
  id: string;
  date: DateKey;
  kind: MeasurementKind;
  /** kg para peso, % para grasa, cm para perímetros. */
  value: number;
  customLabel?: string;
  notes?: string;
  createdAt: IsoInstant;
}

export type GoalType = 'strength_sessions' | 'cardio_sessions' | 'group_sessions' | 'active_days';

export interface WeeklyGoal {
  id: string;
  type: GoalType;
  target: number;
  group?: TrainingGroup;
  active: boolean;
  createdAt: IsoInstant;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: IsoInstant;
  evidence: string;
}

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type TrainingObjective = 'strength' | 'hypertrophy' | 'fat_loss' | 'endurance' | 'health' | 'performance';
export type ThemePreference = 'system' | 'light' | 'dark';
export type WeightUnit = 'kg' | 'lb';
/** Figura del mapa muscular. */
export type BodyFigure = 'male' | 'female';

/** Avatar del perfil: tu inicial, un icono, Atlas o una foto, sobre un color. */
export type AvatarIcon = 'dumbbell' | 'flame' | 'zap' | 'mountain' | 'bike' | 'footprints' | 'heart' | 'trophy' | 'waves' | 'target';
/** Color del avatar: las mismas paletas que la app. Los guardados antes con los nombres antiguos
 * («lime», «blue»…) se traducen a su paleta más parecida al pintarlos (ver avatarStyle.ts). */
export type AvatarColor = AccentPalette;
export interface Avatar {
  type: 'initial' | 'icon' | 'atlas' | 'photo';
  icon?: AvatarIcon;
  color: AvatarColor;
  /** Foto recortada y reducida (JPEG en data URL, unos 20 KB). */
  photo?: string;
}

/** Variante del icono de la app en la pantalla de inicio. */
export type AppIcon = 'dark' | 'light';

/** Paleta de color de la app (ver src/ui/palettes.ts). «lima» es la original. */
export type AccentPalette = 'lima' | 'rosa' | 'lavanda' | 'oceano' | 'coral' | 'amarillo' | 'menta' | 'acero';

export type HomeWidget = 'today' | 'week' | 'upcoming' | 'streak' | 'summary' | 'coach';

export interface UserPreferences {
  id: 'user';
  displayName: string;
  experience: ExperienceLevel;
  objectives: TrainingObjective[];
  weightUnit: WeightUnit;
  heightCm: number | null;
  theme: ThemePreference;
  avatar?: Avatar;
  /** Figura del mapa muscular (por defecto, masculina). */
  bodyFigure?: BodyFigure;
  /** Icono de la app al instalarla (por defecto, el oscuro). */
  appIcon?: AppIcon;
  /** Paleta de color (por defecto, lima). */
  palette?: AccentPalette;
  language: 'es';
  defaultRestSec: number;
  restTimerSound: boolean;
  restTimerVibration: boolean;
  notificationsEnabled: boolean;
  /** Objetivo de días activos por semana (base de la racha). */
  weeklyActiveTarget: number;
  /** Minutos a la semana que el usuario fija a mano (null: los dice el plan o el perfil). */
  weeklyMinutesTarget?: number | null;
  /** Metodología de series efectivas. */
  effectiveRirThreshold: number;
  countUnknownEffortAsEffective: boolean;
  /** Contribución de un músculo secundario (0-1). */
  secondaryMuscleWeight: number;
  /** Multiplicador global de las ventanas de recuperación estimadas. */
  recoveryMultiplier: number;
  homeWidgets: HomeWidget[];
  onboardingCompleted: boolean;
  planningProfile?: PlanningProfile;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

// ---------------------------------------------------------------------------
// Asistente de planificación
// ---------------------------------------------------------------------------

export interface PlanningProfile {
  daysPerWeek: number;
  availableDays: Weekday[];
  minutesPerDay: Partial<Record<Weekday, number>>;
  objectives: TrainingObjective[];
  priorityGroups: TrainingGroup[];
  includedGroups: TrainingGroup[];
  includeCardio: boolean;
  cardioSessions: number;
  dedicatedCore: boolean;
  equipment: Equipment[];
  preferredExerciseIds: string[];
  dislikedExerciseIds: string[];
  experience: ExperienceLevel;
  avoidPatterns: MovementPattern[];
  constraintsNote?: string;
}

export interface AppStateEntry<T = unknown> {
  key: string;
  value: T;
}

export interface RestTimerState {
  workoutId: string;
  workoutExerciseId: string | null;
  durationSec: number;
  /** Instante de fin si está corriendo. */
  endsAt: number | null;
  /** Milisegundos restantes si está en pausa. */
  pausedRemainingMs: number | null;
}
