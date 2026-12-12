# ATHÉRA — Arquitectura técnica

> Documento vivo. Describe las decisiones tomadas, el modelo de datos y el roadmap.
> Última revisión: 2026-11-23.

## 1. Estado inicial del repositorio

El repositorio solo contenía `CLAUDE.MD` (especificación de producto). No había código,
dependencias, assets ni historial git. Se construye desde cero.

Entorno verificado: Node 25, npm 11, navegadores de Playwright instalados.

## 2. Stack y decisiones

| Área | Elección | Motivo / alternativas descartadas |
| --- | --- | --- |
| Build | Vite 8 + `@vitejs/plugin-react` | Estándar, salida estática para Vercel. |
| Lenguaje | TypeScript 6.0 (`strict`) | TS 7 (nativo) aún no es compatible con `typescript-eslint` (< 6.1). |
| UI | React 19 | — |
| Estilos | Tailwind CSS 4 (configuración CSS-first) + tokens en variables CSS | Los tokens viven en `src/styles/tokens.css`; Tailwind los consume vía `@theme`. |
| Componentes | Sistema propio en `src/ui` | shadcn/ui no se instala: sus primitivas imponen un estilo por defecto y añaden Radix. Las piezas que necesitamos (sheet, dialog, segmented, toast) son pequeñas y se adaptan mejor a la identidad. |
| Iconos | `lucide-react` | — |
| Routing | `react-router-dom` 7 (modo data router) | Necesario para fallback SPA y transiciones. |
| Persistencia | Dexie 4 (IndexedDB) + `dexie-react-hooks` | `useLiveQuery` mantiene la UI reactiva a cambios de BD. |
| Estado global | Zustand | Solo estado de UI efímero (tema resuelto, toasts, sheets). Los datos de dominio viven en IndexedDB, no se duplican en stores. |
| Formularios | React Hook Form + Zod | Zod también valida importaciones. |
| Gráficas | Recharts | — |
| Animación | `motion` (Framer Motion) | Respeta `prefers-reduced-motion` mediante `MotionConfig reducedMotion="user"`. |
| Fechas | date-fns (locale `es`) | Todas las fechas de calendario se guardan como clave local `yyyy-MM-dd`; los instantes como ISO UTC. |
| PWA | `vite-plugin-pwa` (Workbox, `registerType: 'prompt'`) | Aviso de actualización controlado por el usuario. |
| Tests | Vitest + RTL + `fake-indexeddb` + jsdom; Playwright (Chromium, viewport iPhone) | — |
| Tipografía | Inter Variable autoalojada (`@fontsource-variable/inter`) | Funciona offline, sin Google Fonts. |

### Ilustraciones

- **Anatomía**: mapa SVG anterior/posterior con un `<path>` independiente por grupo muscular
  (zonas de toque reales). Se construye un asset propio en `src/features/anatomy/assets`
  para cubrir los 18 grupos que exige la especificación (incluidos deltoides lateral,
  dorsales y abductores, que no existen en librerías MIT disponibles).
- **Ejercicios**: no se usan fotos externas ni ilustraciones generadas. Las listas muestran el
  icono del equipamiento (legible a 36–44 px) y la ficha de cada ejercicio muestra el mapa
  anatómico propio con sus músculos principales y secundarios resaltados. Consistente, offline y
  sin problemas de licencia. El modelo admite `imageRef` para imágenes licenciadas en el futuro.

## 3. Capas

```
UI (features/*/components, pages)      ← solo presentación + hooks
  │ usa
Hooks de feature (features/*/hooks)    ← useLiveQuery + llamadas a servicios
  │ usa
Servicios de aplicación (src/services) ← orquestan casos de uso (completar entreno, mover sesión…)
  │ usa                     │ usa
Repositorios (src/db/repositories)   Dominio puro (src/domain) ← cálculos sin I/O, 100% testeados
  │
Dexie / IndexedDB (src/db/database.ts)
```

Reglas:
- Los componentes nunca importan `db`. Solo hooks y servicios.
- Toda la lógica de negocio (volumen, 1RM, récords, rachas, recuperación, coach, planificador)
  es función pura en `src/domain`, sin dependencias de React ni Dexie.
- Los servicios son la única capa que combina repositorios + dominio y la única que ejecuta
  transacciones multi-tabla.

## 4. Modelo de dominio

### Identificadores de músculo (granularidad anatómica)

`chest, front_delts, side_delts, rear_delts, biceps, triceps, forearms, upper_back, lats,
traps, lower_back, abs, obliques, quads, hamstrings, glutes, adductors, abductors, calves`

Los **grupos de entrenamiento** de la especificación (Pecho, Espalda, Hombros, Bíceps, Tríceps,
Cuádriceps, Isquios, Glúteos, Gemelos, Antebrazos, Core, Cardio, Movilidad, Cuerpo completo,
Descanso, Personalizado) se derivan de los músculos mediante un mapa en
`src/domain/muscles.ts` (p. ej. `shoulders = front_delts + side_delts + rear_delts`).

### Unidades

Peso siempre almacenado en **kg**. La preferencia `kg | lb` solo afecta a entrada y
presentación (`src/domain/units.ts`).

## 5. Esquema IndexedDB (Dexie)

Base de datos `athera`, versión 1. Las migraciones futuras se añaden como `db.version(n).upgrade()`
y cada una tiene test en `src/db/__tests__/migrations.test.ts`.

| Tabla | Clave / índices | Contenido |
| --- | --- | --- |
| `exercises` | `id`, `source`, `category`, `*primaryMuscles`, `*equipment`, `archived` | Biblioteca integrada (`source: 'library'`, sembrada y actualizada por `seedVersion`) y personalizados (`source: 'custom'`). Los personalizados se archivan, nunca se borran físicamente si tienen historial. |
| `exerciseFavorites` | `exerciseId` | Favoritos (separado para sobrevivir a re-siembras de la biblioteca). |
| `plans` | `id`, `isActive`, `isDemo` | Plan semanal (plantilla): nombre, tipo de split, origen (`manual`/`assistant`/`demo`), explicación del asistente. |
| `sessionTemplates` | `id`, `planId`, `[planId+weekday]` | Sesión de la plantilla para un día (0 = lunes). Ejercicios planificados embebidos y ordenados. |
| `weeklySchedules` | `weekStart` | Semana materializada (`yyyy-MM-dd` del lunes) y plan de origen. |
| `scheduledSessions` | `id`, `date`, `weekStart`, `status`, `templateId`, `workoutId` | Sesión concreta en una fecha. Estado: `planned · in_progress · completed · moved · cancelled · skipped · abandoned`. Guarda `movedFrom/movedTo` y `customized`. |
| `workouts` | `id`, `date`, `status`, `startedAt`, `scheduledSessionId` | Entreno real (`in_progress · completed · abandoned`), feedback, notas. |
| `workoutExercises` | `id`, `workoutId`, `exerciseId` | Ejercicio dentro de un entreno con **snapshot** (nombre, músculos, categoría, tipo, equipo) y métricas de cardio. |
| `exerciseSets` | `id`, `workoutId`, `workoutExerciseId`, `exerciseId`, `[exerciseId+completedAt]` | Serie: tipo (`warmup · working · drop · failure`), peso kg, reps, RIR, RPE, completada, timestamp. |
| `personalRecords` | `id`, `exerciseId`, `type`, `workoutId`, `achievedAt` | Récords detectados (peso máx., reps a un peso, e1RM, volumen sesión). Recalculables desde historial. |
| `bodyMeasurements` | `id`, `date`, `kind` | Peso, % grasa, perímetros y medidas personalizadas. |
| `goals` | `id`, `active` | Objetivos semanales (sesiones de fuerza, cardio, por grupo muscular, días activos). |
| `achievements` | `id` | Logros desbloqueados con fecha y evidencia. Definiciones en código. |
| `preferences` | `id` (singleton `'user'`) | Perfil, unidades, tema, descansos, metodología de series efectivas, peso de músculos secundarios, heurísticas de recuperación, widgets de inicio, perfil del asistente. |
| `appState` | `key` | Estado técnico: `seedVersion`, temporizador de descanso (timestamps), última copia de seguridad. |

### Ciclo plantilla → semana

1. El usuario edita el **plan** (plantilla lunes-domingo).
2. Al consultar una semana, `scheduleService.ensureWeek(weekStart)` la materializa en
   `scheduledSessions` si no existe.
3. Cambios en la plantilla se propagan a sesiones de hoy en adelante que sigan `planned` y no
   estén `customized`. Las sesiones pasadas, iniciadas o editadas manualmente no se tocan.
4. Mover/cancelar/saltar actúa sobre la sesión concreta y siempre pide confirmación.
5. El asistente guarda su propuesta como un `plan` normal + `sessionTemplates`: es editable
   exactamente igual que un plan manual.

### Onboarding y recorrido guiado

- `OnboardingPage` solo recoge respuestas; `onboardingService.complete` las persiste, crea el
  `planningProfile` inicial (`domain/onboarding.ts`, reparto de días con descanso) y marca el
  recorrido como pendiente (`appState.tourPending`). El plan de ejemplo solo se crea si se elige.
- `GuidedTour` (montado en `AppShell`) se muestra una vez en `/` y resalta elementos marcados con
  `data-tour`. Se cierra solo después de guardar, para que una recarga no lo repita.
- Atlas (`src/ui/Mascot.tsx`) es una ilustración vectorial propia con colores fijos en ambos temas.

### Inicio

Composición fija y configurable desde Ajustes (`homeWidgets`): anillos de la semana, bloque «Hoy»
(una acción principal por estado), Atlas y la semana. Quien nunca personalizó el inicio recibe la
nueva composición al leer sus preferencias; una lista personalizada se respeta.
El destino al terminar el onboarding lo aplica `OnboardingGate` (vía `uiStore.postOnboardingPath`)
para evitar el rebote a `/bienvenida` mientras las preferencias se actualizan.

### Plan, progreso y coach

- **Plan**: selector de día (`DayPicker`) + agenda del día (`DayAgenda`) en lugar de la semana en
  vertical. La agenda incluye los entrenos completados fuera del plan (`useWeekFreeWorkouts`), que
  también marcan el día en el inicio.
- **Progreso**: tres vistas de la misma pestaña (`ProgressShell`: `PageHeader` como el resto de secciones y debajo el selector):
  Cuerpo (`/progreso`), Ejercicios (`/progreso/ejercicios`) e Historial (`/historial`).
  `/progreso/anatomia` redirige a Cuerpo. Cuerpo usa `RotatableBody` (las vistas anterior y posterior
  son dos caras de una pieza 3D que se gira con el dedo; un toque sin arrastrar selecciona) y
  `useBodyStatus`. Historial sigue al mes del calendario y lleva su resumen; los filtros viven en una hoja.
- **Entreno activo**: las series nacen vacías y muestran en gris la sugerencia de
  `suggestSetValues` (ver METHODOLOGY); completar una serie vacía la aplica.
- **Coach**: titular de Atlas (`coachHeadline`), «Tu cuerpo hoy» (enlaza con Progreso › Cuerpo),
  observaciones con filtros y «Tu próximo objetivo» (`nextTargets`).
- **Recuperación en contexto**: `useBodyStatus` y `useSessionConflicts` alimentan Atlas en el inicio,
  `SessionRecoveryHint` (agenda del plan y detalle de sesión) y `BodyReadiness` (antes de un entreno
  libre). El inicio no lista músculos: solo un mensaje breve de Atlas cuando importa.
- **Entreno activo**: cabecera con reloj y una barra segmentada por ejercicio; cada ejercicio muestra
  «Hoy: …» con el mismo objetivo de `nextTargets` que el coach; descanso con anillo de cuenta atrás;
  un entreno libre vacío muestra a Atlas y `BodyReadiness`.
- **Resumen**: veredicto de Atlas (`summaryVerdict`: récords > comparación con la sesión equivalente >
  primera referencia), cifras en una fila y «La próxima vez».
- **Ejercicios (`LibraryBrowser`)**: un solo buscador para la biblioteca, el entreno y el plan. Sin
  texto muestra recientes y favoritos (con tu última marca, `useLastPerformance`) y una cuadrícula
  por músculo; al elegir grupo aparece el equipamiento como segundo filtro. `ExerciseVisual` dibuja
  una miniatura anatómica recortada (tren superior, inferior o cuerpo entero) con los principales
  encendidos; cardio y movilidad mantienen su icono. El formulario de ejercicio propio pide nombre,
  qué trabaja, equipo y cómo se apunta; secundarios y descanso en «Más detalles». La ficha muestra
  última, mejor y próxima marca antes que el mapa muscular; la técnica va plegada.
- **Plan semanal (`features/planner`)**: responde a «¿qué entreno esta semana?». Sin semana tipo,
  solo `PlanStart`: los dos caminos (con Atlas o a mi manera) y, como ayuda discreta, un plan de
  ejemplo que Atlas explica (`DemoPlanBanner`); sin calendario vacío ni biblioteca (que sigue en
  Perfil y en cada selector). Con semana, primero el día elegido;
  debajo, `WeekTemplateCard` («Tu semana», la que se repite) y el análisis contado por Atlas. Solo
  un día de descanso ofrece añadir una sesión (también desde Inicio): `AddSessionSheet` reutiliza
  «¿Qué entrenas?» y por defecto la crea solo para ese día; repetirla cada semana hay que elegirlo. La biblioteca
  se abre con la mancuerna de la cabecera. La semana tipo (`/plan/semanal`, pantalla completa) es también
  «Crear mi plan»: el nombre (se cambia tocándolo), una línea de Atlas y siete días en columna; un
  día libre abre «¿Qué entrenas?» (`NewSessionSheet`, con los puntos de partida de
  `domain/sessionPresets.ts`). Abajo, siempre a la vista, «Guardar mi semana» y lo justo: rehacer
  con Atlas, «Mis planes» (solo si hay otros) y eliminar. El editor de sesión lo enseña todo sin
  esconder nada: nombre, tipo, grupos (fila que abre una hoja), ejercicios, duración en una línea
  (la calcula Atlas; − / + la fijan a mano) y nota. Cada ejercicio se ajusta y reordena en su hoja
  (alternativa accesible al arrastre). Sin ejercicios, Atlas pide los músculos y los propone con
  `suggestSessionExercises`, el mismo relleno del motor del asistente.
- **Planifica con Atlas (`features/assistant`)**: siete preguntas en formato conversación (`AtlasAsks`
  escribe y pregunta; `AtlasReacts`, un globo pequeño con su avatar bajo las opciones que «escribe» un instante en cada cambio, explica qué hará con cada respuesta; textos en `atlasCopy.ts`).
  Las respuestas cotidianas («en casa», «me molestan las rodillas») se traducen a datos del motor en
  `domain/planner/assistantProfile.ts`, separado de la interfaz y con tests. Lo contado en el
  onboarding llega respondido. `BuildingPlan` revela el plan ya calculado día a día con sus cifras
  reales (~2 s, se puede saltar, sin animación con movimiento reducido) y `PlanResult` reúne la
  semana visual, la explicación a demanda, la edición en el sitio y «Guardar mi semana».
- **Hojas (`Sheet`)**: el efecto de foco depende solo de `open`; `onClose` va por ref. Si dependiera de
  `onClose` (función nueva en cada render), cada tecla devolvería el foco al panel y cerraría el
  teclado en iOS. `tests/e2e/typing.spec.ts` teclea letra a letra para detectarlo.
- **Inicio**: anillos con sus cifras a todo el ancho y la semana justo debajo (un solo bloque); la
  tarjeta de hoy enseña los ejercicios con su dosis.
- `HeroGlow` (halo superior) y las superficies `bg-surface/70` con borde son el lenguaje común de
  las pantallas principales.
- Las cabeceras usan `calc(env(safe-area-inset-top) + X)`: en PWA de iOS el sistema difumina el
  contenido bajo la barra de estado, así que el texto nunca debe empezar justo en el borde seguro.

### Entreno activo y resiliencia

- Cada acción (añadir serie, editar peso, completar) se escribe inmediatamente en IndexedDB.
- Solo puede haber un `workout` en `in_progress`; al arrancar la app se detecta y se ofrece reanudar.
- El temporizador de descanso guarda `{endsAt, pausedRemainingMs}`; el tiempo restante se calcula
  con `Date.now()`, nunca acumulando ticks.
- Al completar: transacción que cierra el entreno, actualiza la sesión programada, detecta
  récords y evalúa logros.

## 6. Metodologías documentadas (configurables)

- **Volumen**: Σ peso × reps de series completadas `working | drop | failure`. Nunca se mezcla con cardio.
- **e1RM**: Epley `w × (1 + reps/30)`, solo para series de 1–12 reps; etiquetado siempre como *estimado*.
- **Series efectivas**: series no de calentamiento completadas con RIR ≤ umbral (por defecto 3) o
  marcadas al fallo. Las de RIR desconocido se cuentan aparte y, según preferencia, se incluyen o no.
- **Atribución muscular**: primario = 1 serie, secundario = factor configurable (por defecto 0,5).
- **Recuperación**: ventana estimada por tamaño muscular (pequeño 36 h, mediano 48 h, grande 60 h)
  × factor por series × factor por RIR × factor por fatiga reportada. Siempre se comunica como estimación.
- **Racha**: semanas consecutivas cumpliendo el objetivo semanal de días activos (no premia entrenar a diario).

## 7. Estructura de carpetas

```
src/
  app/            App, router, layouts (AppShell, BottomNav, SideNav), providers, ErrorBoundary
  ui/             Sistema de diseño (Button, Card, Sheet, Dialog, Segmented, Toast, Field…)
  styles/         tokens.css, globals
  i18n/           es.ts (etiquetas de dominio), formatos y locale
  domain/         tipos y lógica pura: units, dates, muscles, volume, oneRepMax, records,
                  effectiveSets, frequency, recovery, streaks, achievements, scheduling,
                  progression, planner/, coach/, backup/
  db/             database.ts (esquema + migraciones), seed/, repositories/
  services/       casos de uso: workoutService, scheduleService, planService, backupService…
  stores/         zustand (ui, toasts)
  lib/            haptics, sonido, utilidades
  features/
    onboarding/ home/ planner/ assistant/ library/ workout/ history/
    progress/ anatomy/ coach/ profile/ measurements/ achievements/ data/
tests/e2e/        Playwright
docs/             ARCHITECTURE.md, DATABASE.md, METHODOLOGY.md
```

## 8. Estado

Todas las fases del roadmap están implementadas y validadas (typecheck, lint, tests unitarios,
de integración y e2e, build de producción e inspección visual en iPhone 15 Pro y escritorio).

## 9. Roadmap y dependencias

```
F1 Fundación ──► F2 Biblioteca ──► F3 Planificador ──► F4 Entreno activo ──► F5 Historial
   (tokens, UI,     (seed, búsqueda,   (plantilla, semana,  (series, descanso,    (calendario,
    router, PWA,     custom, favoritos) mover/cancelar)      reanudar, resumen)    detalle)
    Dexie, repos)                           │                       │
                                            ▼                       ▼
                                   F7 Asistente planificación   F6 Analítica + récords
                                                                    │
                                                    ┌───────────────┼──────────────┐
                                                    ▼               ▼              ▼
                                               F8 Anatomía      F9 Coach     F10 Gamificación
                                                                                   │
                                       F11 Perfil, medidas, import/export, onboarding final
                                                                                   │
                                       F12 Validación: e2e, revisión visual móvil/escritorio, docs
```

Cada fase termina con: `typecheck` + `lint` + tests unitarios/integración de la fase + `build`
+ inspección en navegador (viewport iPhone 15 y escritorio). No se avanza con fallos.
