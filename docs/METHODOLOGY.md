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

### Músculos principales y secundarios (`coach/recoveryEstimates.ts`)

- Cada serie suma 1 al músculo principal y una **fracción configurable** (por defecto 0,5) a cada
  secundario. Menos series ponderadas → factor de series menor → ventana más corta: un secundario
  se recupera antes que el principal de la misma sesión, pero no se ignora.
- Una sesión con menos de 1 serie ponderada para un músculo no se considera fatigante para él.
- **Manda la sesión cuya ventana termina más tarde** dentro de los últimos 6 días. Antes solo se
  miraba la última sesión que tocó el músculo, y un roce ligero como secundario «borraba» la fatiga
  de una sesión dura anterior. Ahora es conservador por construcción.

### Una sola regla de conflicto (`bodyStatus.sessionConflicts`)

Una sesión planificada entra en conflicto con un músculo si le pide al menos 3 series ponderadas y
el músculo no habrá terminado su descanso a la hora de entrenar (ahora si es hoy, o las 17:00 de ese
día). La usan Atlas en el inicio, el aviso del coach, la agenda del plan y el detalle de sesión, así
nunca se contradicen. Antes de un entreno libre se muestran los grupos listos y los que descansan.

## Conflictos de calendario (`scheduling.ts`)

Al mover una sesión se evalúa cada fecha candidata: fecha pasada, día ocupado, solapamiento de
grupos con series relevantes (≥ 3) dentro de la ventana estimada y concentración de 3+ días
seguidos. Se sugieren las dos mejores fechas sin avisos.

## Planificador (`planner/engine.ts`)

Candidatos: estructuras (cuerpo completo, torso/pierna, empuje/tirón/pierna, dividida) × días
elegidos dentro de los disponibles × desplazamientos. Puntuación base 100:

| Penaliza | Recompensa |
| --- | --- |
| Grupo incluido sin estímulo (−20, −40 si prioritario) | Grupo 2+ veces/semana (+5, +12 si prioritario) |
| Prioritario solo 1 vez (−10) | Descansos repartidos (+6) |
| Mismo grupo intenso en días consecutivos (−8 / −18) | Sesión que aprovecha el tiempo (+2) |
| 3+ días seguidos (−6) | |
| Sesión más larga que el tiempo disponible (−15) | |
| Reparto superior/inferior muy desigual (−10) | |

Los ejercicios se eligen por equipamiento, preferencias, ejercicios/patrones a evitar y
experiencia, compuestos primero, hasta llenar el tiempo disponible. Regenerar ofrece la siguiente
mejor alternativa estructural. La duración se estima como calentamiento (5 min) + preparación por
ejercicio + series × (45 s + descanso).

## Rachas y logros

Racha = semanas consecutivas con al menos N días activos (N configurable). Los descansos no la
rompen y la semana en curso no la rompe mientras no termine. Los logros se evalúan sobre eventos
reales y, una vez conseguidos, no se retiran.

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
| Recién entrenado | < 50 % de la ventana orientativa | rojo (`--danger`) |
| Recuperando | 50–100 % de la ventana | ámbar (`--warning`) |
| Listo | ventana cumplida | volt (`--accent`) |
| Sin entrenar esta semana | sin estímulo en 6 días | neutro |

Cada músculo se explica así: «Lo entrenaste hace 28 h y suele necesitar unas 45 h para recuperarse.
Estará listo mañana por la tarde». Se indica siempre que es una estimación; nunca se afirma que un
músculo esté recuperado fisiológicamente. El color nunca va solo: lleva etiqueta y horas.

Atlas usa el mismo estado en el inicio: si hoy toca una sesión con un músculo **recién entrenado**,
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

## Próximo objetivo (`nextTargets.ts`)

Coach propone qué superar en cada ejercicio reciente (últimas 4 semanas) con **doble progresión**:
si la serie top llegó al techo del rango planificado (o a 12 sin rango), se sube carga (2 kg en
mancuernas, 2,5 kg en el resto, 5 lb en libras) y se vuelve al suelo del rango (u 8); si no, una
repetición más con el mismo peso. Se priorizan los ejercicios de la próxima sesión planificada y se
indica si llevas varias sesiones sin mejorar.

## Coach (`coach/rules.ts`)

Reglas: recuperación frente a lo planificado hoy, energía baja repetida, trabajo intenso en días
consecutivos, sesiones saltadas, tendencia de frecuencia, progresión/estancamiento por ejercicio,
récords recientes, volumen semanal alto, grupos abandonados, tren superior/inferior y equilibrio
empuje/tirón. Cada observación incluye su evidencia numérica. La interfaz `CoachProvider` permite
añadir en el futuro un proveedor de IA con el mismo contrato.
