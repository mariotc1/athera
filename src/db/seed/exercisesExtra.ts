import { ex, type LibraryExercise } from './exerciseDef';

/**
 * Ampliación de la biblioteca (versión 4): ejercicios habituales que faltaban, elegidos entre los
 * que tienen ilustración de técnica. Mismas reglas que la biblioteca base: ids estables, nombres
 * en español natural y músculos revisados a mano.
 */
export const EXTRA_EXERCISES: LibraryExercise[] = [
  // ---------------------------------------------------------------- Pecho
  ex({
    id: 'decline-bench-press-barbell', es: 'Press declinado con barra', en: 'Decline Barbell Bench Press', aka: ['Press declinado'],
    cat: 'chest', p: ['chest'], s: ['triceps', 'front_delts'], eq: ['barbell'], mp: 'horizontal_push', rest: 150,
    how: ['Túmbate en el banco declinado con las piernas bien sujetas.', 'Baja la barra con control hacia la parte baja del pecho.', 'Empuja hasta extender los codos.'],
    tips: ['Una declinación suave basta: más inclinación no añade estímulo y complica salir del banco.'],
    errors: ['Rebotar la barra en el pecho.', 'Hacerlo sin ayudante con cargas altas.'],
  }),
  ex({
    id: 'decline-press-dumbbell', es: 'Press declinado con mancuernas', en: 'Decline Dumbbell Bench Press',
    cat: 'chest', p: ['chest'], s: ['triceps', 'front_delts'], eq: ['dumbbell'], mp: 'horizontal_push', rest: 120,
    how: ['Túmbate en el banco declinado con una mancuerna en cada mano.', 'Empuja hasta que los brazos queden sobre el pecho.', 'Baja despacio hasta notar estiramiento.'],
    tips: ['Lleva las mancuernas al pecho antes de tumbarte para no forzar los hombros.'],
    errors: ['Abrir los codos a 90° del torso.'],
  }),
  ex({
    id: 'incline-fly-dumbbell', es: 'Aperturas inclinadas con mancuernas', en: 'Incline Dumbbell Fly',
    cat: 'chest', p: ['chest'], s: ['front_delts'], eq: ['dumbbell'], mp: 'isolation', rest: 90,
    how: ['Banco a 30°, mancuernas sobre el pecho con los codos ligeramente flexionados.', 'Abre los brazos en arco hasta notar estiramiento en el pectoral.', 'Cierra con el mismo arco, como si abrazaras un barril.'],
    tips: ['Mantén el ángulo del codo fijo: si lo flexionas, se convierte en un press.'],
    errors: ['Bajar demasiado y forzar la parte delantera del hombro.'],
  }),
  ex({
    id: 'dumbbell-pullover', es: 'Pullover con mancuerna', en: 'Straight-arm Dumbbell Pullover',
    cat: 'chest', p: ['chest', 'lats'], s: ['triceps'], eq: ['dumbbell'], mp: 'isolation', rest: 90,
    how: ['Túmbate en el banco sujetando una mancuerna con las dos manos sobre el pecho.', 'Lleva la mancuerna por detrás de la cabeza con los brazos casi rectos.', 'Vuelve en arco hasta la vertical del pecho.'],
    tips: ['Baja solo hasta donde el hombro lo permita sin arquear la zona lumbar.'],
    errors: ['Flexionar mucho los codos y convertirlo en una extensión de tríceps.'],
  }),
  ex({
    id: 'smith-incline-press', es: 'Press inclinado en multipower', en: 'Smith Machine Incline Bench Press', aka: ['Press inclinado en Smith'],
    cat: 'chest', p: ['chest'], s: ['front_delts', 'triceps'], eq: ['machine', 'barbell'], mp: 'horizontal_push', rest: 120,
    how: ['Coloca el banco a 30–45° bajo la barra guiada.', 'Desbloquea la barra y bájala hacia la parte alta del pecho.', 'Empuja hasta extender los codos y vuelve a bloquear al terminar.'],
    tips: ['Ajusta la posición del banco para que la barra caiga a la altura de las clavículas.'],
    errors: ['Colocar el banco tan atrás que la barra baja hacia el cuello.'],
  }),

  // ---------------------------------------------------------------- Espalda
  ex({
    id: 't-bar-row', es: 'Remo en T', en: 'T-Bar Row', aka: ['Remo en punta'],
    cat: 'back', p: ['upper_back', 'lats'], s: ['rear_delts', 'biceps'], eq: ['barbell', 'machine'], mp: 'horizontal_pull', rest: 120,
    how: ['Colócate sobre la barra con la cadera flexionada y la espalda neutra.', 'Tira del agarre hacia el abdomen llevando los codos atrás.', 'Baja con control sin perder la postura.'],
    tips: ['El torso fijo: si se levanta en cada repetición, sobra peso.'],
    errors: ['Redondear la zona lumbar.'],
  }),
  ex({
    id: 'reverse-grip-barbell-row', es: 'Remo supino con barra', en: 'Reverse-grip Barbell Row', aka: ['Remo Yates'],
    cat: 'back', p: ['lats', 'upper_back'], s: ['biceps', 'rear_delts'], eq: ['barbell'], mp: 'horizontal_pull', rest: 120,
    how: ['Agarra la barra con las palmas hacia arriba, a la anchura de los hombros.', 'Inclina el torso unos 30–45° con la espalda neutra.', 'Tira de la barra hacia el ombligo y baja con control.'],
    tips: ['El agarre supino lleva los codos pegados y enfatiza el dorsal.'],
    errors: ['Usar impulso de cadera para subir la barra.'],
  }),
  ex({
    id: 'underhand-pulldown', es: 'Jalón supino', en: 'Underhand Lat Pulldown', aka: ['Jalón con agarre supino'],
    cat: 'back', p: ['lats'], s: ['biceps', 'upper_back'], eq: ['cable', 'machine'], mp: 'vertical_pull', rest: 90,
    how: ['Agarra la barra con las palmas hacia ti, a la anchura de los hombros.', 'Tira llevando los codos hacia las costillas hasta la parte alta del pecho.', 'Sube controlando hasta estirar los brazos.'],
    tips: ['Piensa en bajar los codos, no en tirar con las manos.'],
    errors: ['Echarse muy atrás y convertirlo en un remo.'],
  }),
  ex({
    id: 'good-morning', es: 'Buenos días con barra', en: 'Barbell Good Morning',
    cat: 'back', p: ['hamstrings', 'lower_back'], s: ['glutes'], eq: ['barbell'], mp: 'hinge', d: 'advanced', rest: 120,
    how: ['Barra sobre los trapecios, pies a la anchura de la cadera y rodillas algo flexionadas.', 'Lleva la cadera atrás inclinando el torso con la espalda neutra.', 'Vuelve arriba empujando la cadera hacia delante.'],
    tips: ['Empieza con poco peso: es un ejercicio de técnica antes que de carga.'],
    errors: ['Redondear la espalda al bajar.', 'Bajar más de lo que permiten los isquiotibiales.'],
  }),
  ex({
    id: 'dumbbell-deadlift', es: 'Peso muerto con mancuernas', en: 'Dumbbell Deadlift',
    cat: 'back', p: ['glutes', 'hamstrings'], s: ['lower_back', 'quads', 'traps'], eq: ['dumbbell'], mp: 'hinge', d: 'beginner', rest: 120,
    how: ['Mancuernas a los lados de los pies, cadera atrás y espalda neutra.', 'Empuja el suelo y extiende cadera y rodillas a la vez.', 'Baja llevando la cadera atrás con las mancuernas pegadas a las piernas.'],
    tips: ['Buen paso previo al peso muerto con barra.'],
    errors: ['Tirar con los brazos en lugar de empujar con las piernas.'],
  }),
  ex({
    id: 'superman', es: 'Superman', en: 'Superman',
    cat: 'back', p: ['lower_back'], s: ['glutes', 'upper_back'], eq: ['bodyweight'], mp: 'core_stability', d: 'beginner', type: 'bodyweight_reps', rest: 45,
    how: ['Túmbate boca abajo con los brazos estirados al frente.', 'Eleva a la vez brazos, pecho y piernas unos centímetros.', 'Mantén un segundo arriba y baja despacio.'],
    tips: ['Mira al suelo para no forzar el cuello.'],
    errors: ['Subir con impulso y arquear de más la zona lumbar.'],
  }),

  // ---------------------------------------------------------------- Hombros
  ex({
    id: 'arnold-press', es: 'Press Arnold', en: 'Arnold Press',
    cat: 'shoulders', p: ['front_delts'], s: ['side_delts', 'triceps'], eq: ['dumbbell'], mp: 'vertical_push', rest: 90,
    how: ['Sentado, mancuernas delante de la cara con las palmas hacia ti.', 'Empuja hacia arriba girando las palmas hasta que miren al frente.', 'Baja deshaciendo el giro.'],
    tips: ['El giro amplía el recorrido del deltoides anterior; no hace falta mucho peso.'],
    errors: ['Arquear la espalda para empujar.'],
  }),
  ex({
    id: 'seated-barbell-press', es: 'Press militar sentado con barra', en: 'Seated Barbell Shoulder Press',
    cat: 'shoulders', p: ['front_delts'], s: ['side_delts', 'triceps'], eq: ['barbell'], mp: 'vertical_push', rest: 120,
    how: ['Sentado con la espalda apoyada, barra a la altura de las clavículas.', 'Empuja hacia arriba hasta extender los codos.', 'Baja con control hasta la barbilla.'],
    tips: ['Aprieta abdomen y glúteos para no arquear la espalda.'],
    errors: ['Bajar la barra por detrás de la nuca.'],
  }),
  ex({
    id: 'upright-row-barbell', es: 'Remo al mentón con barra', en: 'Barbell Upright Row',
    cat: 'shoulders', p: ['side_delts', 'traps'], s: ['front_delts', 'biceps'], eq: ['barbell'], mp: 'vertical_pull', rest: 90,
    how: ['De pie, barra delante de los muslos con agarre algo más ancho que los hombros.', 'Sube la barra pegada al cuerpo llevando los codos hacia fuera.', 'Para cuando los codos lleguen a la altura de los hombros y baja con control.'],
    tips: ['Un agarre ancho y no subir por encima de los hombros es más amable con la articulación.'],
    errors: ['Agarre muy estrecho y subir hasta la barbilla.'],
  }),
  ex({
    id: 'barbell-shrug', es: 'Encogimientos con barra', en: 'Barbell Shrug',
    cat: 'back', p: ['traps'], s: ['forearms'], eq: ['barbell'], mp: 'isolation', d: 'beginner', rest: 90,
    how: ['De pie, barra delante de los muslos con los brazos estirados.', 'Sube los hombros hacia las orejas.', 'Mantén un segundo y baja despacio.'],
    tips: ['Sube en vertical; no hace falta rotar los hombros.'],
    errors: ['Flexionar los codos para ayudarse.'],
  }),
  ex({
    id: 'cable-front-raise', es: 'Elevación frontal en polea', en: 'Cable Front Raise',
    cat: 'shoulders', p: ['front_delts'], s: ['side_delts'], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['De espaldas a la polea baja, agarre entre las piernas.', 'Eleva el brazo al frente hasta la altura de los hombros.', 'Baja con control resistiendo el cable.'],
    tips: ['La polea mantiene la tensión abajo, donde la mancuerna no la tiene.'],
    errors: ['Balancear el torso para subir.'],
  }),
  ex({
    id: 'bent-over-cable-raise', es: 'Pájaros en polea', en: 'Bent-over Cable Lateral Raise',
    cat: 'shoulders', p: ['rear_delts'], s: ['upper_back'], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['Inclina el torso casi paralelo al suelo junto a la polea baja.', 'Abre el brazo hacia fuera y atrás con el codo ligeramente flexionado.', 'Vuelve despacio cruzando por delante del cuerpo.'],
    tips: ['Piensa en llevar la mano lejos, no hacia arriba.'],
    errors: ['Juntar las escápulas y convertirlo en un remo.'],
  }),

  // ---------------------------------------------------------------- Bíceps
  ex({
    id: 'ez-bar-curl', es: 'Curl con barra Z', en: 'EZ-bar Curl', aka: ['Curl con barra EZ'],
    cat: 'biceps', p: ['biceps'], s: ['forearms'], eq: ['barbell'], mp: 'isolation', d: 'beginner', rest: 75,
    how: ['De pie, agarra la barra Z por las curvas interiores.', 'Flexiona los codos sin moverlos de los costados.', 'Baja hasta casi estirar los brazos.'],
    tips: ['La barra Z reduce la tensión en las muñecas frente a la recta.'],
    errors: ['Balancear el cuerpo para subir.'],
  }),
  ex({
    id: 'spider-curl', es: 'Curl araña', en: 'Spider Curl',
    cat: 'biceps', p: ['biceps'], s: ['forearms'], eq: ['barbell', 'dumbbell'], mp: 'isolation', rest: 60,
    how: ['Túmbate boca abajo en un banco inclinado con los brazos colgando.', 'Flexiona los codos subiendo la barra sin mover los brazos.', 'Baja despacio hasta estirar.'],
    tips: ['Sin apoyo para hacer trampa: el bíceps trabaja aislado de principio a fin.'],
    errors: ['Mover los hombros hacia delante al subir.'],
  }),
  ex({
    id: 'zottman-curl', es: 'Curl Zottman', en: 'Zottman Curl',
    cat: 'biceps', p: ['biceps', 'forearms'], eq: ['dumbbell'], mp: 'isolation', rest: 60,
    how: ['Sube las mancuernas con las palmas hacia arriba.', 'Arriba, gira las palmas hacia abajo.', 'Baja despacio con agarre prono y vuelve a girar abajo.'],
    tips: ['La bajada en prono trabaja el braquiorradial y el antebrazo.'],
    errors: ['Bajar rápido y perder la parte excéntrica.'],
  }),
  ex({
    id: 'reverse-curl-dumbbell', es: 'Curl invertido con mancuernas', en: 'Reverse Dumbbell Curl', aka: ['Curl prono'],
    cat: 'biceps', p: ['forearms'], s: ['biceps'], eq: ['dumbbell'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['De pie, mancuernas con las palmas hacia abajo.', 'Flexiona los codos manteniendo las muñecas rectas.', 'Baja con control.'],
    tips: ['Usa menos peso que en el curl normal: el antebrazo es el que limita.'],
    errors: ['Doblar las muñecas al subir.'],
  }),
  ex({
    id: 'rope-hammer-curl', es: 'Curl martillo con cuerda', en: 'Cable Rope Hammer Curl',
    cat: 'biceps', p: ['biceps', 'forearms'], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['De pie frente a la polea baja con la cuerda y las palmas enfrentadas.', 'Flexiona los codos pegados al cuerpo.', 'Baja controlando hasta estirar.'],
    tips: ['La polea mantiene la tensión en todo el recorrido.'],
    errors: ['Adelantar los codos al subir.'],
  }),
  ex({
    id: 'cable-preacher-curl', es: 'Curl predicador en polea', en: 'Cable Preacher Curl',
    cat: 'biceps', p: ['biceps'], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['Coloca el banco predicador delante de la polea baja.', 'Con los brazos apoyados, flexiona los codos.', 'Baja hasta casi estirar sin perder tensión.'],
    tips: ['Abajo el cable sigue tirando: es donde el predicador con barra se queda flojo.'],
    errors: ['Despegar los codos del apoyo.'],
  }),

  // ---------------------------------------------------------------- Tríceps
  ex({
    id: 'rope-pushdown', es: 'Extensión de tríceps con cuerda', en: 'Rope Triceps Pushdown', aka: ['Jalón de tríceps con cuerda'],
    cat: 'triceps', p: ['triceps'], eq: ['cable'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['De pie frente a la polea alta con la cuerda.', 'Extiende los codos y separa los extremos de la cuerda abajo.', 'Sube controlando hasta los 90°.'],
    tips: ['Codos quietos a los costados durante toda la serie.'],
    errors: ['Inclinarse sobre la cuerda para empujar con el cuerpo.'],
  }),
  ex({
    id: 'reverse-grip-pushdown', es: 'Extensión de tríceps con agarre supino', en: 'Reverse-grip Triceps Pushdown',
    cat: 'triceps', p: ['triceps'], s: ['forearms'], eq: ['cable'], mp: 'isolation', rest: 60,
    how: ['Agarra la barra de la polea alta con las palmas hacia arriba.', 'Extiende los codos hasta estirar los brazos.', 'Sube controlando sin separar los codos.'],
    tips: ['Usa menos peso que en el agarre normal.'],
    errors: ['Doblar las muñecas.'],
  }),
  ex({
    id: 'lying-triceps-extension-dumbbell', es: 'Extensión de tríceps tumbado con mancuernas', en: 'Lying Dumbbell Triceps Extension',
    cat: 'triceps', p: ['triceps'], eq: ['dumbbell'], mp: 'isolation', rest: 75,
    how: ['Tumbado en un banco, mancuernas sobre el pecho con las palmas enfrentadas.', 'Flexiona los codos bajando las mancuernas junto a la cabeza.', 'Extiende de nuevo sin mover los brazos.'],
    tips: ['Las mancuernas permiten un agarre neutro, más cómodo para los codos que la barra.'],
    errors: ['Abrir los codos hacia fuera.'],
  }),
  ex({
    id: 'overhead-triceps-extension-dumbbell', es: 'Extensión de tríceps sobre la cabeza con mancuerna', en: 'Seated Overhead Dumbbell Triceps Extension', aka: ['Copa de tríceps'],
    cat: 'triceps', p: ['triceps'], eq: ['dumbbell'], mp: 'isolation', d: 'beginner', rest: 75,
    how: ['Sentado, sujeta una mancuerna con las dos manos sobre la cabeza.', 'Bájala por detrás de la cabeza flexionando los codos.', 'Extiende hasta arriba sin mover los brazos.'],
    tips: ['El estiramiento sobre la cabeza trabaja bien la cabeza larga del tríceps.'],
    errors: ['Arquear la espalda al subir.'],
  }),
  ex({
    id: 'close-grip-push-up', es: 'Flexiones cerradas', en: 'Close-grip Push-up', aka: ['Flexiones diamante'],
    cat: 'triceps', p: ['triceps'], s: ['chest', 'front_delts'], eq: ['bodyweight'], mp: 'horizontal_push', type: 'bodyweight_reps', rest: 60,
    how: ['En posición de flexión con las manos juntas bajo el pecho.', 'Baja con los codos pegados al cuerpo.', 'Empuja hasta extender los brazos.'],
    tips: ['Si es muy duro, apoya las rodillas.'],
    errors: ['Hundir la cadera.'],
  }),

  // ---------------------------------------------------------------- Pierna
  ex({
    id: 'smith-squat', es: 'Sentadilla en multipower', en: 'Smith Machine Squat', aka: ['Sentadilla en Smith'],
    cat: 'legs', p: ['quads', 'glutes'], s: ['adductors'], eq: ['machine', 'barbell'], mp: 'squat', d: 'beginner', rest: 120,
    how: ['Barra guiada sobre los trapecios, pies algo adelantados.', 'Baja flexionando cadera y rodillas hasta al menos paralelo.', 'Sube empujando el suelo.'],
    tips: ['Adelantar los pies permite bajar con el torso más vertical.'],
    errors: ['Despegar los talones.'],
  }),
  ex({
    id: 'dumbbell-squat', es: 'Sentadilla con mancuernas', en: 'Dumbbell Squat',
    cat: 'legs', p: ['quads', 'glutes'], s: ['adductors'], eq: ['dumbbell'], mp: 'squat', d: 'beginner', rest: 90,
    how: ['De pie con una mancuerna en cada mano a los costados.', 'Baja llevando la cadera atrás y abajo con el pecho alto.', 'Sube empujando el suelo con todo el pie.'],
    tips: ['Buena opción si no hay rack o para aprender el patrón.'],
    errors: ['Juntar las rodillas al subir.'],
  }),
  ex({
    id: 'reverse-lunge-dumbbell', es: 'Zancada hacia atrás con mancuernas', en: 'Dumbbell Reverse Lunge',
    cat: 'legs', p: ['quads', 'glutes'], s: ['hamstrings', 'adductors'], eq: ['dumbbell'], mp: 'lunge', rest: 90,
    how: ['De pie con mancuernas a los lados.', 'Da un paso largo atrás y baja hasta que la rodilla casi toque el suelo.', 'Vuelve empujando con la pierna delantera.'],
    tips: ['Más amable con las rodillas que la zancada hacia delante.'],
    errors: ['Dejar caer el torso hacia delante.'],
  }),
  ex({
    id: 'dumbbell-lunge', es: 'Zancada con mancuernas', en: 'Dumbbell Lunge',
    cat: 'legs', p: ['quads', 'glutes'], s: ['hamstrings'], eq: ['dumbbell'], mp: 'lunge', rest: 90,
    how: ['De pie con mancuernas a los lados.', 'Da un paso al frente y baja hasta que ambas rodillas formen unos 90°.', 'Empuja con la pierna delantera para volver.'],
    tips: ['Un paso largo carga más el glúteo; uno corto, el cuádriceps.'],
    errors: ['Dejar que la rodilla delantera se vaya hacia dentro.'],
  }),
  ex({
    id: 'sumo-squat-dumbbell', es: 'Sentadilla sumo con mancuerna', en: 'Dumbbell Sumo Squat', aka: ['Sentadilla plié'],
    cat: 'legs', p: ['adductors', 'glutes', 'quads'], eq: ['dumbbell', 'kettlebell'], mp: 'squat', d: 'beginner', rest: 90,
    how: ['Pies muy abiertos con las puntas hacia fuera, mancuerna colgando entre las piernas.', 'Baja con el torso vertical llevando las rodillas en la dirección de los pies.', 'Sube apretando los glúteos.'],
    tips: ['La postura abierta carga más los aductores.'],
    errors: ['Inclinar el torso hacia delante.'],
  }),
  ex({
    id: 'box-squat', es: 'Sentadilla a banco', en: 'Barbell Box Squat',
    cat: 'legs', p: ['quads', 'glutes'], s: ['hamstrings', 'lower_back'], eq: ['barbell'], mp: 'squat', rest: 150,
    how: ['Barra sobre los trapecios con un banco detrás.', 'Baja hasta rozar el banco con control, sin dejarte caer.', 'Sube empujando el suelo.'],
    tips: ['El banco marca siempre la misma profundidad: útil para aprender a bajar.'],
    errors: ['Sentarse del todo y relajar el tronco.'],
  }),
  ex({
    id: 'standing-leg-curl', es: 'Curl femoral de pie', en: 'Standing Leg Curl',
    cat: 'legs', p: ['hamstrings'], s: ['calves'], eq: ['machine'], mp: 'isolation', rest: 60,
    how: ['De pie en la máquina con el rodillo sobre el talón.', 'Flexiona la rodilla llevando el talón al glúteo.', 'Baja despacio sin dejar caer el peso.'],
    tips: ['Una pierna cada vez permite corregir diferencias entre lados.'],
    errors: ['Mover la cadera para ayudar.'],
  }),

  // ---------------------------------------------------------------- Gemelos
  ex({
    id: 'barbell-calf-raise', es: 'Elevación de talones con barra', en: 'Standing Barbell Calf Raise',
    cat: 'calves', p: ['calves'], eq: ['barbell'], mp: 'isolation', rest: 60,
    how: ['Barra sobre los trapecios, puntas de los pies sobre un disco o escalón.', 'Sube los talones todo lo posible.', 'Baja despacio hasta notar estiramiento.'],
    tips: ['Una pausa arriba y otra abajo quitan el rebote.'],
    errors: ['Rebotar abajo.'],
  }),
  ex({
    id: 'dumbbell-calf-raise', es: 'Elevación de talones con mancuerna', en: 'Standing Dumbbell Calf Raise',
    cat: 'calves', p: ['calves'], eq: ['dumbbell'], mp: 'isolation', d: 'beginner', rest: 60,
    how: ['Sobre un escalón con una mancuerna en la mano del mismo lado.', 'Sube el talón todo lo posible a una pierna.', 'Baja despacio por debajo del escalón.'],
    tips: ['Agárrate a algo con la mano libre para centrarte en el gemelo.'],
    errors: ['Recortar el recorrido.'],
  }),
  ex({
    id: 'donkey-calf-raise', es: 'Elevación de talones tipo burro', en: 'Donkey Calf Raise',
    cat: 'calves', p: ['calves'], eq: ['bodyweight', 'machine'], mp: 'isolation', rest: 60,
    how: ['Inclina el torso apoyando las manos, con las puntas de los pies en un escalón.', 'Sube los talones con las rodillas casi estiradas.', 'Baja hasta notar estiramiento.'],
    tips: ['La cadera flexionada estira más el gemelo.'],
    errors: ['Flexionar las rodillas para ayudarse.'],
  }),

  // ---------------------------------------------------------------- Core
  ex({
    id: 'bench-leg-raise', es: 'Elevación de piernas en banco', en: 'Flat Bench Leg Raise',
    cat: 'core', p: ['abs'], eq: ['bodyweight'], mp: 'core_flexion', d: 'beginner', type: 'bodyweight_reps', rest: 45,
    how: ['Túmbate en un banco agarrándote por detrás de la cabeza.', 'Sube las piernas casi rectas hasta la vertical.', 'Baja despacio sin tocar el banco.'],
    tips: ['Si notas la zona lumbar, flexiona un poco las rodillas.'],
    errors: ['Arquear la espalda al bajar.'],
  }),
  ex({
    id: 'bicycle-crunch', es: 'Bicicleta abdominal', en: 'Bicycle Crunch', aka: ['Air bike'],
    cat: 'core', p: ['abs', 'obliques'], eq: ['bodyweight'], mp: 'rotation', d: 'beginner', type: 'bodyweight_reps', rest: 45,
    how: ['Boca arriba con las manos junto a la cabeza y las piernas elevadas.', 'Acerca un codo a la rodilla contraria mientras estiras la otra pierna.', 'Alterna con un ritmo controlado.'],
    tips: ['Despacio trabaja más que rápido.'],
    errors: ['Tirar del cuello con las manos.'],
  }),
  ex({
    id: 'cross-body-crunch', es: 'Crunch cruzado', en: 'Cross-body Crunch',
    cat: 'core', p: ['obliques'], s: ['abs'], eq: ['bodyweight'], mp: 'rotation', d: 'beginner', type: 'bodyweight_reps', rest: 45,
    how: ['Boca arriba con las rodillas flexionadas.', 'Eleva el hombro llevando el codo hacia la rodilla contraria.', 'Baja y cambia de lado.'],
    tips: ['El giro sale del tronco, no del codo.'],
    errors: ['Tirar de la cabeza.'],
  }),
  ex({
    id: 'decline-crunch', es: 'Crunch declinado', en: 'Decline Crunch',
    cat: 'core', p: ['abs'], eq: ['bodyweight'], mp: 'core_flexion', type: 'bodyweight_reps', rest: 45,
    how: ['Túmbate en el banco declinado con los pies sujetos.', 'Enrolla el tronco hasta despegar la espalda del banco.', 'Baja despacio sin apoyar del todo.'],
    tips: ['Sujeta un disco contra el pecho para progresar.'],
    errors: ['Subir con impulso desde la cadera.'],
  }),
  ex({
    id: 'dumbbell-side-bend', es: 'Inclinación lateral con mancuerna', en: 'Dumbbell Side Bend',
    cat: 'core', p: ['obliques'], s: ['lower_back'], eq: ['dumbbell'], mp: 'core_stability', d: 'beginner', type: 'weight_reps', rest: 45,
    how: ['De pie con una mancuerna en una mano.', 'Inclínate hacia el lado de la mancuerna sin girar el torso.', 'Vuelve a la vertical con el oblicuo contrario.'],
    tips: ['Haz todas las repeticiones de un lado antes de cambiar.'],
    errors: ['Inclinarse hacia delante o atrás.'],
  }),
  ex({
    id: 'reverse-crunch', es: 'Crunch inverso', en: 'Reverse Crunch', aka: ['Elevación de cadera'],
    cat: 'core', p: ['abs'], eq: ['bodyweight'], mp: 'core_flexion', d: 'beginner', type: 'bodyweight_reps', rest: 45,
    how: ['Boca arriba con las rodillas flexionadas y los pies en el aire.', 'Enrolla la pelvis despegando la cadera del suelo.', 'Baja despacio vértebra a vértebra.'],
    tips: ['Piensa en llevar las rodillas al pecho, no las piernas arriba.'],
    errors: ['Balancear las piernas para coger impulso.'],
  }),
  ex({
    id: 'flutter-kicks', es: 'Patadas alternas', en: 'Flutter Kicks',
    cat: 'core', p: ['abs'], s: ['quads'], eq: ['bodyweight'], mp: 'core_stability', d: 'beginner', type: 'duration', rest: 45,
    how: ['Boca arriba con las piernas estiradas a pocos centímetros del suelo.', 'Sube y baja las piernas alternando con movimientos cortos.', 'Mantén la zona lumbar pegada al suelo.'],
    tips: ['Las manos bajo los glúteos ayudan a proteger la zona lumbar.'],
    errors: ['Despegar la zona lumbar del suelo.'],
  }),
];
