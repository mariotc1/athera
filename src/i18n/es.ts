import type {
  CardioActivity,
  Difficulty,
  Equipment,
  ExerciseCategory,
  ExerciseType,
  ExperienceLevel,
  GoalType,
  PersonalRecordType,
  MeasurementKind,
  MovementPattern,
  MuscleId,
  SessionKind,
  SessionStatus,
  SetType,
  SplitType,
  TrainingGroup,
  TrainingObjective,
  WorkoutStatus,
} from '@/domain/types';

/**
 * Etiquetas de dominio en español. Toda la terminología visible para el usuario
 * que depende de valores del modelo se centraliza aquí para facilitar la
 * internacionalización futura (añadir `en.ts` con la misma forma).
 */
export const es = {
  muscles: {
    chest: 'Pectoral',
    front_delts: 'Deltoides anterior',
    side_delts: 'Deltoides lateral',
    rear_delts: 'Deltoides posterior',
    biceps: 'Bíceps',
    triceps: 'Tríceps',
    forearms: 'Antebrazos',
    upper_back: 'Espalda alta',
    lats: 'Dorsales',
    traps: 'Trapecio',
    lower_back: 'Zona lumbar',
    abs: 'Abdominales',
    obliques: 'Oblicuos',
    quads: 'Cuádriceps',
    hamstrings: 'Isquiotibiales',
    glutes: 'Glúteos',
    adductors: 'Aductores',
    abductors: 'Abductores',
    calves: 'Gemelos',
  } satisfies Record<MuscleId, string>,

  groups: {
    chest: 'Pecho',
    back: 'Espalda',
    shoulders: 'Hombros',
    biceps: 'Bíceps',
    triceps: 'Tríceps',
    quads: 'Cuádriceps',
    hamstrings: 'Isquios',
    glutes: 'Glúteos',
    calves: 'Gemelos',
    forearms: 'Antebrazos',
    core: 'Core',
    cardio: 'Cardio',
    mobility: 'Movilidad',
    full_body: 'Cuerpo completo',
  } satisfies Record<TrainingGroup, string>,

  categories: {
    chest: 'Pecho',
    back: 'Espalda',
    shoulders: 'Hombros',
    biceps: 'Bíceps',
    triceps: 'Tríceps',
    legs: 'Piernas',
    glutes: 'Glúteos',
    calves: 'Gemelos',
    core: 'Core',
    cardio: 'Cardio',
    mobility: 'Movilidad',
  } satisfies Record<ExerciseCategory, string>,

  equipment: {
    machine: 'Máquina',
    dumbbell: 'Mancuernas',
    barbell: 'Barra',
    cable: 'Polea',
    bodyweight: 'Peso corporal',
    band: 'Banda elástica',
    kettlebell: 'Kettlebell',
    cardio_machine: 'Máquina de cardio',
    other: 'Otro',
  } satisfies Record<Equipment, string>,

  patterns: {
    horizontal_push: 'Empuje horizontal',
    vertical_push: 'Empuje vertical',
    horizontal_pull: 'Tracción horizontal',
    vertical_pull: 'Tracción vertical',
    squat: 'Sentadilla',
    hinge: 'Bisagra de cadera',
    lunge: 'Zancada',
    isolation: 'Aislamiento',
    carry: 'Acarreo',
    core_stability: 'Estabilidad de core',
    core_flexion: 'Flexión de tronco',
    rotation: 'Rotación',
    locomotion: 'Locomoción',
    mobility: 'Movilidad',
  } satisfies Record<MovementPattern, string>,

  difficulty: {
    beginner: 'Principiante',
    intermediate: 'Intermedio',
    advanced: 'Avanzado',
  } satisfies Record<Difficulty, string>,

  exerciseTypes: {
    weight_reps: 'Peso y repeticiones',
    bodyweight_reps: 'Repeticiones con peso corporal',
    duration: 'Por tiempo',
    cardio: 'Cardio',
  } satisfies Record<ExerciseType, string>,

  cardio: {
    running: 'Carrera',
    walking: 'Caminata',
    cycling: 'Ciclismo',
    swimming: 'Natación',
    jump_rope: 'Comba',
    rowing: 'Remo',
    elliptical: 'Elíptica',
    other: 'Otra actividad',
  } satisfies Record<CardioActivity, string>,

  splits: {
    push_pull_legs: 'Empuje / Tirón / Pierna',
    upper_lower: 'Torso / Pierna',
    full_body: 'Cuerpo completo',
    bro_split: 'Rutina dividida por grupos',
    custom: 'Personalizado',
  } satisfies Record<SplitType, string>,

  sessionKinds: {
    strength: 'Fuerza',
    cardio: 'Cardio',
    core: 'Core',
    mobility: 'Movilidad',
    mixed: 'Mixto',
    custom: 'Actividad personalizada',
  } satisfies Record<SessionKind, string>,

  sessionStatus: {
    planned: 'Planificada',
    in_progress: 'En curso',
    completed: 'Completada',
    moved: 'Movida',
    cancelled: 'Cancelada',
    skipped: 'Saltada',
    abandoned: 'Abandonada',
  } satisfies Record<SessionStatus, string>,

  workoutStatus: {
    in_progress: 'En curso',
    completed: 'Completado',
    abandoned: 'Abandonado',
  } satisfies Record<WorkoutStatus, string>,

  setTypes: {
    warmup: 'Calentamiento',
    working: 'Efectiva',
    drop: 'Drop set',
    failure: 'Al fallo',
  } satisfies Record<SetType, string>,

  setTypesShort: {
    warmup: 'C',
    working: '',
    drop: 'D',
    failure: 'F',
  } satisfies Record<SetType, string>,

  experience: {
    beginner: 'Principiante',
    intermediate: 'Intermedio',
    advanced: 'Avanzado',
  } satisfies Record<ExperienceLevel, string>,

  objectives: {
    strength: 'Ganar fuerza',
    hypertrophy: 'Ganar masa muscular',
    fat_loss: 'Perder grasa',
    endurance: 'Mejorar resistencia',
    health: 'Salud general',
    performance: 'Rendimiento deportivo',
  } satisfies Record<TrainingObjective, string>,

  measurements: {
    weight: 'Peso corporal',
    body_fat: 'Grasa corporal',
    chest: 'Pecho',
    waist: 'Cintura',
    hips: 'Cadera',
    arm: 'Brazo',
    thigh: 'Muslo',
    custom: 'Personalizada',
  } satisfies Record<MeasurementKind, string>,

  goalTypes: {
    strength_sessions: 'Sesiones de fuerza',
    cardio_sessions: 'Sesiones de cardio',
    group_sessions: 'Sesiones de un grupo muscular',
    active_days: 'Días activos',
  } satisfies Record<GoalType, string>,

  recordTypes: {
    max_weight: 'Peso máximo',
    max_reps_at_weight: 'Más repeticiones con el mismo peso',
    e1rm: '1RM estimado',
    session_volume: 'Volumen en una sesión',
  } satisfies Record<PersonalRecordType, string>,

  /** Energía al acabar (1-5), tal y como se pregunta al terminar un entreno. */
  energy: ['', 'Reventado', 'Cansado', 'Normal', 'Bien', 'Con energía'] as const,

  feelings: {
    great: 'Excelente',
    good: 'Bien',
    ok: 'Normal',
    tired: 'Cansado',
    bad: 'Mal',
  } as const,

  weekdays: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
  weekdaysShort: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
  weekdaysInitial: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
} as const;

export type Locale = typeof es;
export const t = es;
