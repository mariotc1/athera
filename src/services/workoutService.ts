import { db } from '@/db/database';
import { exerciseRepository, recordRepository, scheduleRepository, workoutRepository } from '@/db/repositories';
import { dateKeyOfInstant, instantOnDate, todayKey } from '@/domain/dates';
import { groupsFromSnapshots, inferSessionKind } from '@/domain/planning';
import { detectRecords, recomputeAllRecords } from '@/domain/records';
import { fillFromSuggestion, suggestSetValues } from '@/domain/setSuggestion';
import { isWorkingSet } from '@/domain/workoutMetrics';
import type {
  CardioMetrics,
  DateKey,
  Exercise,
  ExerciseSet,
  IsoInstant,
  PersonalRecord,
  PlannedExercise,
  Workout,
  WorkoutExercise,
  WorkoutFeedback,
} from '@/domain/types';
import { createId, nowIso } from '@/lib/id';
import { snapshotOf } from './exerciseService';

const WORKOUT_TABLES = [db.workouts, db.workoutExercises, db.exerciseSets, db.scheduledSessions, db.personalRecords, db.exercises, db.appState];

export class WorkoutInProgressError extends Error {
  constructor(public readonly workoutId: string) {
    super('Ya hay un entrenamiento en curso');
  }
}

function emptySet(we: Pick<WorkoutExercise, 'id' | 'workoutId' | 'exerciseId'>, order: number, prefill?: Partial<ExerciseSet>): ExerciseSet {
  return {
    id: createId(),
    workoutId: we.workoutId,
    workoutExerciseId: we.id,
    exerciseId: we.exerciseId,
    order,
    type: prefill?.type === 'warmup' ? 'warmup' : 'working',
    weightKg: prefill?.weightKg ?? null,
    reps: prefill?.reps ?? null,
    rir: null,
    rpe: null,
    durationSec: prefill?.durationSec ?? null,
    completed: false,
    completedAt: null,
  };
}

/** Última actuación completada de un ejercicio (excluyendo un entreno). */
export interface PreviousPerformance {
  workoutId: string;
  date: string;
  sets: ExerciseSet[];
  cardio?: CardioMetrics;
}

async function previousPerformance(exerciseId: string, excludeWorkoutId?: string): Promise<PreviousPerformance | null> {
  const wes = await workoutRepository.listExercisesByExerciseId(exerciseId);
  if (wes.length === 0) return null;
  const workouts = (await db.workouts.bulkGet([...new Set(wes.map((w) => w.workoutId))])).filter(
    (w): w is Workout => !!w && w.status === 'completed' && w.id !== excludeWorkoutId,
  );
  workouts.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  for (const w of workouts) {
    const ids = new Set(wes.filter((x) => x.workoutId === w.id).map((x) => x.id));
    const sets = (await workoutRepository.listSets(w.id)).filter((s) => ids.has(s.workoutExerciseId) && s.completed);
    const cardio = wes.find((x) => x.workoutId === w.id && x.cardio)?.cardio;
    if (sets.length || cardio) return { workoutId: w.id, date: w.date, sets, cardio };
  }
  return null;
}

/**
 * Series iniciales de un ejercicio, vacías: los valores de la última vez se muestran como
 * sugerencia (ver `suggestSetValues`) en lugar de guardarse como si ya se hubieran introducido.
 */
function initialSets(we: WorkoutExercise, count: number): ExerciseSet[] {
  if (we.snapshot.type === 'cardio') return [];
  return Array.from({ length: Math.max(1, count) }, (_, i) => emptySet(we, i));
}

async function buildExercise(workoutId: string, ex: Exercise, order: number, planned?: PlannedExercise): Promise<{ we: WorkoutExercise; sets: ExerciseSet[] }> {
  const we: WorkoutExercise = {
    id: createId(),
    workoutId,
    exerciseId: ex.id,
    order,
    snapshot: snapshotOf(ex),
    restSec: planned?.restSec ?? ex.defaultRestSec,
    notes: planned?.notes,
    plannedSets: planned?.sets,
    plannedRepsMin: planned?.repsMin || undefined,
    plannedRepsMax: planned?.repsMax || undefined,
    cardio: ex.type === 'cardio' ? { durationSec: planned?.durationMin ? planned.durationMin * 60 : undefined } : undefined,
    createdAt: nowIso(),
  };
  const sets = initialSets(we, planned?.sets ?? 3);
  if (ex.type === 'duration' && planned?.durationMin) for (const s of sets) s.durationSec ??= Math.round(planned.durationMin * 60);
  return { we, sets };
}

/** Datos de un entreno que se registra después de hacerlo. */
export interface PastWorkoutInput {
  date: DateKey;
  durationMin: number;
}

/** Fecha e inicio del entreno: ahora, o el día pasado indicado (a las 18:00 locales). */
function timing(now: IsoInstant, past?: PastWorkoutInput): Pick<Workout, 'date' | 'startedAt' | 'durationSec' | 'loggedAfter'> {
  if (!past) return { date: todayKey(), startedAt: now };
  if (past.date > todayKey()) throw new Error('No puedes registrar entrenos de días futuros');
  const durationSec = Math.round(past.durationMin * 60);
  // Hoy: acaba de terminar, así que termina ahora (nunca en el futuro). Otro día: a las 18:00.
  const startedAt = past.date === todayKey() ? new Date(Date.parse(now) - durationSec * 1000).toISOString() : instantOnDate(past.date);
  return { date: past.date, startedAt, durationSec, loggedAfter: true };
}

/** Serializa los inicios de entreno: dos toques rápidos nunca crean dos entrenos en curso. */
let startChain: Promise<unknown> = Promise.resolve();
function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const run = startChain.then(fn, fn);
  startChain = run.catch(() => undefined);
  return run;
}

export const workoutService = {
  previousPerformance,

  getInProgress(): Promise<Workout | undefined> {
    return workoutRepository.getInProgress();
  },

  /** Inicia un entreno a partir de una sesión planificada (hoy, o en su fecha si se registra a posteriori). */
  startFromSession(sessionId: string, past?: PastWorkoutInput): Promise<Workout> {
    return serialized(() => workoutService.doStartFromSession(sessionId, past));
  },

  async doStartFromSession(sessionId: string, past?: PastWorkoutInput): Promise<Workout> {
    const existing = await workoutRepository.getInProgress();
    if (existing) throw new WorkoutInProgressError(existing.id);
    const session = await scheduleRepository.get(sessionId);
    if (!session) throw new Error('La sesión no existe');
    // Una sesión pasada que se saltó puede registrarse igualmente si al final se hizo.
    const loggable = session.status === 'planned' || (!!past && session.status === 'skipped');
    if (!loggable) throw new Error('Esta sesión ya no está planificada');
    const exMap = await exerciseRepository.getMany(session.exercises.map((e) => e.exerciseId));
    const now = nowIso();
    const workout: Workout = {
      id: createId(),
      name: session.name,
      status: 'in_progress',
      scheduledSessionId: session.id,
      planId: session.planId ?? undefined,
      kind: session.kind,
      plannedExercises: session.exercises.length || undefined,
      ...timing(now, past && { ...past, date: session.date }),
      createdAt: now,
      updatedAt: now,
    };
    const rows: { we: WorkoutExercise; sets: ExerciseSet[] }[] = [];
    let order = 0;
    for (const pe of session.exercises) {
      const ex = exMap.get(pe.exerciseId);
      if (!ex) continue;
      rows.push(await buildExercise(workout.id, ex, order++, pe));
    }
    workout.currentWorkoutExerciseId = rows[0]?.we.id;
    await db.transaction('rw', WORKOUT_TABLES, async () => {
      await workoutRepository.put(workout);
      await workoutRepository.bulkPutExercises(rows.map((r) => r.we));
      await workoutRepository.bulkPutSets(rows.flatMap((r) => r.sets));
      await scheduleRepository.update(session.id, { status: 'in_progress', workoutId: workout.id });
    });
    return workout;
  },

  /** Entreno libre: se añaden ejercicios sobre la marcha. Con `past` se registra en un día anterior. */
  startFree(name = 'Entrenamiento libre', exercises: Exercise[] = [], past?: PastWorkoutInput): Promise<Workout> {
    return serialized(() => workoutService.doStartFree(name, exercises, past));
  },

  async doStartFree(name: string, exercises: Exercise[], past?: PastWorkoutInput): Promise<Workout> {
    const existing = await workoutRepository.getInProgress();
    if (existing) throw new WorkoutInProgressError(existing.id);
    const now = nowIso();
    const workout: Workout = {
      id: createId(),
      name,
      status: 'in_progress',
      kind: exercises.length && exercises.every((e) => e.type === 'cardio') ? 'cardio' : 'strength',
      ...timing(now, past),
      createdAt: now,
      updatedAt: now,
    };
    await workoutRepository.put(workout);
    if (exercises.length) await workoutService.addExercises(workout.id, exercises);
    return workout;
  },

  async addExercises(workoutId: string, exercises: Exercise[]): Promise<WorkoutExercise[]> {
    const current = await workoutRepository.listExercises(workoutId);
    let order = current.reduce((m, e) => Math.max(m, e.order + 1), 0);
    const rows: { we: WorkoutExercise; sets: ExerciseSet[] }[] = [];
    for (const ex of exercises) rows.push(await buildExercise(workoutId, ex, order++));
    await db.transaction('rw', db.workouts, db.workoutExercises, db.exerciseSets, async () => {
      await workoutRepository.bulkPutExercises(rows.map((r) => r.we));
      await workoutRepository.bulkPutSets(rows.flatMap((r) => r.sets));
      if (rows[0]) await workoutRepository.update(workoutId, { currentWorkoutExerciseId: rows[0].we.id });
    });
    return rows.map((r) => r.we);
  },

  async removeExercise(workoutExerciseId: string): Promise<void> {
    await db.transaction('rw', db.workoutExercises, db.exerciseSets, async () => {
      await workoutRepository.deleteSetsOfWorkoutExercise(workoutExerciseId);
      await workoutRepository.deleteExercise(workoutExerciseId);
    });
  },

  /**
   * Cambia un ejercicio por otro (máquina ocupada, molestia…) mientras aún no tenga series
   * hechas: conserva su sitio, las series y el plan; vacía lo escrito, que era de otro ejercicio.
   */
  async replaceExercise(workoutExerciseId: string, ex: Exercise): Promise<void> {
    await db.transaction('rw', db.workoutExercises, db.exerciseSets, async () => {
      const we = await workoutRepository.getExercise(workoutExerciseId);
      if (!we) throw new Error('Ejercicio no encontrado');
      const sets = await workoutRepository.listSetsOfWorkoutExercise(workoutExerciseId);
      if (sets.some((s) => s.completed)) throw new Error('Ya tiene series hechas: añade el nuevo ejercicio en su lugar');
      await workoutRepository.updateExercise(we.id, { exerciseId: ex.id, snapshot: snapshotOf(ex), restSec: we.plannedSets ? we.restSec : ex.defaultRestSec });
      // El calentamiento era para el otro peso: se quita. Las de trabajo se quedan, vacías.
      for (const s of sets) {
        if (s.type === 'warmup') await workoutRepository.deleteSet(s.id);
        else await workoutRepository.updateSet(s.id, { exerciseId: ex.id, weightKg: null, reps: null, rir: null, durationSec: null });
      }
    });
  },

  async moveExercise(workoutId: string, workoutExerciseId: string, delta: -1 | 1): Promise<void> {
    const list = await workoutRepository.listExercises(workoutId);
    const i = list.findIndex((e) => e.id === workoutExerciseId);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) return;
    const [a, b] = [list[i]!, list[j]!];
    await db.transaction('rw', db.workoutExercises, async () => {
      await workoutRepository.updateExercise(a.id, { order: b.order });
      await workoutRepository.updateExercise(b.id, { order: a.order });
    });
  },

  /** Guarda un orden nuevo de golpe (al arrastrar varios ejercicios en «Ordenar»). */
  async reorderExercises(workoutId: string, orderedIds: readonly string[]): Promise<void> {
    await db.transaction('rw', db.workoutExercises, async () => {
      const list = await workoutRepository.listExercises(workoutId);
      for (const e of list) {
        const i = orderedIds.indexOf(e.id);
        if (i >= 0 && e.order !== i) await workoutRepository.updateExercise(e.id, { order: i });
      }
    });
  },

  updateExercise(workoutExerciseId: string, changes: Partial<Pick<WorkoutExercise, 'notes' | 'restSec' | 'cardio'>>): Promise<number> {
    return workoutRepository.updateExercise(workoutExerciseId, changes);
  },

  setCurrentExercise(workoutId: string, workoutExerciseId: string | undefined): Promise<number> {
    return workoutRepository.update(workoutId, { currentWorkoutExerciseId: workoutExerciseId });
  },

  async addSet(workoutExerciseId: string): Promise<ExerciseSet> {
    const we = await workoutRepository.getExercise(workoutExerciseId);
    if (!we) throw new Error('Ejercicio no encontrado');
    const sets = await workoutRepository.listSetsOfWorkoutExercise(workoutExerciseId);
    const last = sets[sets.length - 1];
    const set = emptySet(we, (last?.order ?? -1) + 1);
    await workoutRepository.putSet(set);
    return set;
  },

  updateSet(setId: string, changes: Partial<Pick<ExerciseSet, 'weightKg' | 'reps' | 'rir' | 'rpe' | 'durationSec' | 'type' | 'notes'>>): Promise<number> {
    return workoutRepository.updateSet(setId, changes);
  },

  /** Completa o reabre una serie. Al completarla, los campos vacíos toman el valor sugerido. */
  async setCompleted(setId: string, completed: boolean): Promise<void> {
    const set = await workoutRepository.getSet(setId);
    if (!set) return;
    let fill = {};
    if (completed) {
      const siblings = await workoutRepository.listSetsOfWorkoutExercise(set.workoutExerciseId);
      const prev = await previousPerformance(set.exerciseId, set.workoutId);
      fill = fillFromSuggestion(set, suggestSetValues(set, siblings, prev?.sets));
    }
    await workoutRepository.updateSet(setId, { ...fill, completed, completedAt: completed ? nowIso() : null });
  },

  deleteSet(setId: string): Promise<void> {
    return workoutRepository.deleteSet(setId);
  },

  /** Sustituye las series pendientes por las de la última vez. Las completadas no se tocan. */
  async copyPrevious(workoutExerciseId: string): Promise<number> {
    const we = await workoutRepository.getExercise(workoutExerciseId);
    if (!we) return 0;
    const prev = await previousPerformance(we.exerciseId, we.workoutId);
    if (!prev?.sets.length) return 0;
    await db.transaction('rw', db.exerciseSets, async () => {
      const sets = await workoutRepository.listSetsOfWorkoutExercise(workoutExerciseId);
      const done = sets.filter((s) => s.completed);
      for (const s of sets.filter((x) => !x.completed)) await workoutRepository.deleteSet(s.id);
      let order = done.reduce((m, s) => Math.max(m, s.order + 1), 0);
      await workoutRepository.bulkPutSets(
        prev.sets.slice(done.length).map((p) => emptySet(we, order++, { weightKg: p.weightKg, reps: p.reps, durationSec: p.durationSec, type: p.type })),
      );
    });
    return prev.sets.length;
  },

  /**
   * Finaliza el entreno: descarta series vacías no completadas y ejercicios sin actividad,
   * calcula la duración, actualiza la sesión planificada y detecta récords.
   */
  async finish(workoutId: string, feedback?: WorkoutFeedback, notes?: string, durationOverrideSec?: number): Promise<{ records: PersonalRecord[] }> {
    return db.transaction('rw', WORKOUT_TABLES, async () => {
      const workout = await workoutRepository.get(workoutId);
      if (!workout || workout.status !== 'in_progress') throw new Error('El entrenamiento no está en curso');
      const exercises = await workoutRepository.listExercises(workoutId);
      const sets = await workoutRepository.listSets(workoutId);

      for (const s of sets) if (!s.completed) await workoutRepository.deleteSet(s.id);
      const kept = sets.filter((s) => s.completed);
      const keptExercises: WorkoutExercise[] = [];
      for (const we of exercises) {
        const active = we.snapshot.type === 'cardio' ? (we.cardio?.durationSec ?? 0) > 0 || (we.cardio?.distanceKm ?? 0) > 0 : kept.some((s) => s.workoutExerciseId === we.id);
        if (active) keptExercises.push(we);
        else await workoutRepository.deleteExercise(we.id);
      }
      if (keptExercises.length === 0) throw new Error('Registra al menos una serie o una actividad antes de finalizar');

      // En un entreno registrado a posteriori la duración la da el usuario, no el reloj.
      const durationSec = workout.loggedAfter
        ? Math.max(60, Math.round(durationOverrideSec ?? workout.durationSec ?? 3600))
        : Math.max(60, Math.round((Date.now() - Date.parse(workout.startedAt)) / 1000));
      // Un registro de hoy nunca termina en el futuro: si se alarga la duración, se adelanta el inicio.
      let startedAt = workout.startedAt;
      let endedAt = workout.loggedAfter ? new Date(Date.parse(startedAt) + durationSec * 1000).toISOString() : nowIso();
      if (workout.loggedAfter && endedAt > nowIso()) {
        endedAt = nowIso();
        startedAt = new Date(Date.parse(endedAt) - durationSec * 1000).toISOString();
      }
      if (workout.loggedAfter) for (const s of kept) await workoutRepository.updateSet(s.id, { completedAt: endedAt });
      const groups = groupsFromSnapshots(keptExercises.map((we) => we.snapshot));

      await workoutRepository.update(workoutId, {
        status: 'completed',
        startedAt,
        endedAt,
        durationSec,
        feedback,
        notes: notes?.trim() || undefined,
        kind: workout.scheduledSessionId ? workout.kind : inferSessionKind(groups),
        date: workout.loggedAfter ? workout.date : dateKeyOfInstant(workout.startedAt),
        currentWorkoutExerciseId: undefined,
      });
      if (workout.scheduledSessionId) await scheduleRepository.update(workout.scheduledSessionId, { status: 'completed', workoutId });

      // Récords frente al historial anterior.
      const prior = (await workoutRepository.listCompleted()).filter((w) => w.id !== workoutId && w.startedAt < startedAt);
      const priorIds = prior.map((w) => w.id);
      const historyEx = await workoutRepository.listExercisesForWorkouts(priorIds);
      const historySets = await workoutRepository.listSetsForWorkouts(priorIds);
      const candidates = detectRecords({ exercises: keptExercises, sets: kept }, { exercises: historyEx, sets: historySets });
      const records: PersonalRecord[] = candidates.map((c) => ({ ...c, id: createId(), workoutId, achievedAt: endedAt }));
      await recordRepository.bulkPut(records);
      await db.appState.delete('restTimer');
      return { records };
    });
  },

  /**
   * Abandona el entreno. Si tiene series registradas se conserva como «abandonado» (no cuenta en
   * la analítica); si no, se elimina. La sesión planificada vuelve a estar disponible.
   */
  async abandon(workoutId: string): Promise<'abandoned' | 'discarded'> {
    return db.transaction('rw', WORKOUT_TABLES, async () => {
      const workout = await workoutRepository.get(workoutId);
      if (!workout) return 'discarded';
      const sets = await workoutRepository.listSets(workoutId);
      const hasData = sets.some((s) => s.completed);
      if (workout.scheduledSessionId) await scheduleRepository.update(workout.scheduledSessionId, { status: 'planned', workoutId: undefined });
      await db.appState.delete('restTimer');
      if (hasData) {
        await workoutRepository.update(workoutId, { status: 'abandoned', endedAt: nowIso() });
        return 'abandoned';
      }
      await db.exerciseSets.where('workoutId').equals(workoutId).delete();
      await db.workoutExercises.where('workoutId').equals(workoutId).delete();
      await workoutRepository.delete(workoutId);
      return 'discarded';
    });
  },

  /** Elimina un entreno del historial y recalcula los récords. */
  async deleteWorkout(workoutId: string): Promise<void> {
    await db.transaction('rw', WORKOUT_TABLES, async () => {
      const workout = await workoutRepository.get(workoutId);
      if (!workout) return;
      if (workout.scheduledSessionId) {
        const s = await scheduleRepository.get(workout.scheduledSessionId);
        if (s?.workoutId === workoutId) await scheduleRepository.update(s.id, { status: 'planned', workoutId: undefined });
      }
      await db.exerciseSets.where('workoutId').equals(workoutId).delete();
      await db.workoutExercises.where('workoutId').equals(workoutId).delete();
      await workoutRepository.delete(workoutId);
      await workoutService.recomputeRecords();
    });
  },

  async updateCompleted(workoutId: string, changes: Partial<Pick<Workout, 'name' | 'notes' | 'feedback'>>): Promise<void> {
    await workoutRepository.update(workoutId, changes);
  },

  async recomputeRecords(): Promise<void> {
    const workouts = await workoutRepository.listAll();
    const records = recomputeAllRecords(workouts, await workoutRepository.listAllExercises(), await workoutRepository.listAllSets(), createId);
    await db.personalRecords.clear();
    await recordRepository.bulkPut(records);
  },

  /**
   * Entreno anterior comparable: misma plantilla del plan o, si no, mismo nombre.
   * Se usa para comparar sesiones equivalentes, nunca entrenos distintos entre sí.
   */
  async findPreviousComparable(workoutId: string): Promise<{ workout: Workout; exercises: WorkoutExercise[]; sets: ExerciseSet[] } | null> {
    const w = await workoutRepository.get(workoutId);
    if (!w) return null;
    const templateOf = async (x: Workout) => (x.scheduledSessionId ? ((await scheduleRepository.get(x.scheduledSessionId))?.templateId ?? null) : null);
    const tpl = await templateOf(w);
    const candidates = (await workoutRepository.listCompleted()).filter((x) => x.id !== w.id && x.startedAt < w.startedAt);
    for (const c of candidates) {
      const sameTemplate = tpl !== null && (await templateOf(c)) === tpl;
      const sameName = c.name.trim().toLowerCase() === w.name.trim().toLowerCase();
      if (sameTemplate || sameName) {
        return { workout: c, exercises: await workoutRepository.listExercises(c.id), sets: await workoutRepository.listSets(c.id) };
      }
    }
    return null;
  },

  countWorkingSets(sets: readonly ExerciseSet[]): number {
    return sets.filter(isWorkingSet).length;
  },
};
