import type {
  CardioActivity,
  Difficulty,
  Equipment,
  Exercise,
  ExerciseCategory,
  ExerciseType,
  MovementPattern,
  MuscleId,
} from '@/domain/types';

export type LibraryExercise = Omit<Exercise, 'source' | 'archived' | 'createdAt' | 'updatedAt'>;

interface Def {
  id: string;
  es: string;
  en: string;
  aka?: string[];
  cat: ExerciseCategory;
  p: MuscleId[];
  s?: MuscleId[];
  eq: Equipment[];
  mp: MovementPattern;
  d?: Difficulty;
  type?: ExerciseType;
  cardio?: CardioActivity;
  rest?: number;
  how: string[];
  tips?: string[];
  errors?: string[];
}

function ex(def: Def): LibraryExercise {
  const type = def.type ?? 'weight_reps';
  return {
    id: def.id,
    nameEs: def.es,
    nameEn: def.en,
    aliases: def.aka ?? [],
    primaryMuscles: def.p,
    secondaryMuscles: def.s ?? [],
    category: def.cat,
    equipment: def.eq,
    movementPattern: def.mp,
    difficulty: def.d ?? 'intermediate',
    type,
    cardioActivity: def.cardio,
    instructions: def.how,
    tips: def.tips ?? [],
    commonMistakes: def.errors ?? [],
    defaultRestSec: def.rest ?? (type === 'cardio' ? 0 : type === 'duration' ? 60 : 90),
  };
}

/**
 * Biblioteca integrada. Los identificadores son estables: el historial y los planes los referencian.
 * Nunca reutilizar un id para un ejercicio distinto.
 */
export const LIBRARY_EXERCISES: LibraryExercise[] = [
  // ---------------------------------------------------------------- Pecho
  ex({
    id: 'bench-press-barbell', es: 'Press de banca con barra', en: 'Barbell Bench Press', aka: ['Press banca', 'Bench press'],
    cat: 'chest', p: ['chest'], s: ['front_delts', 'triceps'], eq: ['barbell'], mp: 'horizontal_push', rest: 150,
    how: ['Túmbate con los ojos bajo la barra y los pies firmes en el suelo.', 'Retrae y deprime las escápulas, agarra la barra algo más abierta que los hombros.', 'Baja controlando hasta tocar la parte baja del pecho.', 'Empuja hacia arriba y ligeramente hacia atrás hasta extender los codos.'],
    tips: ['Mantén las escápulas juntas durante toda la serie.', 'Los codos a unos 45–70° del torso protegen el hombro.'],
    errors: ['Rebotar la barra en el pecho.', 'Despegar los glúteos del banco.'],
  }),
  ex({
    id: 'incline-bench-press-barbell', es: 'Press inclinado con barra', en: 'Incline Barbell Bench Press',
    cat: 'chest', p: ['chest'], s: ['front_delts', 'triceps'], eq: ['barbell'], mp: 'horizontal_push', rest: 150,
    how: ['Ajusta el banco a 30–45°.', 'Baja la barra hacia la parte alta del pecho con control.', 'Empuja hasta extender los codos sin bloquear de golpe.'],
    tips: ['Una inclinación moderada enfatiza la porción clavicular del pectoral sin convertirlo en un press de hombro.'],
    errors: ['Inclinación excesiva que traslada el trabajo al deltoides.'],
  }),
  ex({
    id: 'bench-press-dumbbell', es: 'Press de banca con mancuernas', en: 'Dumbbell Bench Press',
    cat: 'chest', p: ['chest'], s: ['front_delts', 'triceps'], eq: ['dumbbell'], mp: 'horizontal_push', d: 'beginner', rest: 120,
    how: ['Túmbate con una mancuerna en cada mano a la altura del pecho.', 'Empuja hasta que los brazos queden extendidos sobre el pecho.', 'Baja de forma controlada hasta notar estiramiento en el pectoral.'],
    tips: ['Permite un recorrido mayor que la barra; aprovéchalo sin forzar el hombro.'],
    errors: ['Chocar las mancuernas arriba perdiendo tensión.'],
  }),
  ex({
    id: 'incline-press-dumbbell', es: 'Press inclinado con mancuernas', en: 'Incline Dumbbell Press',
    cat: 'chest', p: ['chest'], s: ['front_delts', 'triceps'], eq: ['dumbbell'], mp: 'horizontal_push', rest: 120,
    how: ['Banco a 30°.', 'Baja las mancuernas a los lados de la parte alta del pecho.', 'Empuja hacia arriba juntando ligeramente las mancuernas.'],
    errors: ['Arquear en exceso la zona lumbar.'],
  }),
  ex({
    id: 'chest-press-machine', es: 'Press de pecho en máquina', en: 'Machine Chest Press',
    cat: 'chest', p: ['chest'], s: ['front_delts', 'triceps'], eq: ['machine'], mp: 'horizontal_push', d: 'beginner',
    how: ['Ajusta el asiento para que las asas queden a la altura del pecho medio.', 'Empuja hasta casi extender los codos.', 'Vuelve despacio manteniendo la espalda apoyada.'],
    tips: ['Muy útil para acercarse al fallo con seguridad.'],
  }),
  ex({
    id: 'cable-fly', es: 'Aperturas en polea', en: 'Cable Fly', aka: ['Cruces en polea'],
    cat: 'chest', p: ['chest'], s: ['front_delts'], eq: ['cable'], mp: 'isolation', rest: 75,
    how: ['Coloca las poleas a la altura de los hombros y da un paso al frente.', 'Con los codos ligeramente flexionados, junta las manos delante del pecho.', 'Abre controlando hasta notar estiramiento.'],
    tips: ['Piensa en abrazar un árbol: el codo mantiene un ángulo fijo.'],
    errors: ['Convertir el movimiento en un press flexionando los codos.'],
  }),
  ex({
    id: 'pec-deck', es: 'Contractor de pecho (pec deck)', en: 'Pec Deck', aka: ['Mariposa'],
    cat: 'chest', p: ['chest'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 75,
    how: ['Ajusta el asiento para que los brazos queden a la altura del pecho.', 'Junta los brazos delante sin perder el contacto de la espalda.', 'Abre despacio hasta un estiramiento cómodo.'],
  }),
  ex({
    id: 'push-up', es: 'Flexiones', en: 'Push-up', aka: ['Lagartijas'],
    cat: 'chest', p: ['chest'], s: ['triceps', 'front_delts', 'abs'], eq: ['bodyweight'], mp: 'horizontal_push', d: 'beginner', type: 'bodyweight_reps', rest: 75,
    how: ['Manos algo más abiertas que los hombros, cuerpo en línea recta.', 'Baja el pecho hasta casi tocar el suelo.', 'Empuja manteniendo el core firme.'],
    tips: ['Eleva las manos en un banco para facilitar o los pies para dificultar.'],
    errors: ['Dejar caer la cadera.'],
  }),
  ex({
    id: 'pike-push-up', es: 'Flexiones en pica', en: 'Pike Push-up', aka: ['Pike push-up'],
    cat: 'shoulders', p: ['front_delts'], s: ['triceps', 'side_delts'], eq: ['bodyweight'], mp: 'vertical_push', d: 'intermediate', type: 'bodyweight_reps', rest: 90,
    how: ['Desde flexión, sube la cadera hasta formar una V invertida.', 'Baja la cabeza hacia el suelo entre las manos doblando los codos.', 'Empuja hasta estirar los brazos.'],
    tips: ['Con los pies en un banco es más difícil.'],
  }),
  ex({
    id: 'dips-chest', es: 'Fondos en paralelas', en: 'Parallel Bar Dips',
    cat: 'chest', p: ['chest', 'triceps'], s: ['front_delts'], eq: ['bodyweight'], mp: 'vertical_push', d: 'advanced', type: 'bodyweight_reps', rest: 120,
    how: ['Sujétate en las paralelas con los brazos extendidos.', 'Inclina ligeramente el torso y baja hasta que los hombros queden a la altura de los codos.', 'Empuja hasta extender.'],
    errors: ['Bajar demasiado con dolor en la parte anterior del hombro.'],
  }),

  // ---------------------------------------------------------------- Espalda
  ex({
    id: 'pull-up', es: 'Dominadas', en: 'Pull-up',
    cat: 'back', p: ['lats'], s: ['biceps', 'upper_back', 'forearms'], eq: ['bodyweight'], mp: 'vertical_pull', d: 'advanced', type: 'bodyweight_reps', rest: 150,
    how: ['Agarre prono algo más ancho que los hombros.', 'Tira llevando el pecho hacia la barra y los codos hacia las costillas.', 'Baja hasta extender los brazos por completo.'],
    tips: ['Usa banda elástica o máquina asistida si aún no completas repeticiones.', 'Registra el lastre como peso añadido.'],
    errors: ['Balancearse para ganar impulso.', 'Recorridos parciales.'],
  }),
  ex({
    id: 'chin-up', es: 'Dominadas supinas', en: 'Chin-up',
    cat: 'back', p: ['lats', 'biceps'], s: ['upper_back'], eq: ['bodyweight'], mp: 'vertical_pull', d: 'intermediate', type: 'bodyweight_reps', rest: 150,
    how: ['Agarre supino al ancho de hombros.', 'Tira hasta que la barbilla supere la barra.', 'Baja controlando.'],
  }),
  ex({
    id: 'lat-pulldown', es: 'Jalón al pecho', en: 'Lat Pulldown',
    cat: 'back', p: ['lats'], s: ['biceps', 'upper_back'], eq: ['cable', 'machine'], mp: 'vertical_pull', d: 'beginner',
    how: ['Siéntate con los muslos bajo los soportes.', 'Tira de la barra hacia la parte alta del pecho llevando los codos hacia abajo.', 'Sube controlando hasta estirar los dorsales.'],
    tips: ['Inicia el movimiento deprimiendo las escápulas.'],
    errors: ['Inclinarse hacia atrás en exceso.', 'Tirar detrás de la nuca.'],
  }),
  ex({
    id: 'inverted-row', es: 'Remo invertido', en: 'Inverted Row', aka: ['Remo australiano'],
    cat: 'back', p: ['lats', 'upper_back'], s: ['biceps', 'rear_delts'], eq: ['bodyweight'], mp: 'horizontal_pull', d: 'beginner', type: 'bodyweight_reps', rest: 90,
    how: ['Túmbate bajo una barra baja o una mesa firme y agárrala.', 'Con el cuerpo recto, tira del pecho hacia la barra.', 'Baja despacio hasta estirar los brazos.'],
    tips: ['Cuanto más vertical estés, más fácil.'],
    errors: ['Dejar caer la cadera.'],
  }),
  ex({
    id: 'band-row', es: 'Remo con banda', en: 'Band Row',
    cat: 'back', p: ['upper_back', 'lats'], s: ['biceps', 'rear_delts'], eq: ['band'], mp: 'horizontal_pull', d: 'beginner', rest: 60,
    how: ['Ancla la banda a la altura del pecho.', 'Tira llevando los codos atrás y juntando las escápulas.', 'Vuelve despacio.'],
  }),
  ex({
    id: 'barbell-row', es: 'Remo con barra', en: 'Barbell Row', aka: ['Remo inclinado'],
    cat: 'back', p: ['upper_back', 'lats'], s: ['rear_delts', 'biceps', 'lower_back'], eq: ['barbell'], mp: 'horizontal_pull', d: 'intermediate', rest: 150,
    how: ['Flexiona la cadera hasta que el torso quede a unos 30–45° del suelo.', 'Tira de la barra hacia el abdomen.', 'Baja controlando sin redondear la espalda.'],
    errors: ['Usar impulso de la cadera.', 'Redondear la zona lumbar.'],
  }),
  ex({
    id: 'dumbbell-row', es: 'Remo con mancuerna a una mano', en: 'One-arm Dumbbell Row',
    cat: 'back', p: ['lats', 'upper_back'], s: ['rear_delts', 'biceps'], eq: ['dumbbell'], mp: 'horizontal_pull', d: 'beginner',
    how: ['Apoya rodilla y mano del mismo lado en un banco.', 'Tira de la mancuerna hacia la cadera.', 'Baja hasta estirar el dorsal.'],
    tips: ['Lleva el codo hacia el bolsillo trasero para enfatizar el dorsal.'],
  }),
  ex({
    id: 'seated-cable-row', es: 'Remo sentado en polea', en: 'Seated Cable Row',
    cat: 'back', p: ['upper_back', 'lats'], s: ['biceps', 'rear_delts'], eq: ['cable'], mp: 'horizontal_pull', d: 'beginner',
    how: ['Siéntate con las rodillas ligeramente flexionadas.', 'Tira del agarre hacia el abdomen juntando las escápulas.', 'Vuelve estirando los brazos sin balancear el torso.'],
  }),
  ex({
    id: 'machine-row', es: 'Remo en máquina', en: 'Machine Row',
    cat: 'back', p: ['upper_back', 'lats'], s: ['biceps', 'rear_delts'], eq: ['machine'], mp: 'horizontal_pull', d: 'beginner',
    how: ['Apoya el pecho en el soporte.', 'Tira de las asas hasta que los codos pasen el torso.', 'Vuelve con control.'],
  }),
  ex({
    id: 'deadlift', es: 'Peso muerto', en: 'Deadlift',
    cat: 'back', p: ['glutes', 'hamstrings', 'lower_back'], s: ['upper_back', 'traps', 'forearms', 'quads'], eq: ['barbell'], mp: 'hinge', d: 'advanced', rest: 180,
    how: ['Pies a la anchura de la cadera, barra sobre el medio del pie.', 'Agarra la barra, baja la cadera y tensa la espalda.', 'Empuja el suelo y extiende cadera y rodillas a la vez.', 'Baja la barra pegada a las piernas.'],
    tips: ['Mantén la barra en contacto con las piernas.'],
    errors: ['Redondear la espalda.', 'Tirar con los brazos.'],
  }),
  ex({
    id: 'straight-arm-pulldown', es: 'Pullover en polea', en: 'Straight-arm Pulldown',
    cat: 'back', p: ['lats'], s: ['triceps'], eq: ['cable'], mp: 'isolation', rest: 75,
    how: ['De pie frente a la polea alta, brazos casi extendidos.', 'Lleva la barra hacia los muslos con un arco.', 'Vuelve hasta notar estiramiento.'],
  }),
  ex({
    id: 'back-extension', es: 'Hiperextensiones', en: 'Back Extension',
    cat: 'back', p: ['lower_back', 'glutes'], s: ['hamstrings'], eq: ['bodyweight', 'machine'], mp: 'hinge', d: 'beginner', type: 'bodyweight_reps', rest: 75,
    how: ['Ajusta el soporte a la altura de la cadera.', 'Baja el torso flexionando la cadera.', 'Sube hasta alinear el cuerpo, sin hiperextender.'],
  }),
  ex({
    id: 'shrug-dumbbell', es: 'Encogimientos con mancuernas', en: 'Dumbbell Shrug',
    cat: 'back', p: ['traps'], s: ['forearms'], eq: ['dumbbell'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['De pie con una mancuerna en cada mano.', 'Eleva los hombros hacia las orejas.', 'Mantén un instante y baja controlando.'],
    errors: ['Rotar los hombros en círculo.'],
  }),

  // ---------------------------------------------------------------- Hombros
  ex({
    id: 'overhead-press-barbell', es: 'Press militar con barra', en: 'Overhead Press',
    cat: 'shoulders', p: ['front_delts'], s: ['side_delts', 'triceps', 'traps'], eq: ['barbell'], mp: 'vertical_push', d: 'intermediate', rest: 150,
    how: ['De pie, barra apoyada en la parte alta del pecho.', 'Empuja vertical apartando la cabeza ligeramente.', 'Bloquea arriba con la barra sobre la mitad del pie.'],
    errors: ['Arquear la espalda para empujar.'],
  }),
  ex({
    id: 'shoulder-press-dumbbell', es: 'Press de hombro con mancuernas', en: 'Dumbbell Shoulder Press',
    cat: 'shoulders', p: ['front_delts'], s: ['side_delts', 'triceps'], eq: ['dumbbell'], mp: 'vertical_push', d: 'beginner', rest: 120,
    how: ['Sentado con respaldo vertical o ligeramente inclinado.', 'Mancuernas a la altura de las orejas.', 'Empuja hasta casi extender los codos.'],
  }),
  ex({
    id: 'shoulder-press-machine', es: 'Press de hombro en máquina', en: 'Machine Shoulder Press',
    cat: 'shoulders', p: ['front_delts'], s: ['side_delts', 'triceps'], eq: ['machine'], mp: 'vertical_push', d: 'beginner',
    how: ['Ajusta el asiento para que las asas queden a la altura de los hombros.', 'Empuja hacia arriba.', 'Baja controlando.'],
  }),
  ex({
    id: 'lateral-raise-dumbbell', es: 'Elevaciones laterales con mancuernas', en: 'Dumbbell Lateral Raise',
    cat: 'shoulders', p: ['side_delts'], s: ['traps'], eq: ['dumbbell'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['De pie, mancuernas a los lados.', 'Eleva los brazos lateralmente hasta la altura de los hombros con los codos algo flexionados.', 'Baja despacio.'],
    tips: ['Piensa en llevar las mancuernas lejos, no arriba.'],
    errors: ['Balancear el torso.', 'Encoger los trapecios.'],
  }),
  ex({
    id: 'band-lateral-raise', es: 'Elevación lateral con banda', en: 'Band Lateral Raise',
    cat: 'shoulders', p: ['side_delts'], eq: ['band'], mp: 'isolation', d: 'beginner', rest: 45,
    how: ['Pisa la banda y agárrala a los lados.', 'Eleva los brazos hasta la altura de los hombros.', 'Baja controlando.'],
  }),
  ex({
    id: 'lateral-raise-cable', es: 'Elevación lateral en polea', en: 'Cable Lateral Raise',
    cat: 'shoulders', p: ['side_delts'], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['Polea baja al lado contrario del brazo que trabaja.', 'Eleva el brazo lateralmente hasta la altura del hombro.', 'Baja con control.'],
    tips: ['La polea mantiene tensión en la parte baja del recorrido.'],
  }),
  ex({
    id: 'rear-delt-fly-machine', es: 'Pájaros en máquina', en: 'Reverse Pec Deck', aka: ['Deltoides posterior en máquina'],
    cat: 'shoulders', p: ['rear_delts'], s: ['upper_back'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Siéntate de cara al respaldo.', 'Abre los brazos hacia atrás manteniéndolos casi extendidos.', 'Vuelve sin dejar caer el peso.'],
  }),
  ex({
    id: 'face-pull', es: 'Face pull', en: 'Face Pull', aka: ['Tirón a la cara'],
    cat: 'shoulders', p: ['rear_delts'], s: ['upper_back', 'traps'], eq: ['cable'], mp: 'horizontal_pull', d: 'beginner', rest: 60,
    how: ['Polea a la altura de la cara con cuerda.', 'Tira hacia la frente separando las manos.', 'Termina con los codos altos y rotación externa.'],
  }),
  ex({
    id: 'rear-delt-fly-dumbbell', es: 'Pájaros con mancuernas', en: 'Bent-over Reverse Fly',
    cat: 'shoulders', p: ['rear_delts'], s: ['upper_back'], eq: ['dumbbell'], mp: 'isolation', rest: 60,
    how: ['Inclina el torso casi paralelo al suelo.', 'Abre los brazos lateralmente con los codos algo flexionados.', 'Baja con control.'],
  }),
  ex({
    id: 'front-raise-dumbbell', es: 'Elevaciones frontales', en: 'Dumbbell Front Raise',
    cat: 'shoulders', p: ['front_delts'], eq: ['dumbbell'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['De pie con las mancuernas delante de los muslos.', 'Eleva al frente hasta la altura de los hombros.', 'Baja controlando.'],
  }),

  // ---------------------------------------------------------------- Bíceps
  ex({
    id: 'barbell-curl', es: 'Curl con barra', en: 'Barbell Curl',
    cat: 'biceps', p: ['biceps'], s: ['forearms'], eq: ['barbell'], mp: 'isolation', d: 'beginner', rest: 75,
    how: ['De pie, agarre supino al ancho de hombros.', 'Flexiona los codos sin moverlos de los costados.', 'Baja hasta extender por completo.'],
    errors: ['Balancear el torso.'],
  }),
  ex({
    id: 'dumbbell-curl', es: 'Curl con mancuernas', en: 'Dumbbell Curl',
    cat: 'biceps', p: ['biceps'], s: ['forearms'], eq: ['dumbbell'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Mancuernas a los lados con las palmas al frente.', 'Flexiona los codos alternando o a la vez.', 'Baja con control.'],
  }),
  ex({
    id: 'band-curl', es: 'Curl con banda', en: 'Band Curl',
    cat: 'biceps', p: ['biceps'], eq: ['band'], mp: 'isolation', d: 'beginner', rest: 45,
    how: ['Pisa la banda con los pies a la anchura de la cadera.', 'Flexiona los codos sin moverlos de los costados.', 'Baja despacio.'],
  }),
  ex({
    id: 'hammer-curl', es: 'Curl martillo', en: 'Hammer Curl',
    cat: 'biceps', p: ['biceps', 'forearms'], eq: ['dumbbell'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Agarre neutro, palmas enfrentadas.', 'Flexiona los codos manteniendo la muñeca neutra.', 'Baja despacio.'],
    tips: ['Trabaja especialmente el braquial y el braquiorradial.'],
  }),
  ex({
    id: 'incline-dumbbell-curl', es: 'Curl inclinado con mancuernas', en: 'Incline Dumbbell Curl',
    cat: 'biceps', p: ['biceps'], eq: ['dumbbell'], mp: 'isolation', rest: 60,
    how: ['Siéntate en un banco a 45–60° con los brazos colgando.', 'Flexiona sin adelantar los codos.', 'Baja hasta el estiramiento completo.'],
  }),
  ex({
    id: 'cable-curl', es: 'Curl en polea', en: 'Cable Curl',
    cat: 'biceps', p: ['biceps'], s: ['forearms'], eq: ['cable'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Polea baja con barra o cuerda.', 'Flexiona los codos manteniéndolos fijos.', 'Baja con control.'],
  }),
  ex({
    id: 'preacher-curl', es: 'Curl en banco Scott', en: 'Preacher Curl',
    cat: 'biceps', p: ['biceps'], eq: ['barbell', 'machine'], mp: 'isolation', rest: 60,
    how: ['Apoya la parte posterior de los brazos en el banco.', 'Flexiona hasta arriba.', 'Baja sin bloquear de golpe.'],
  }),

  // ---------------------------------------------------------------- Tríceps
  ex({
    id: 'triceps-pushdown', es: 'Extensión de tríceps en polea', en: 'Triceps Pushdown',
    cat: 'triceps', p: ['triceps'], eq: ['cable'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Polea alta con barra o cuerda.', 'Codos pegados al torso, extiende hacia abajo.', 'Sube hasta 90° sin mover los codos.'],
    errors: ['Separar los codos del cuerpo.'],
  }),
  ex({
    id: 'band-pushdown', es: 'Extensión de tríceps con banda', en: 'Band Pushdown',
    cat: 'triceps', p: ['triceps'], eq: ['band'], mp: 'isolation', d: 'beginner', rest: 45,
    how: ['Ancla la banda por encima de la cabeza.', 'Con los codos pegados, estira los brazos hacia abajo.', 'Vuelve despacio.'],
  }),
  ex({
    id: 'overhead-triceps-extension-cable', es: 'Extensión de tríceps sobre la cabeza', en: 'Overhead Cable Triceps Extension',
    cat: 'triceps', p: ['triceps'], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['De espaldas a la polea, cuerda sobre la cabeza.', 'Extiende los codos hacia delante y arriba.', 'Vuelve hasta notar estiramiento.'],
    tips: ['Trabaja la porción larga del tríceps en posición estirada.'],
  }),
  ex({
    id: 'skull-crusher', es: 'Press francés', en: 'Skull Crusher', aka: ['Rompecráneos'],
    cat: 'triceps', p: ['triceps'], eq: ['barbell'], mp: 'isolation', rest: 75,
    how: ['Tumbado con barra EZ y brazos extendidos.', 'Flexiona los codos llevando la barra hacia la frente o detrás de la cabeza.', 'Extiende de nuevo.'],
  }),
  ex({
    id: 'close-grip-bench', es: 'Press de banca con agarre cerrado', en: 'Close-grip Bench Press',
    cat: 'triceps', p: ['triceps'], s: ['chest', 'front_delts'], eq: ['barbell'], mp: 'horizontal_push', rest: 120,
    how: ['Agarre a la anchura de los hombros.', 'Baja con los codos cerca del torso.', 'Empuja hasta extender.'],
  }),
  ex({
    id: 'bench-dip', es: 'Fondos en banco', en: 'Bench Dip',
    cat: 'triceps', p: ['triceps'], s: ['front_delts'], eq: ['bodyweight'], mp: 'vertical_push', d: 'beginner', type: 'bodyweight_reps', rest: 60,
    how: ['Manos en el borde de un banco detrás de ti.', 'Baja flexionando los codos.', 'Empuja hasta extender.'],
    errors: ['Bajar en exceso forzando el hombro.'],
  }),
  ex({
    id: 'dumbbell-kickback', es: 'Patada de tríceps', en: 'Dumbbell Kickback',
    cat: 'triceps', p: ['triceps'], eq: ['dumbbell'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Torso inclinado, brazo pegado al cuerpo.', 'Extiende el codo hacia atrás.', 'Vuelve sin mover el brazo.'],
  }),

  // ---------------------------------------------------------------- Piernas
  ex({
    id: 'back-squat', es: 'Sentadilla con barra', en: 'Back Squat',
    cat: 'legs', p: ['quads', 'glutes'], s: ['adductors', 'lower_back', 'hamstrings'], eq: ['barbell'], mp: 'squat', d: 'intermediate', rest: 180,
    how: ['Barra sobre los trapecios, pies a la anchura de hombros.', 'Baja flexionando cadera y rodillas manteniendo el torso firme.', 'Desciende al menos hasta que el muslo quede paralelo.', 'Sube empujando el suelo.'],
    tips: ['Las rodillas siguen la dirección de las puntas de los pies.'],
    errors: ['Rodillas hacia dentro.', 'Levantar los talones.'],
  }),
  ex({
    id: 'front-squat', es: 'Sentadilla frontal', en: 'Front Squat',
    cat: 'legs', p: ['quads'], s: ['glutes', 'abs', 'upper_back'], eq: ['barbell'], mp: 'squat', d: 'advanced', rest: 180,
    how: ['Barra sobre los deltoides anteriores, codos altos.', 'Baja con el torso vertical.', 'Sube manteniendo los codos arriba.'],
  }),
  ex({
    id: 'goblet-squat', es: 'Sentadilla goblet', en: 'Goblet Squat',
    cat: 'legs', p: ['quads', 'glutes'], s: ['adductors', 'abs'], eq: ['dumbbell', 'kettlebell'], mp: 'squat', d: 'beginner', rest: 90,
    how: ['Sujeta una mancuerna o kettlebell pegada al pecho.', 'Baja entre las rodillas con el torso erguido.', 'Sube empujando con todo el pie.'],
  }),
  ex({
    id: 'bodyweight-squat', es: 'Sentadilla sin peso', en: 'Bodyweight Squat', aka: ['Sentadilla libre'],
    cat: 'legs', p: ['quads', 'glutes'], s: ['adductors', 'hamstrings'], eq: ['bodyweight'], mp: 'squat', d: 'beginner', type: 'bodyweight_reps', rest: 60,
    how: ['Pies a la anchura de los hombros, puntas algo abiertas.', 'Baja llevando la cadera atrás hasta que los muslos queden paralelos.', 'Sube empujando el suelo.'],
    tips: ['Cuando te resulte fácil, pasa a la sentadilla búlgara o a la goblet.'],
  }),
  ex({
    id: 'leg-press', es: 'Prensa de piernas', en: 'Leg Press',
    cat: 'legs', p: ['quads', 'glutes'], s: ['adductors', 'hamstrings'], eq: ['machine'], mp: 'squat', d: 'beginner', rest: 150,
    how: ['Pies a la anchura de la cadera en la plataforma.', 'Baja hasta que las rodillas formen unos 90° o más, sin despegar la pelvis.', 'Empuja sin bloquear las rodillas.'],
    errors: ['Despegar la zona lumbar del respaldo.'],
  }),
  ex({
    id: 'hack-squat', es: 'Sentadilla hack', en: 'Hack Squat',
    cat: 'legs', p: ['quads'], s: ['glutes'], eq: ['machine'], mp: 'squat', rest: 150,
    how: ['Espalda apoyada en el respaldo, hombros bajo los soportes.', 'Baja profundo controlando.', 'Sube empujando con todo el pie.'],
  }),
  ex({
    id: 'leg-extension', es: 'Extensión de cuádriceps', en: 'Leg Extension',
    cat: 'legs', p: ['quads'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 75,
    how: ['Rodilla alineada con el eje de la máquina.', 'Extiende las rodillas por completo.', 'Baja controlando.'],
  }),
  ex({
    id: 'bulgarian-split-squat', es: 'Sentadilla búlgara', en: 'Bulgarian Split Squat',
    cat: 'legs', p: ['quads', 'glutes'], s: ['adductors', 'hamstrings'], eq: ['dumbbell'], mp: 'lunge', d: 'intermediate', rest: 90,
    how: ['Pie trasero apoyado en un banco.', 'Baja la rodilla trasera hacia el suelo.', 'Sube empujando con la pierna delantera.'],
    tips: ['Más inclinación del torso aumenta el trabajo de glúteo.'],
    errors: ['Pie delantero demasiado cerca del banco.'],
  }),
  ex({
    id: 'walking-lunge', es: 'Zancadas caminando', en: 'Walking Lunge',
    cat: 'legs', p: ['quads', 'glutes'], s: ['hamstrings', 'adductors'], eq: ['dumbbell', 'bodyweight'], mp: 'lunge', d: 'beginner', rest: 90,
    how: ['Da un paso largo al frente.', 'Baja hasta que ambas rodillas formen unos 90°.', 'Avanza con la pierna contraria.'],
    tips: ['Registra las repeticiones por pierna.'],
  }),
  ex({
    id: 'romanian-deadlift', es: 'Peso muerto rumano', en: 'Romanian Deadlift',
    cat: 'legs', p: ['hamstrings', 'glutes'], s: ['lower_back', 'forearms'], eq: ['barbell', 'dumbbell'], mp: 'hinge', d: 'intermediate', rest: 120,
    how: ['De pie con la barra en las manos, rodillas ligeramente flexionadas.', 'Lleva la cadera atrás deslizando la barra por los muslos.', 'Baja hasta notar estiramiento en los isquios y vuelve.'],
    errors: ['Flexionar las rodillas como en una sentadilla.', 'Redondear la espalda.'],
  }),
  ex({
    id: 'lying-leg-curl', es: 'Curl femoral tumbado', en: 'Lying Leg Curl',
    cat: 'legs', p: ['hamstrings'], s: ['calves'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 75,
    how: ['Túmbate boca abajo con el rodillo sobre los tobillos.', 'Flexiona las rodillas.', 'Baja despacio.'],
  }),
  ex({
    id: 'seated-leg-curl', es: 'Curl femoral sentado', en: 'Seated Leg Curl',
    cat: 'legs', p: ['hamstrings'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 75,
    how: ['Ajusta el respaldo para alinear la rodilla con el eje.', 'Flexiona las rodillas.', 'Vuelve controlando.'],
    tips: ['Trabaja los isquios en posición más estirada que la versión tumbada.'],
  }),
  ex({
    id: 'nordic-curl', es: 'Curl nórdico', en: 'Nordic Hamstring Curl',
    cat: 'legs', p: ['hamstrings'], eq: ['bodyweight'], mp: 'isolation', d: 'advanced', type: 'bodyweight_reps', rest: 120,
    how: ['De rodillas con los tobillos sujetos.', 'Deja caer el torso hacia delante frenando con los isquios.', 'Ayúdate con las manos para volver.'],
  }),
  ex({
    id: 'adductor-machine', es: 'Aductores en máquina', en: 'Hip Adduction Machine',
    cat: 'legs', p: ['adductors'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Siéntate con las piernas abiertas contra los soportes.', 'Junta las piernas.', 'Abre despacio.'],
  }),

  // ---------------------------------------------------------------- Glúteos
  ex({
    id: 'hip-thrust', es: 'Hip thrust con barra', en: 'Barbell Hip Thrust', aka: ['Empuje de cadera'],
    cat: 'glutes', p: ['glutes'], s: ['hamstrings', 'quads'], eq: ['barbell'], mp: 'hinge', d: 'intermediate', rest: 120,
    how: ['Espalda alta apoyada en un banco, barra sobre la cadera.', 'Empuja la cadera hacia arriba hasta alinear torso y muslos.', 'Baja controlando.'],
    tips: ['Mantén la barbilla recogida y la pelvis en retroversión arriba.'],
    errors: ['Hiperextender la zona lumbar en lugar de extender la cadera.'],
  }),
  ex({
    id: 'glute-bridge', es: 'Puente de glúteo', en: 'Glute Bridge',
    cat: 'glutes', p: ['glutes'], s: ['hamstrings'], eq: ['bodyweight'], mp: 'hinge', d: 'beginner', type: 'bodyweight_reps', rest: 60,
    how: ['Tumbado boca arriba con rodillas flexionadas.', 'Eleva la cadera apretando los glúteos.', 'Baja despacio.'],
  }),
  ex({
    id: 'abductor-machine', es: 'Abductores en máquina', en: 'Hip Abduction Machine',
    cat: 'glutes', p: ['abductors'], s: ['glutes'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Siéntate con las piernas juntas contra los soportes.', 'Abre las piernas.', 'Vuelve controlando.'],
  }),
  ex({
    id: 'cable-kickback', es: 'Patada de glúteo en polea', en: 'Cable Glute Kickback',
    cat: 'glutes', p: ['glutes'], s: ['hamstrings'], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['Tobillera en polea baja.', 'Lleva la pierna atrás extendiendo la cadera.', 'Vuelve sin arquear la espalda.'],
  }),
  ex({
    id: 'kettlebell-swing', es: 'Swing con kettlebell', en: 'Kettlebell Swing',
    cat: 'glutes', p: ['glutes', 'hamstrings'], s: ['lower_back', 'abs', 'forearms'], eq: ['kettlebell'], mp: 'hinge', d: 'intermediate', rest: 90,
    how: ['Pies algo más abiertos que la cadera, kettlebell delante.', 'Lleva la kettlebell entre las piernas flexionando la cadera.', 'Extiende la cadera con potencia proyectándola hasta la altura del pecho.'],
    errors: ['Convertirlo en una sentadilla.', 'Levantar con los brazos.'],
  }),
  ex({
    id: 'banded-lateral-walk', es: 'Paso lateral con banda', en: 'Banded Lateral Walk',
    cat: 'glutes', p: ['abductors', 'glutes'], eq: ['band'], mp: 'isolation', d: 'beginner', type: 'bodyweight_reps', rest: 45,
    how: ['Banda sobre las rodillas o los tobillos.', 'En semisentadilla, da pasos laterales controlados.', 'Mantén la tensión de la banda en todo momento.'],
  }),
  ex({
    id: 'step-up', es: 'Subida al banco', en: 'Step-up',
    cat: 'glutes', p: ['glutes', 'quads'], s: ['hamstrings'], eq: ['dumbbell', 'bodyweight'], mp: 'lunge', d: 'beginner', rest: 75,
    how: ['Pie completo sobre un banco o cajón.', 'Sube empujando con la pierna de arriba.', 'Baja controlando.'],
  }),

  // ---------------------------------------------------------------- Gemelos
  ex({
    id: 'standing-calf-raise', es: 'Elevación de gemelos de pie', en: 'Standing Calf Raise',
    cat: 'calves', p: ['calves'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Puntas en el borde de la plataforma.', 'Baja los talones hasta estirar.', 'Sube lo más alto posible y mantén un instante.'],
    tips: ['Una pausa en el estiramiento evita el rebote del tendón.'],
  }),
  ex({
    id: 'bodyweight-calf-raise', es: 'Elevación de gemelos sin peso', en: 'Bodyweight Calf Raise',
    cat: 'calves', p: ['calves'], eq: ['bodyweight'], mp: 'isolation', d: 'beginner', type: 'bodyweight_reps', rest: 45,
    how: ['De pie en el borde de un escalón, talones fuera.', 'Sube de puntillas todo lo que puedas.', 'Baja despacio por debajo del escalón.'],
    tips: ['A una pierna es mucho más difícil.'],
  }),
  ex({
    id: 'seated-calf-raise', es: 'Elevación de gemelos sentado', en: 'Seated Calf Raise',
    cat: 'calves', p: ['calves'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Rodillas bajo el soporte, puntas en la plataforma.', 'Baja los talones.', 'Sube con control.'],
    tips: ['Con la rodilla flexionada se enfatiza el sóleo.'],
  }),
  ex({
    id: 'leg-press-calf-raise', es: 'Gemelos en prensa', en: 'Leg Press Calf Raise',
    cat: 'calves', p: ['calves'], eq: ['machine'], mp: 'isolation', rest: 60,
    how: ['Puntas en el borde inferior de la plataforma, rodillas extendidas.', 'Empuja con los tobillos.', 'Vuelve hasta estirar.'],
  }),

  // ---------------------------------------------------------------- Antebrazo
  ex({
    id: 'wrist-curl', es: 'Curl de muñeca', en: 'Wrist Curl',
    cat: 'biceps', p: ['forearms'], eq: ['dumbbell', 'barbell'], mp: 'isolation', d: 'beginner', rest: 45,
    how: ['Antebrazos apoyados en un banco, palmas arriba.', 'Flexiona las muñecas.', 'Baja despacio.'],
  }),
  ex({
    id: 'farmer-carry', es: 'Paseo del granjero', en: "Farmer's Carry",
    cat: 'core', p: ['forearms', 'traps'], s: ['abs', 'obliques', 'glutes'], eq: ['dumbbell', 'kettlebell'], mp: 'carry', d: 'beginner', type: 'duration', rest: 90,
    how: ['Sujeta un peso pesado en cada mano.', 'Camina con el torso erguido y pasos cortos.', 'Mantén los hombros abajo.'],
  }),

  // ---------------------------------------------------------------- Core
  ex({
    id: 'plank', es: 'Plancha frontal', en: 'Plank',
    cat: 'core', p: ['abs'], s: ['obliques', 'front_delts'], eq: ['bodyweight'], mp: 'core_stability', d: 'beginner', type: 'duration', rest: 60,
    how: ['Antebrazos en el suelo bajo los hombros.', 'Cuerpo en línea recta de cabeza a talones.', 'Mantén el abdomen y los glúteos contraídos.'],
    errors: ['Dejar caer la cadera.', 'Contener la respiración.'],
  }),
  ex({
    id: 'side-plank', es: 'Plancha lateral', en: 'Side Plank',
    cat: 'core', p: ['obliques'], s: ['abs', 'abductors'], eq: ['bodyweight'], mp: 'core_stability', d: 'beginner', type: 'duration', rest: 45,
    how: ['De lado apoyado en un antebrazo.', 'Eleva la cadera hasta alinear el cuerpo.', 'Mantén la posición.'],
  }),
  ex({
    id: 'hanging-leg-raise', es: 'Elevación de piernas colgado', en: 'Hanging Leg Raise',
    cat: 'core', p: ['abs'], s: ['obliques', 'forearms'], eq: ['bodyweight'], mp: 'core_flexion', d: 'advanced', type: 'bodyweight_reps', rest: 75,
    how: ['Cuélgate de una barra.', 'Eleva las piernas flexionando la pelvis hacia el pecho.', 'Baja sin balancear.'],
  }),
  ex({
    id: 'cable-crunch', es: 'Crunch en polea', en: 'Cable Crunch',
    cat: 'core', p: ['abs'], eq: ['cable'], mp: 'core_flexion', rest: 60,
    how: ['De rodillas frente a la polea alta con cuerda.', 'Flexiona el tronco llevando los codos a los muslos.', 'Vuelve controlando.'],
    tips: ['Flexiona la columna; no es una bisagra de cadera.'],
  }),
  ex({
    id: 'crunch', es: 'Encogimiento abdominal', en: 'Crunch',
    cat: 'core', p: ['abs'], eq: ['bodyweight'], mp: 'core_flexion', d: 'beginner', type: 'bodyweight_reps', rest: 45,
    how: ['Tumbado con rodillas flexionadas.', 'Eleva los hombros del suelo contrayendo el abdomen.', 'Baja despacio.'],
  }),
  ex({
    id: 'ab-wheel', es: 'Rueda abdominal', en: 'Ab Wheel Rollout',
    cat: 'core', p: ['abs'], s: ['lats', 'obliques'], eq: ['other'], mp: 'core_stability', d: 'advanced', type: 'bodyweight_reps', rest: 75,
    how: ['De rodillas con la rueda bajo los hombros.', 'Rueda hacia delante sin arquear la zona lumbar.', 'Vuelve contrayendo el abdomen.'],
  }),
  ex({
    id: 'pallof-press', es: 'Press Pallof', en: 'Pallof Press',
    cat: 'core', p: ['obliques'], s: ['abs'], eq: ['cable', 'band'], mp: 'rotation', d: 'beginner', rest: 45,
    how: ['De lado a la polea, agarre en el pecho.', 'Extiende los brazos resistiendo la rotación.', 'Vuelve al pecho.'],
  }),
  ex({
    id: 'russian-twist', es: 'Giro ruso', en: 'Russian Twist',
    cat: 'core', p: ['obliques'], s: ['abs'], eq: ['bodyweight', 'dumbbell'], mp: 'rotation', d: 'beginner', type: 'bodyweight_reps', rest: 45,
    how: ['Sentado con el torso inclinado y pies apoyados o elevados.', 'Gira el tronco a un lado y al otro.', 'Mantén la espalda larga.'],
  }),
  ex({
    id: 'dead-bug', es: 'Dead bug', en: 'Dead Bug', aka: ['Bicho muerto'],
    cat: 'core', p: ['abs'], s: ['obliques'], eq: ['bodyweight'], mp: 'core_stability', d: 'beginner', type: 'bodyweight_reps', rest: 45,
    how: ['Tumbado boca arriba, brazos y rodillas a 90°.', 'Extiende brazo y pierna contrarios sin despegar la zona lumbar.', 'Vuelve y alterna.'],
  }),

  // ---------------------------------------------------------------- Máquinas y unilaterales
  // Lo que más se usa en un gimnasio actual: máquinas guiadas y versiones a una mano o una pierna
  // (corrigen desequilibrios entre lados y permiten cargar sin depender del equilibrio).
  ex({
    id: 'incline-press-machine', es: 'Press inclinado en máquina', en: 'Incline Chest Press Machine', aka: ['Press inclinado máquina'],
    cat: 'chest', p: ['chest'], s: ['front_delts', 'triceps'], eq: ['machine'], mp: 'horizontal_push', d: 'beginner', rest: 120,
    how: ['Ajusta el asiento para que las asas queden a la altura de la parte alta del pecho.', 'Empuja hasta casi extender los codos sin despegar la espalda.', 'Vuelve despacio hasta notar estiramiento en el pectoral.'],
    tips: ['Mantén el pecho alto y las escápulas apoyadas durante toda la serie.'],
    errors: ['Asiento demasiado bajo, que convierte el ejercicio en un press de hombro.'],
  }),
  ex({
    id: 'chest-fly-dumbbell', es: 'Aperturas con mancuernas', en: 'Dumbbell Chest Fly',
    cat: 'chest', p: ['chest'], s: ['front_delts'], eq: ['dumbbell'], mp: 'isolation', rest: 90,
    how: ['Túmbate con las mancuernas sobre el pecho y los codos ligeramente flexionados.', 'Abre los brazos en arco hasta notar estiramiento en el pectoral.', 'Cierra el arco juntando las mancuernas sin doblar más los codos.'],
    tips: ['Piensa en abrazar un árbol: el ángulo del codo no cambia.'],
    errors: ['Bajar demasiado y forzar el hombro.'],
  }),
  ex({
    id: 'smith-bench-press', es: 'Press de banca en multipower', en: 'Smith Machine Bench Press', aka: ['Press en Smith', 'Press guiado'],
    cat: 'chest', p: ['chest'], s: ['front_delts', 'triceps'], eq: ['machine', 'barbell'], mp: 'horizontal_push', rest: 120,
    how: ['Coloca el banco para que la barra baje a la parte baja del pecho.', 'Desbloquea la barra girando las muñecas y bájala controlando.', 'Empuja hasta extender los codos y vuelve a bloquear al terminar.'],
    tips: ['La guía da estabilidad: úsala para apurar repeticiones con seguridad.'],
    errors: ['Banco mal colocado, que lleva la barra al cuello o al abdomen.'],
  }),
  ex({
    id: 'single-arm-lat-pulldown', es: 'Jalón a una mano en polea', en: 'Single-Arm Lat Pulldown', aka: ['Jalón unilateral'],
    cat: 'back', p: ['lats'], s: ['biceps', 'upper_back'], eq: ['cable'], mp: 'vertical_pull', rest: 75,
    how: ['Sujeta el agarre con una mano, con la polea por encima de la cabeza.', 'Tira llevando el codo hacia la cadera, sin girar el tronco.', 'Sube despacio hasta estirar el dorsal del todo.'],
    tips: ['Trabajar un lado cada vez ayuda a notar el dorsal y a igualar los dos lados.'],
    errors: ['Inclinar el cuerpo para ayudarte con el peso.'],
  }),
  ex({
    id: 'single-arm-row-machine', es: 'Remo a una mano en máquina', en: 'Single-Arm Machine Row', aka: ['Remo unilateral en máquina'],
    cat: 'back', p: ['upper_back', 'lats'], s: ['biceps', 'rear_delts'], eq: ['machine'], mp: 'horizontal_pull', d: 'beginner', rest: 75,
    how: ['Apoya el pecho en el respaldo y agarra el asa con una mano.', 'Tira llevando el codo atrás y pegado al cuerpo.', 'Vuelve hasta estirar el brazo sin despegar el pecho.'],
    tips: ['Junta el omóplato hacia la columna al final de cada repetición.'],
    errors: ['Girar el tronco para mover más peso.'],
  }),
  ex({
    id: 'single-arm-cable-row', es: 'Remo a una mano en polea', en: 'Single-Arm Cable Row',
    cat: 'back', p: ['lats', 'upper_back'], s: ['biceps', 'rear_delts'], eq: ['cable'], mp: 'horizontal_pull', rest: 75,
    how: ['De pie o sentado frente a la polea, agarra el asa con una mano.', 'Tira del codo hacia atrás y hacia la cadera.', 'Deja que el brazo vuelva adelante estirando el dorsal.'],
    tips: ['Un ligero giro al estirar permite un recorrido más largo.'],
    errors: ['Encoger el hombro hacia la oreja al tirar.'],
  }),
  ex({
    id: 'close-grip-pulldown', es: 'Jalón con agarre estrecho', en: 'Close-Grip Lat Pulldown', aka: ['Jalón con triángulo'],
    cat: 'back', p: ['lats'], s: ['biceps', 'upper_back'], eq: ['cable', 'machine'], mp: 'vertical_pull', rest: 90,
    how: ['Agarra el triángulo con las palmas enfrentadas.', 'Tira hacia la parte alta del pecho sacando pecho.', 'Sube controlando hasta estirar los brazos.'],
    tips: ['Lleva los codos hacia abajo y atrás, no solo hacia abajo.'],
    errors: ['Echarse muy atrás y convertirlo en un remo.'],
  }),
  ex({
    id: 'lateral-raise-machine', es: 'Elevación lateral en máquina', en: 'Machine Lateral Raise',
    cat: 'shoulders', p: ['side_delts'], s: ['traps'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Ajusta el asiento para que los hombros queden alineados con el eje de la máquina.', 'Sube los brazos hacia los lados hasta la altura de los hombros.', 'Baja despacio sin soltar la tensión.'],
    tips: ['Empuja con los codos, no con las manos.'],
    errors: ['Encoger los hombros al subir.'],
  }),
  ex({
    id: 'reverse-fly-cable', es: 'Pájaros en polea', en: 'Cable Reverse Fly', aka: ['Cruce de poleas inverso'],
    cat: 'shoulders', p: ['rear_delts'], s: ['upper_back'], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['Con las poleas a la altura del pecho, cruza los cables y agarra uno con cada mano.', 'Abre los brazos hacia atrás con los codos casi estirados.', 'Vuelve despacio hasta cruzar de nuevo.'],
    tips: ['Piensa en separar las manos lo más lejos posible, no en juntar los omóplatos.'],
    errors: ['Usar demasiado peso y tirar con la espalda.'],
  }),
  ex({
    id: 'single-arm-lateral-raise-cable', es: 'Elevación lateral a una mano en polea', en: 'Single-Arm Cable Lateral Raise',
    cat: 'shoulders', p: ['side_delts'], s: [], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['Con la polea baja, agarra el asa con la mano del lado contrario.', 'Eleva el brazo hacia el lado hasta la altura del hombro.', 'Baja despacio por delante del cuerpo.'],
    tips: ['La polea mantiene tensión abajo del todo, donde las mancuernas no la tienen.'],
    errors: ['Inclinarse hacia el lado contrario para subir más.'],
  }),
  ex({
    id: 'concentration-curl', es: 'Curl concentrado', en: 'Concentration Curl',
    cat: 'biceps', p: ['biceps'], s: [], eq: ['dumbbell'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Sentado, apoya el codo en la cara interna del muslo.', 'Sube la mancuerna hacia el hombro sin mover el codo.', 'Baja hasta estirar el brazo del todo.'],
    tips: ['Gira el meñique hacia arriba al final para apretar más el bíceps.'],
    errors: ['Balancear el cuerpo para subir el peso.'],
  }),
  ex({
    id: 'biceps-curl-machine', es: 'Curl de bíceps en máquina', en: 'Machine Biceps Curl',
    cat: 'biceps', p: ['biceps'], s: ['forearms'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Ajusta el asiento para que los codos queden alineados con el eje.', 'Sube las asas flexionando los codos.', 'Baja despacio hasta casi estirar.'],
    tips: ['Mantén los brazos apoyados en el cojín durante toda la serie.'],
    errors: ['Despegar los codos del apoyo.'],
  }),
  ex({
    id: 'single-arm-cable-curl', es: 'Curl a una mano en polea', en: 'Single-Arm Cable Curl',
    cat: 'biceps', p: ['biceps'], s: ['forearms'], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['De espaldas o de lado a la polea baja, agarra el asa con una mano.', 'Flexiona el codo hasta llevar la mano al hombro.', 'Baja controlando hasta estirar el brazo.'],
    tips: ['Con la polea por detrás del cuerpo trabajas el bíceps más estirado.'],
    errors: ['Adelantar el codo al subir.'],
  }),
  ex({
    id: 'triceps-extension-machine', es: 'Extensión de tríceps en máquina', en: 'Machine Triceps Extension', aka: ['Fondos en máquina'],
    cat: 'triceps', p: ['triceps'], s: [], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Ajusta el asiento para que los codos queden apoyados y alineados con el eje.', 'Extiende los codos empujando las asas.', 'Vuelve despacio hasta flexionar del todo.'],
    tips: ['Termina cada repetición con el codo totalmente estirado.'],
    errors: ['Levantar los hombros para empujar.'],
  }),
  ex({
    id: 'single-arm-triceps-pushdown', es: 'Extensión de tríceps a una mano en polea', en: 'Single-Arm Cable Pushdown',
    cat: 'triceps', p: ['triceps'], s: [], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['Agarra el asa con una mano y pega el codo al costado.', 'Extiende el brazo hacia abajo hasta estirarlo.', 'Sube despacio sin despegar el codo.'],
    tips: ['El codo es una bisagra: solo se mueve el antebrazo.'],
    errors: ['Separar el codo del cuerpo al bajar.'],
  }),
  ex({
    id: 'single-leg-press', es: 'Prensa a una pierna', en: 'Single-Leg Leg Press', aka: ['Prensa unilateral'],
    cat: 'legs', p: ['quads', 'glutes'], s: ['hamstrings', 'adductors'], eq: ['machine'], mp: 'squat', rest: 90,
    how: ['Apoya un pie en el centro de la plataforma y deja el otro en el suelo o apartado.', 'Baja flexionando la rodilla hacia el pecho sin despegar la zona lumbar.', 'Empuja con todo el pie hasta casi estirar la pierna.'],
    tips: ['Usa bastante menos peso que con dos piernas y busca el mismo recorrido en ambos lados.'],
    errors: ['Despegar la cadera del respaldo al bajar.'],
  }),
  ex({
    id: 'single-leg-extension', es: 'Extensión de cuádriceps a una pierna', en: 'Single-Leg Extension',
    cat: 'legs', p: ['quads'], s: [], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Ajusta el respaldo y el rodillo a la altura del tobillo.', 'Extiende una pierna hasta estirarla del todo.', 'Baja despacio sin soltar el peso de golpe.'],
    tips: ['Aguanta un segundo arriba para notar el cuádriceps.'],
    errors: ['Dar un tirón para subir el peso.'],
  }),
  ex({
    id: 'single-leg-curl', es: 'Curl femoral a una pierna', en: 'Single-Leg Hamstring Curl',
    cat: 'legs', p: ['hamstrings'], s: ['calves'], eq: ['machine'], mp: 'isolation', rest: 60,
    how: ['Colócate en la máquina con el rodillo sobre el talón de una pierna.', 'Flexiona la rodilla llevando el talón hacia el glúteo.', 'Vuelve despacio hasta casi estirar.'],
    tips: ['Mantén la cadera pegada al banco durante todo el recorrido.'],
    errors: ['Levantar la cadera para ayudarte.'],
  }),
  ex({
    id: 'pendulum-squat', es: 'Sentadilla péndulo', en: 'Pendulum Squat',
    cat: 'legs', p: ['quads'], s: ['glutes', 'adductors'], eq: ['machine'], mp: 'squat', rest: 120,
    how: ['Apoya la espalda y los hombros en los cojines con los pies en el centro de la plataforma.', 'Baja flexionando las rodillas todo lo que puedas manteniendo la espalda apoyada.', 'Sube empujando con todo el pie.'],
    tips: ['Es de las mejores máquinas para cuádriceps: aprovecha el recorrido profundo.'],
    errors: ['Despegar los talones al bajar.'],
  }),
  ex({
    id: 'hip-thrust-machine', es: 'Hip thrust en máquina', en: 'Machine Hip Thrust',
    cat: 'glutes', p: ['glutes'], s: ['hamstrings'], eq: ['machine'], mp: 'hinge', d: 'beginner', rest: 90,
    how: ['Apoya la parte alta de la espalda en el respaldo y ajusta el cinturón sobre la cadera.', 'Empuja la cadera hacia arriba hasta alinear rodillas, cadera y hombros.', 'Baja controlando sin apoyar del todo el peso.'],
    tips: ['Aprieta los glúteos un segundo arriba y mete la barbilla.'],
    errors: ['Arquear la zona lumbar en lugar de extender la cadera.'],
  }),
  ex({
    id: 'glute-kickback-machine', es: 'Patada de glúteo en máquina', en: 'Machine Glute Kickback',
    cat: 'glutes', p: ['glutes'], s: ['hamstrings'], eq: ['machine'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Apoya el pecho y los antebrazos y coloca un pie en la plataforma.', 'Empuja la pierna hacia atrás y arriba extendiendo la cadera.', 'Vuelve despacio sin perder tensión.'],
    tips: ['El movimiento sale de la cadera, no de la espalda.'],
    errors: ['Arquear la espalda para subir más.'],
  }),
  ex({
    id: 'single-leg-rdl', es: 'Peso muerto rumano a una pierna', en: 'Single-Leg Romanian Deadlift',
    cat: 'legs', p: ['hamstrings', 'glutes'], s: ['lower_back'], eq: ['dumbbell', 'kettlebell'], mp: 'hinge', rest: 90,
    how: ['De pie sobre una pierna con una mancuerna en la mano contraria.', 'Inclina el tronco llevando la otra pierna atrás, con la espalda recta.', 'Vuelve arriba apretando el glúteo de la pierna de apoyo.'],
    tips: ['Mantén la cadera mirando al suelo: no la abras hacia el lado.'],
    errors: ['Redondear la espalda para bajar más.'],
  }),
  ex({
    id: 'crunch-machine', es: 'Crunch en máquina', en: 'Machine Crunch',
    cat: 'core', p: ['abs'], s: ['obliques'], eq: ['machine'], mp: 'core_flexion', d: 'beginner', rest: 60,
    how: ['Siéntate con los pies bajo los rodillos y agarra las asas.', 'Enrolla el tronco acercando el pecho a la cadera.', 'Vuelve despacio sin dejar caer el peso.'],
    tips: ['Piensa en acercar las costillas a la pelvis, no en tirar con los brazos.'],
    errors: ['Tirar con los brazos en lugar de con el abdomen.'],
  }),
  // ---------------------------------------------------------------- Cardio
  ex({
    id: 'running', es: 'Carrera', en: 'Running', aka: ['Correr', 'Running'],
    cat: 'cardio', p: ['quads', 'calves'], s: ['hamstrings', 'glutes'], eq: ['bodyweight'], mp: 'locomotion', d: 'beginner', type: 'cardio', cardio: 'running',
    how: ['Calienta 5–10 minutos a ritmo suave.', 'Mantén una cadencia cómoda y una postura erguida.', 'Termina con unos minutos de vuelta a la calma.'],
  }),
  ex({
    id: 'treadmill-run', es: 'Cinta de correr', en: 'Treadmill',
    cat: 'cardio', p: ['quads', 'calves'], s: ['hamstrings', 'glutes'], eq: ['cardio_machine'], mp: 'locomotion', d: 'beginner', type: 'cardio', cardio: 'running',
    how: ['Empieza a velocidad baja.', 'Ajusta velocidad e inclinación según el objetivo.', 'Registra distancia e inclinación si las conoces.'],
  }),
  ex({
    id: 'walking', es: 'Caminata', en: 'Walking',
    cat: 'cardio', p: ['calves'], s: ['quads', 'glutes'], eq: ['bodyweight'], mp: 'locomotion', d: 'beginner', type: 'cardio', cardio: 'walking',
    how: ['Camina a paso ligero manteniendo una respiración cómoda.', 'Usa inclinación o terreno variado para aumentar la intensidad.'],
  }),
  ex({
    id: 'cycling', es: 'Bicicleta', en: 'Cycling', aka: ['Ciclismo', 'Bici estática'],
    cat: 'cardio', p: ['quads'], s: ['glutes', 'calves', 'hamstrings'], eq: ['cardio_machine', 'other'], mp: 'locomotion', d: 'beginner', type: 'cardio', cardio: 'cycling',
    how: ['Ajusta el sillín a la altura de la cadera.', 'Pedalea con una cadencia estable.', 'Varía la resistencia según el objetivo.'],
  }),
  ex({
    id: 'rowing-machine', es: 'Remoergómetro', en: 'Rowing Machine', aka: ['Remo'],
    cat: 'cardio', p: ['upper_back', 'quads'], s: ['lats', 'glutes', 'biceps', 'hamstrings'], eq: ['cardio_machine'], mp: 'locomotion', type: 'cardio', cardio: 'rowing',
    how: ['Empuja primero con las piernas.', 'Después inclina el torso y tira con los brazos.', 'Vuelve en orden inverso.'],
  }),
  ex({
    id: 'elliptical', es: 'Elíptica', en: 'Elliptical Trainer',
    cat: 'cardio', p: ['quads'], s: ['glutes', 'hamstrings', 'calves'], eq: ['cardio_machine'], mp: 'locomotion', d: 'beginner', type: 'cardio', cardio: 'elliptical',
    how: ['Sube a los pedales y sujeta las asas.', 'Mantén un ritmo constante.', 'Ajusta la resistencia de forma progresiva.'],
  }),
  ex({
    id: 'swimming', es: 'Natación', en: 'Swimming',
    cat: 'cardio', p: ['lats'], s: ['front_delts', 'triceps', 'abs'], eq: ['other'], mp: 'locomotion', type: 'cardio', cardio: 'swimming',
    how: ['Calienta con largos suaves.', 'Mantén una técnica estable al aumentar el ritmo.', 'Registra la distancia total en km.'],
  }),
  ex({
    id: 'jump-rope', es: 'Comba', en: 'Jump Rope', aka: ['Saltar a la comba'],
    cat: 'cardio', p: ['calves'], s: ['quads', 'forearms'], eq: ['other'], mp: 'locomotion', d: 'beginner', type: 'cardio', cardio: 'jump_rope',
    how: ['Salta sobre la parte anterior del pie con saltos bajos.', 'Gira la comba con las muñecas, no con los brazos.'],
  }),

  // ---------------------------------------------------------------- Movilidad
  ex({
    id: 'hip-flexor-stretch', es: 'Estiramiento de flexores de cadera', en: 'Half-kneeling Hip Flexor Stretch',
    cat: 'mobility', p: ['quads'], s: ['abs'], eq: ['bodyweight'], mp: 'mobility', d: 'beginner', type: 'duration', rest: 15,
    how: ['En posición de caballero con una rodilla en el suelo.', 'Retroversión pélvica y desplaza la cadera al frente.', 'Mantén 30–60 segundos por lado.'],
  }),
  ex({
    id: 'thoracic-rotation', es: 'Rotación torácica', en: 'Thoracic Rotation',
    cat: 'mobility', p: ['upper_back'], s: ['obliques'], eq: ['bodyweight'], mp: 'mobility', d: 'beginner', type: 'bodyweight_reps', rest: 15,
    how: ['En cuadrupedia, una mano detrás de la cabeza.', 'Gira el torso abriendo el codo hacia el techo.', 'Vuelve y repite.'],
  }),
  ex({
    id: 'deep-squat-hold', es: 'Sentadilla profunda mantenida', en: 'Deep Squat Hold',
    cat: 'mobility', p: ['adductors', 'glutes'], s: ['calves'], eq: ['bodyweight'], mp: 'mobility', d: 'beginner', type: 'duration', rest: 15,
    how: ['Baja a una sentadilla profunda con los talones apoyados.', 'Usa los codos para abrir las rodillas.', 'Respira con calma.'],
  }),
  ex({
    id: 'band-pull-apart', es: 'Aperturas con banda', en: 'Band Pull-apart',
    cat: 'mobility', p: ['rear_delts'], s: ['upper_back'], eq: ['band'], mp: 'horizontal_pull', d: 'beginner', type: 'bodyweight_reps', rest: 30,
    how: ['Sujeta una banda delante a la altura de los hombros.', 'Separa las manos hasta que la banda toque el pecho.', 'Vuelve con control.'],
  }),
  ex({
    id: 'cat-cow', es: 'Gato-camello', en: 'Cat-Cow',
    cat: 'mobility', p: ['lower_back'], s: ['abs'], eq: ['bodyweight'], mp: 'mobility', d: 'beginner', type: 'bodyweight_reps', rest: 15,
    how: ['En cuadrupedia.', 'Alterna entre redondear y extender la columna.', 'Coordina el movimiento con la respiración.'],
  }),
  ex({
    id: 'hamstring-stretch', es: 'Estiramiento de isquiotibiales', en: 'Hamstring Stretch',
    cat: 'mobility', p: ['hamstrings'], eq: ['bodyweight', 'band'], mp: 'mobility', d: 'beginner', type: 'duration', rest: 15,
    how: ['Tumbado boca arriba, eleva una pierna recta.', 'Usa una banda para acercarla sin redondear la espalda.', 'Mantén 30–60 segundos.'],
  }),
];
