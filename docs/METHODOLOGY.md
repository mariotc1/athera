# Metodología de cálculo

Todas las cifras de ATHÉRA se calculan a partir de datos registrados por el usuario. Las funciones
son puras y están en `src/domain/` con sus tests.

## Series

- Solo cuentan las series **completadas**.
- Tipos: calentamiento, efectiva (trabajo), drop set, al fallo.
- **Las series de calentamiento nunca cuentan** como series de trabajo ni suman volumen.

### Sugerencias al registrar (`setSuggestion.ts`)

Las series de un entreno nuevo empiezan vacías. Cada campo vacío muestra en gris una sugerencia:

1. la serie anterior del mismo tipo en el entreno actual (si acabas de subir a 62,5 kg, manda eso);
2. si no hay, la serie equivalente de la última vez (misma posición y tipo, o la última de ese tipo).

Los calentamientos solo se sugieren a partir de calentamientos. La sugerencia solo se guarda si el
usuario completa la serie sin escribir; escribir la sustituye. Antes se precargaban los valores y se
propagaban al teclear, lo que copiaba cifras intermedias (el «6» de «60») a las series siguientes y
no distinguía lo introducido de lo heredado.

## Volumen (`workoutMetrics.ts`)

Volumen = Σ peso (kg) × repeticiones de las series de trabajo, **solo** en ejercicios de peso y
repeticiones. El cardio (distancia, tiempo) nunca se suma al volumen de fuerza.

## 1RM estimado

Fórmula de Epley: `peso × (1 + reps / 30)`, únicamente con series de 1 a 12 repeticiones. Se
muestra siempre como **estimado** (línea discontinua en las gráficas) y nunca como máximo real.

## Series efectivas (`analytics.ts`, configurable)

| Serie | Clasificación |
| --- | --- |
| Calentamiento | No cuenta |
| Al fallo | Efectiva |
| RIR ≤ umbral (por defecto 3) | Efectiva |
| RIR > umbral | De trabajo, no efectiva |
| Sin RIR registrado | Esfuerzo desconocido: cuenta o no según la preferencia |

## Atribución muscular

Principal = 1 serie; secundario = factor configurable (0,5 por defecto). A nivel de grupo
(p. ej. «Espalda») cada serie cuenta una sola vez aunque implique varios músculos del grupo.

## Frecuencia

Sesiones en las que el músculo fue **principal** con al menos una serie de trabajo.

## Récords (`records.ts`)

Peso máximo, más repeticiones con el mismo peso exacto, 1RM estimado y volumen en sesión. Para
evitar falsos récords: solo series de trabajo, nunca la primera vez que se realiza un ejercicio, y
«más repeticiones» exige haber usado antes ese mismo peso. Se recalculan cronológicamente tras
borrar o importar.

## Recuperación (`recovery.ts`)

No existe una regla universal de 48 h. Ventana orientativa entre estímulos exigentes:

```
base (36 h pequeño · 48 h mediano · 60 h grande)
× factor de series (0,75 – 1,3)
× factor de RIR (1,15 si RIR ≤ 1 · 0,85 si RIR ≥ 4)
× factor de energía (1,2 si 1/5 · 1,1 si 2/5)
× multiplicador del usuario
```

Se comunica como estimación (ver «Estado del cuerpo»), nunca como músculo «recuperado».

### Carga y recuperación por músculo (`coach/recoveryEstimates.ts`)

Lo que usan el mapa del cuerpo, Atlas, el coach, el plan y las tarjetas para compartir. Cada sesión
deja una **dosis** en cada músculo y abre una **ventana de recuperación**:

```
dosis de una serie = papel del músculo (principal 1 · secundario 0,5 configurable) × esfuerzo
esfuerzo con RIR  = al fallo 1,2 · RIR ≤ 1 1,15 · RIR 2-3 1 · RIR 4 0,75 · RIR ≥ 5 0,5 (drop ×0,7)
esfuerzo sin RIR  = la serie frente a tu mejor marca de ese ejercicio en 120 días
                    (1RM estimado de Epley con peso; repeticiones sin peso):
                    ≥ 95 % 1,15 · ≥ 85 % 1 · ≥ 72 % 0,8 · menos 0,55
ventana (h)       = 36 pequeño · 48 mediano · 60 grande
                    × (0,7 + 0,085 × dosis, entre 0,8 y 1,4) × energía (1,2 si 1/5 · 1,1 si 2/5)
                    × multiplicador de los ajustes (× 0,6 si la dosis es pequeña)
```

- Niveles según la dosis y la parte de la ventana que ha pasado:
  - dosis ≥ 3,5 (sesión dura): **muy cargado** el primer 40 %, **cargado** hasta el 75 %, **casi listo** hasta el final;
  - dosis 2,2–3,5: **cargado** hasta el 55 %, después **casi listo**;
  - dosis 1,5–2,2: **casi listo** durante una ventana más corta;
  - menos de 1,5 (una serie suelta): no tiñe el músculo.
- Si vuelves a cargar un músculo antes de terminar su ventana, lo que le quedaba se suma a la nueva
  dosis (y la ventana crece).
- Ejemplos: una sesión de espalda de cinco ejercicios queda muy cargada todo el día, cargada el
  segundo y casi lista el tercero (≈ 75 h). Seis series de curl femoral apretando las últimas: muy
  cargado al terminar y listo en ≈ 70 h. Tres series de extensión de cuádriceps con una cerca de tu
  máximo: cargado. 15 dominadas sueltas, aunque sean tu récord: nada.
- Medir el esfuerzo con tu propia mejor marca evita dos errores: que una serie ligera de
  aproximación cuente como una serie dura y que el peso de otra persona sirva de referencia.
- La ficha de cada músculo dice qué sesión lo cargó, con qué ejercicios y si fue principal o
  secundario, y su volumen de los últimos 7 días frente a un rango orientativo (6–14 series en
  músculos pequeños, 10–20 en medianos y grandes).

## Una sola regla de conflicto (`bodyStatus.sessionConflicts`)

Una sesión planificada entra en conflicto con un músculo si le pide al menos 3 series ponderadas y
el músculo no habrá terminado su descanso a la hora de entrenar (ahora si es hoy, o las 17:00 de ese
día). La usan Atlas en el inicio, el aviso del coach, la agenda del plan y el detalle de sesión, así
nunca se contradicen. Antes de un entreno libre se muestran los grupos listos y los que descansan.

## Conflictos de calendario (`scheduling.ts`)

Al mover una sesión se evalúa cada fecha candidata: fecha pasada, día ocupado, solapamiento de
grupos con series relevantes (≥ 3) dentro de la ventana estimada y concentración de 3+ días
seguidos. Se sugieren las dos mejores fechas sin avisos.

## Cómo programa Atlas (`planner/programming.ts`, `planner/engine.ts`)

Determinista y explicable: las mismas respuestas dan el mismo plan, y cada decisión sale de una
regla escrita aquí.

### Estructura de la semana

Candidatos por días de fuerza: cuerpo completo, torso / pierna, empuje / tirón / pierna y, con 5
días, rutina dividida por grupos. Se asignan a las combinaciones de días más espaciadas y se
puntúan (base 100):

| Penaliza | Recompensa |
| --- | --- |
| Grupo sin trabajo en la semana (−20; −4 brazos y gemelos; −40 prioritario) | Grupo 2+ veces/semana (+5, +12 prioritario) |
| Prioritario solo 1 vez (−10) | Volumen semanal en rango (+2 por grupo) |
| Volumen por debajo del rango (−6; −12 prioritario) | Descansos repartidos (+6) |
| Volumen por encima del rango (−4) | Principiante con ≤3 días en cuerpo completo (+25) |
| Mismo grupo exigido dos días seguidos (−8 / −18) | Principiante con 4 días en torso / pierna (+10) |
| 3+ días seguidos (−6 por día extra) | Fuerza o deporte en cuerpo completo o torso / pierna (+8) |
| Sesión más larga que el tiempo disponible (−15) | |
| Rutina dividida (cada músculo 1 vez; −25, −40 principiante) | |

Solo cuenta lo que se puede entrenar: si con tu material no existe ningún curl, no se penaliza
la falta de bíceps.

### Sesiones por huecos de movimiento

Cada tipo de sesión es una lista ordenada de huecos (press horizontal, tirón vertical, bisagra,
elevaciones laterales…). Se rellenan en orden de importancia hasta el tiempo y el máximo de
ejercicios (`(min − 10) / 8`, entre 3 y 6 / 7 / 8 según el nivel). Así un empuje nunca lleva
deltoide posterior y nunca hay cuatro presses de pecho seguidos. El orden de ejecución es
básicos → accesorios → aislamientos; los grupos prioritarios van antes dentro de su nivel y con
una serie más (salvo principiantes).

Elección dentro de cada hueco: preferidos del usuario, preferencia del hueco (el primer press
plano, la bisagra con rumano antes que un swing), material según el perfil (barra en los básicos
de quien ya entrena para fuerza o músculo; máquinas y mancuernas para quien empieza o busca
salud), y dificultad (mejor de tu nivel; si no, más sencillo antes que más difícil). En un
gimnasio no se usan sustitutos de casa (bandas, remo invertido). Hay variedad entre sesiones,
pero solo entre las tres mejores opciones de cada hueco. En fuerza se repite el mismo básico para
practicarlo.

### Prescripción por objetivo (nivel intermedio)

| Objetivo | Básico | Accesorio | Aislamiento |
| --- | --- | --- | --- |
| Fuerza | 4 × 4–6, 3 min | 3 × 6–8, 2,5 min | 3 × 8–12, 90 s |
| Músculo | 3 × 6–10, 2,5 min | 3 × 8–12, 105 s | 3 × 10–15, 75 s |
| Perder grasa | 3 × 6–10, 2 min | 3 × 8–12, 90 s | 3 × 12–15, 60 s |
| Estar en forma | 3 × 8–12, 105 s | 3 × 10–12, 90 s | 2 × 12–15, 60 s |
| Resistencia | 3 × 10–15, 75 s | 3 × 12–15, 60 s | 2 × 15–20, 45 s |
| Deporte | 4 × 3–6, 3 min | 3 × 6–10, 2 min | 3 × 10–12, 75 s |

Principiante: nunca menos de 6 repeticiones y una serie menos en aislamientos. Ejercicios con el
propio peso sencillos: 10–20 repeticiones. Gemelos y core: rangos altos.

### Volumen semanal

Series por grupo grande: principiante 6–10, intermedio 10–16, avanzado 12–20, escaladas por
objetivo (músculo ×1; grasa ×0,9; fuerza ×0,85; deporte ×0,8; salud y resistencia ×0,7). Brazos,
gemelos y core ×0,6 (ya trabajan en los multiarticulares); prioridades ×1,25; glúteo tolera ×1,5
por arriba. Cómo se cuentan: principal 1 serie; secundario 0,5 solo en grupos grandes; la zona
lumbar cuenta medio de espalda, el trapecio como secundario no cuenta y en sentadillas el glúteo
cuenta medio. Si falta volumen se suman series (repartidas, si caben en el tiempo) o un ejercicio;
si sobra, se quitan series de aislamientos o un accesorio duplicado. Máximo 10 series de un grupo
por sesión y 5 por ejercicio.

### Cardio

Minutos por objetivo (sesión / bloque final): grasa 35 / 20, resistencia 40 / 20, salud y deporte
30 / 15, músculo y fuerza 25 / 15. Primero en días libres; si no caben, como bloque final
reservando su tiempo antes de rellenar la sesión, mejor tras torso que tras pierna. Actividad:
de bajo impacto con molestias de rodilla o espalda; suave (caminar, elíptica, bici) para quien
empieza o busca salud.

### Explicación

Atlas cuenta la estructura y por qué, cómo se entrena según el objetivo, las series semanales
reales (y, si algún grupo se queda corto, si es por los días, el material o las molestias), los
descansos y el cardio. Si sobra tiempo, lo dice: más ejercicios no darían más resultado.

## Rachas, objetivos y medallas

Racha = semanas consecutivas cumpliendo tu objetivo de días (N configurable). Los descansos no la
rompen y la semana en curso no la rompe mientras no termine.

**Anillos de la semana** (`weekRings.ts`): tres fijos. Días frente a tu objetivo; minutos frente a
lo que fijes a mano o, si no, a lo planificado (o días × tiempo por sesión del perfil); y **Objetivos**, la suma de lo hecho en
tus objetivos propios (máximo 4: sesiones de fuerza, de cardio o días de un músculo), cada uno
hasta su tope. El anillo de series se retiró: sin plan se comparaba con tu propia media y casi
siempre salía lleno. Los objetivos sin cumplir aparecen en el resumen del domingo.

**Medallas** (`achievements.ts`): ocho familias con cinco niveles cada una (40 medallas):

| Familia | Bronce | Plata | Oro | Platino | Titanio |
| --- | --- | --- | --- | --- | --- |
| Constancia (semanas seguidas con tu objetivo de días) | 1 | 4 | 12 | 26 | 52 |
| Semanas perfectas (días + todos tus objetivos) | 1 | 4 | 12 | 26 | 52 |
| Entrenamientos completados | 10 | 50 | 100 | 250 | 500 |
| Récords personales | 1 | 10 | 50 | 150 | 300 |
| Toneladas levantadas | 10 | 50 | 150 | 500 | 1.000 |
| Más fuerte (mejora del 1RM estimado en un ejercicio) | 10 % | 25 % | 50 % | 75 % | 100 % |
| Kilómetros de cardio | 10 | 42 | 100 | 250 | 500 |
| Horas entrenadas | 10 | 50 | 100 | 250 | 500 |

Cada nivel se guarda como medalla al alcanzarse y no se retira. Las nuevas se celebran al terminar
el entreno (una a una) y salen en el resumen de la semana. Los logros del sistema anterior no se
muestran.

## Anillos de la semana (`weekRings.ts`)

Tres anillos lunes-domingo, solo con entrenos completados:

- **Días**: días con algún entreno frente al objetivo semanal de días (el mismo de la racha).
- **Series**: series de trabajo (sin calentamientos) frente a las planificadas en las sesiones activas
  de la semana (las de cardio por tiempo no cuentan). Sin plan, la referencia es la media de las
  4 semanas anteriores con actividad; sin historial no hay objetivo y el anillo queda vacío.
- **Minutos**: duración registrada frente a la estimada de las sesiones de la semana; sin plan,
  días objetivo × minutos por sesión del perfil. Nunca se inventa un objetivo.

**Colores de los anillos.** Volt `#C6F06A`, cian `#4FD8F0` y violeta `#A48BFF` en oscuro (verde, azul y
violeta más oscuros en claro). Pasan la separación para daltonismo (ΔE ≥ 11) y el contraste con el fondo;
en oscuro superan la banda de luminosidad recomendada para gráficas, de forma deliberada: bajarla
convertiría el volt de marca en oliva. Cada anillo lleva su nombre y su valor, así que nunca se
identifica solo por el color.

## Estado del cuerpo (`bodyStatus.ts`)

Traduce la estimación de recuperación (`recoveryEstimates`, últimos 6 días) a un estado por músculo
y a frases sin jerga:

| Estado | Regla | Color |
| --- | --- | --- |
| Muy cargado | sesión dura, primer 40 % de su ventana | rojo (`--danger`) |
| Cargado | sesión dura hasta el 75 % (o media hasta el 55 %) | ámbar (`--warning`) |
| Casi listo | el último tramo de la ventana | ámbar verdoso |
| Listo | ventana cumplida (lo trabajaste estos días) | volt (`--accent`) |
| Descansado | sin carga en 6 días | neutro |

Cada músculo se explica así: «Lo cargaste hace 28 h; con esa carga necesita unas 45 h. Estará listo
mañana por la tarde». Se indica siempre que es una estimación; nunca se afirma que un
músculo esté recuperado fisiológicamente. El color nunca va solo: lleva etiqueta y horas.

Atlas usa el mismo estado en el inicio: si hoy toca una sesión con un músculo **muy cargado**,
lo avisa antes que cualquier otro mensaje y sugiere bajar series o mover la sesión.

## Tablero de ejercicios (`exerciseBoard.ts`)

Progreso › Ejercicios agrupa cada ejercicio por su músculo principal (orden fijo de grupos) y muestra:
el **mejor peso real** registrado (a igual peso, más repeticiones; nunca un 1RM estimado), la última
sesión y la diferencia con la sesión anterior (kg, o repeticiones si no hay carga). Se sustituyó la
cifra de volumen por periodo y los filtros de semana/mes/año: el usuario quiere ver cuánto levanta y
si va a más. El volumen y los totales siguen visibles por mes en Historial y por entreno en su detalle.

## Atlas en el inicio (`atlasBrief.ts`)

Una sola frase, con prioridad fija: (1) si hoy hay sesión y algún ejercicio tiene historial, la
mejor serie de trabajo de la última vez como referencia; (2) el aviso más relevante del coach;
(3) reconocimiento del entreno de hoy con sus series reales; (4) contexto (próxima sesión). Cada
mensaje enlaza a su origen y, cuando procede, muestra la evidencia.

## Entrenos registrados a posteriori

Un entreno ya hecho se registra con `loggedAfter: true`; la duración la indica el usuario y no se
arranca el temporizador de descanso. Si es de **hoy**, termina en el momento de registrarlo (empezó
hace «duración»); si al guardar se alarga la duración, se adelanta el inicio para que nunca termine
en el futuro. Si es de otro día, empieza a las 18:00 locales. Así la recuperación cuenta desde una
hora realista. Los récords
se detectan frente a los entrenos anteriores a esa fecha; los entrenos posteriores ya guardados no
se reevalúan (sí al recalcular récords desde el historial).

## Valoración al terminar

Solo se pregunta **cómo acabas** (energía 1-5: reventado, cansado, normal, bien, con energía),
porque es lo único que usa la app: alarga la ventana de recuperación (+20 % con 1, +10 % con 2) y
alimenta el aviso de fatiga del coach. Atlas dice el efecto al elegir. La dificultad 1-10 y la
«sensación» dejaron de preguntarse porque no alimentaban ningún cálculo; los entrenos antiguos las
conservan y se muestran en su detalle.

## Respuestas del asistente (`planner/assistantProfile.ts`)

- **Objetivo** (uno principal): fija el cardio recomendado (perder grasa 2, resistencia 3, estar en
  forma y deporte 1, músculo y fuerza 0). Es un punto de partida editable; el motor aún no usa el
  objetivo para otras decisiones (pendiente de la revisión del algoritmo). La experiencia no se
  pregunta aquí: llega del onboarding y se cambia en Perfil.
- **Días**: los marcados son los días de entreno. Por defecto se deja al menos uno de descanso
  (`MAX_TRAINING_DAYS = 6`); el séptimo solo se marca tras aceptar el riesgo, y entonces la
  explicación lo recuerda.
- **Tiempo**: 30 a 120 minutos, igual para todos los días o distinto por día.
- **Dónde entrenas**: gimnasio (todo), casa (mancuernas, bandas, kettlebell y peso corporal), sin
  material (peso corporal) o «Elijo mi material», que parte de lo marcado y se ajusta pieza a pieza.
- **Molestias**: rodillas → sin sentadilla ni zancada; zona lumbar → sin bisagra de cadera ni
  cargas; hombros → sin empuje vertical. Conservador y orientativo, no sustituye a un profesional.
- **Prioridades**: hasta tres grupos.
- **Explicación**: cada racha de tres o más días seguidos se nombra una sola vez, con su longitud
  («5 días seguidos de entrenamiento»), aunque penaliza más cuanto más larga es; los compromisos
  repetidos se agrupan.

## Revisión semanal (`weeklyReview.ts`)

«Tu semana con Atlas» se calcula en directo con lo registrado (un entreno el domingo por la noche
entra al momento). Se anuncia —tarjeta de Atlas en el inicio y un punto que late en Coach— el
domingo (semana en curso) y el lunes (la que terminó), solo si esa semana hubo entrenos. El
domingo no se anuncia si aún queda una sesión planificada para hoy: se anuncia el lunes. Al
abrirlo se da por visto y deja de anunciarse; si después se registra otro entreno de esa semana,
vuelve como «Resumen actualizado». En Coach está siempre. Muestra días frente al
objetivo, series y tiempo frente a la semana anterior y:

- **Lo que salió bien**: objetivo de días cumplido, récords de la semana, ≥10 % más series que la
  semana anterior, grupos grandes trabajados dos días o más (con al menos dos series efectivas ese
  día) y todas las sesiones del plan hechas. Si no hay nada de eso pero se entrenó, se reconoce lo
  hecho.
- **Para la próxima**: días que faltaron para el objetivo, grupos grandes (pierna, pecho, espalda,
  hombro) sin trabajar con al menos dos días entrenados, y desequilibrio empuje / tirón (más de
  1,5 veces con al menos 6 series).
- **Un consejo**: el grupo olvidado, los días que faltaron o, si todo fue bien, progresar.

## Lo entrenado, como plan (`weekAsPlan.ts`)

- **Guarda esta semana como tu plan**: se propone dentro de «Tu semana con Atlas» a quien no
  tiene plan semanal y completó al menos dos entrenos esa semana. Cada entreno se vuelve una sesión
  del mismo día con lo realmente hecho: tantas series como completó, el rango planificado (o el
  hecho, con al menos dos repeticiones de margen) y su descanso. Los entrenos libres se nombran por
  lo que trabajan. Si hoy ya entrenó, la sesión de hoy queda como hecha.
- **¿Guardo los cambios en tu plan?**: al terminar una sesión del plan (no durante), si se
  añadieron, quitaron o reordenaron ejercicios, Atlas pregunta una vez si actualiza esa sesión
  para las próximas semanas. Los ejercicios que seguían conservan su prescripción.

## Próximo objetivo (`nextTargets.ts`)

Doble progresión con todas las series: se sube carga solo cuando todas las series con el peso más
alto llegan al techo del rango (si solo llega la primera, el objetivo es «todas las series»); por
debajo del suelo del rango, el objetivo es volver a él. Incremento (`loadIncrementKg`):
mancuernas 1 kg hasta 10 kg y 2 kg después; barra en pierna y bisagras con 40 kg o más, 5 kg;
resto, 2,5 kg; en libras, 5 lb (10 lb en barra de pierna pesada). Se priorizan los ejercicios de
la próxima sesión planificada y se avisa si llevas varias sesiones sin mejorar (Coach propone
entonces una semana un 10 % más ligera).

## Coach (`coach/rules.ts`)

Reglas: recuperación frente a lo planificado hoy, energía baja repetida, trabajo intenso en días
consecutivos, sesiones saltadas, tendencia de frecuencia, progresión/estancamiento por ejercicio,
récords recientes, volumen semanal alto, grupos abandonados, tren superior/inferior y equilibrio
empuje/tirón. Cada observación incluye su evidencia numérica. La interfaz `CoachProvider` permite
añadir en el futuro un proveedor de IA con el mismo contrato.
