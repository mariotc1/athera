# Base de datos

IndexedDB mediante Dexie 4. Nombre: `athera`. Definición: `src/db/database.ts`.

## Tablas (esquema v1)

| Tabla | Clave primaria | Índices | Notas |
| --- | --- | --- | --- |
| `exercises` | `id` | `source`, `category`, `*primaryMuscles`, `*equipment`, `archived`, `nameEs` | Biblioteca (`source: library`) + propios (`custom`). Los propios con historial se archivan, no se borran. |
| `exerciseFavorites` | `exerciseId` | — | Separado para sobrevivir a la resiembra de la biblioteca. |
| `plans` | `id` | `isActive`, `isDemo` | Un único plan activo. `isDemo` marca el plan de ejemplo. |
| `sessionTemplates` | `id` | `planId`, `[planId+weekday]` | Sesión de plantilla (0 = lunes). Ejercicios planificados embebidos. |
| `weeklySchedules` | `weekStart` | — | Semanas materializadas. |
| `scheduledSessions` | `id` | `date`, `weekStart`, `status`, `templateId`, `planId`, `workoutId` | Sesión concreta con estado y trazabilidad (`movedFrom`, `movedTo`, `originSessionId`, `customized`). |
| `workouts` | `id` | `date`, `status`, `startedAt`, `scheduledSessionId` | `in_progress` (máximo uno), `completed`, `abandoned`. |
| `workoutExercises` | `id` | `workoutId`, `exerciseId` | Incluye `snapshot` inmutable del ejercicio y métricas de cardio. |
| `exerciseSets` | `id` | `workoutId`, `workoutExerciseId`, `exerciseId`, `[exerciseId+completedAt]` | Peso siempre en kg. |
| `personalRecords` | `id` | `exerciseId`, `type`, `workoutId`, `achievedAt` | Derivados; se recalculan tras borrar o importar. |
| `bodyMeasurements` | `id` | `date`, `kind` | |
| `goals` | `id` | `active` | Objetivos semanales. |
| `achievements` | `id` | — | Logros desbloqueados (nunca se retiran). |
| `preferences` | `id` (`'user'`) | — | Se combinan con valores por defecto al leer. |
| `appState` | `key` | — | `seedVersion`, `restTimer`, `lastBackupAt`, `preImportBackup`. No se exporta. |

## Fechas

- `DateKey` (`yyyy-MM-dd`) para días de calendario locales.
- ISO 8601 UTC para instantes (`startedAt`, `completedAt`…).

## Migraciones

Cada cambio de esquema añade `this.version(n).stores({...}).upgrade(tx => ...)` en `AtheraDatabase`,
incrementa `DB_SCHEMA_VERSION` y añade un test en `src/db/__tests__/database.test.ts` que abre una
base con la versión anterior, inserta datos y verifica la migración.

## Siembra de la biblioteca

`src/db/seed/seedLibrary.ts`. Controlada por `LIBRARY_SEED_VERSION`: al incrementarla se actualizan
los ejercicios integrados; los que desaparezcan se archivan para no romper el historial. Los
identificadores son estables y nunca se reutilizan.

## Formato de copia de seguridad

```json
{
  "format": "athera-backup",
  "formatVersion": 1,
  "schemaVersion": 1,
  "exportedAt": "2026-11-23T18:00:00.000Z",
  "app": { "name": "ATHÉRA", "version": "1.0.0" },
  "tables": { "workouts": [ ... ], "exerciseSets": [ ... ], "...": [] }
}
```

- La biblioteca integrada no se exporta (se vuelve a sembrar); sí los ejercicios propios.
- Validación completa con Zod (`src/domain/backup.ts`) antes de escribir: tipos, rangos, enumerados
  e integridad series → ejercicios. Un archivo inválido no modifica nada.
- Copias de versiones más recientes se rechazan con un mensaje claro.
- Modos: **combinar** (añade solo identificadores nuevos; informa de duplicados) y **sustituir**.
- Antes de importar se guarda una instantánea en `appState.preImportBackup` para poder deshacer.
- Tras importar se recalculan récords, logros y semanas planificadas.
