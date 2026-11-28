import { estimatedOneRepMax, isWorkingSet, setVolumeKg } from './workoutMetrics';
import type { ExerciseSet, PersonalRecord, PersonalRecordType, Workout, WorkoutExercise } from './types';

/**
 * Detección de récords personales.
 *
 * Reglas para evitar falsos récords:
 * - Solo series de trabajo completadas (nunca calentamiento).
 * - Solo se compara con historial previo del MISMO ejercicio; la primera vez que se realiza un
 *   ejercicio no se anuncia como récord (no hay referencia comparable).
 * - Peso máximo y e1RM solo para ejercicios de peso y repeticiones.
 * - «Más repeticiones a un peso» exige haber hecho antes ese mismo peso exacto.
 * - e1RM solo con series de 1 a 12 repeticiones.
 * - El volumen de sesión compara la suma del ejercicio en la sesión.
 */
export interface RecordCandidate {
  exerciseId: string;
  exerciseName: string;
  type: PersonalRecordType;
  value: number;
  previousValue: number;
  weightKg?: number;
  reps?: number;
  setId?: string;
}

interface ExerciseBest {
  maxWeight: number;
  maxE1rm: number;
  maxSessionVolume: number;
  repsAtWeight: Map<number, number>;
}

const weightKey = (kg: number) => Math.round(kg * 100) / 100;

function emptyBest(): ExerciseBest {
  return { maxWeight: 0, maxE1rm: 0, maxSessionVolume: 0, repsAtWeight: new Map() };
}

function absorb(best: ExerciseBest, sets: readonly ExerciseSet[], countWeight: boolean): void {
  let volume = 0;
  for (const s of sets) {
    if (!isWorkingSet(s) || !s.reps) continue;
    const w = s.weightKg ?? 0;
    if (countWeight && w > 0) {
      best.maxWeight = Math.max(best.maxWeight, w);
      const e = estimatedOneRepMax(w, s.reps);
      if (e !== null) best.maxE1rm = Math.max(best.maxE1rm, e);
      volume += setVolumeKg(s);
    }
    const k = weightKey(w);
    best.repsAtWeight.set(k, Math.max(best.repsAtWeight.get(k) ?? 0, s.reps));
  }
  best.maxSessionVolume = Math.max(best.maxSessionVolume, volume);
}

/**
 * Compara las series de un entreno con el historial anterior y devuelve los récords nuevos
 * (como mucho uno de cada tipo por ejercicio: el mejor).
 */
export function detectRecords(
  current: { exercises: readonly WorkoutExercise[]; sets: readonly ExerciseSet[] },
  history: { exercises: readonly WorkoutExercise[]; sets: readonly ExerciseSet[] },
): RecordCandidate[] {
  const result: RecordCandidate[] = [];
  const byExercise = new Map<string, WorkoutExercise[]>();
  for (const we of current.exercises) {
    if (we.snapshot.type !== 'weight_reps' && we.snapshot.type !== 'bodyweight_reps') continue;
    byExercise.set(we.exerciseId, [...(byExercise.get(we.exerciseId) ?? []), we]);
  }

  for (const [exerciseId, wes] of byExercise) {
    const isWeighted = wes[0]!.snapshot.type === 'weight_reps';
    const prevWes = history.exercises.filter((h) => h.exerciseId === exerciseId);
    if (prevWes.length === 0) continue;
    const best = emptyBest();
    const prevByWorkout = new Map<string, ExerciseSet[]>();
    const prevIds = new Set(prevWes.map((h) => h.id));
    for (const s of history.sets) if (prevIds.has(s.workoutExerciseId)) prevByWorkout.set(s.workoutId, [...(prevByWorkout.get(s.workoutId) ?? []), s]);
    for (const sets of prevByWorkout.values()) absorb(best, sets, isWeighted);
    if (best.repsAtWeight.size === 0) continue; // historial sin series válidas: no comparable

    const ids = new Set(wes.map((w) => w.id));
    const sets = current.sets.filter((s) => ids.has(s.workoutExerciseId) && isWorkingSet(s) && s.reps);
    const name = wes[0]!.snapshot.nameEs;

    if (isWeighted) {
      const top = sets.reduce<ExerciseSet | null>((a, s) => ((s.weightKg ?? 0) > (a?.weightKg ?? 0) ? s : a), null);
      if (top && (top.weightKg ?? 0) > best.maxWeight && best.maxWeight > 0) {
        result.push({ exerciseId, exerciseName: name, type: 'max_weight', value: top.weightKg!, previousValue: best.maxWeight, weightKg: top.weightKg!, reps: top.reps!, setId: top.id });
      }
      let topE: { s: ExerciseSet; e: number } | null = null;
      for (const s of sets) {
        const e = estimatedOneRepMax(s.weightKg, s.reps);
        if (e !== null && (!topE || e > topE.e)) topE = { s, e };
      }
      if (topE && best.maxE1rm > 0 && topE.e > best.maxE1rm) {
        result.push({ exerciseId, exerciseName: name, type: 'e1rm', value: topE.e, previousValue: best.maxE1rm, weightKg: topE.s.weightKg!, reps: topE.s.reps!, setId: topE.s.id });
      }
      const volume = sets.reduce((acc, s) => acc + setVolumeKg(s), 0);
      if (best.maxSessionVolume > 0 && volume > best.maxSessionVolume) {
        result.push({ exerciseId, exerciseName: name, type: 'session_volume', value: Math.round(volume * 10) / 10, previousValue: best.maxSessionVolume });
      }
    }

    let topReps: { s: ExerciseSet; prev: number } | null = null;
    for (const s of sets) {
      const prev = best.repsAtWeight.get(weightKey(s.weightKg ?? 0));
      if (prev === undefined || s.reps! <= prev) continue;
      if (!topReps || s.reps! - prev > topReps.s.reps! - topReps.prev) topReps = { s, prev };
    }
    if (topReps) {
      result.push({ exerciseId, exerciseName: name, type: 'max_reps_at_weight', value: topReps.s.reps!, previousValue: topReps.prev, weightKg: topReps.s.weightKg ?? 0, reps: topReps.s.reps!, setId: topReps.s.id });
    }
  }
  return result;
}

/** Recalcula todos los récords en orden cronológico (tras importar o borrar entrenamientos). */
export function recomputeAllRecords(
  workouts: readonly Workout[],
  exercises: readonly WorkoutExercise[],
  sets: readonly ExerciseSet[],
  createId: () => string,
): PersonalRecord[] {
  const completed = workouts.filter((w) => w.status === 'completed').sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const records: PersonalRecord[] = [];
  const histEx: WorkoutExercise[] = [];
  const histSets: ExerciseSet[] = [];
  for (const w of completed) {
    const wEx = exercises.filter((e) => e.workoutId === w.id);
    const wSets = sets.filter((s) => s.workoutId === w.id);
    for (const c of detectRecords({ exercises: wEx, sets: wSets }, { exercises: histEx, sets: histSets })) {
      records.push({ ...c, id: createId(), workoutId: w.id, achievedAt: w.endedAt ?? w.startedAt });
    }
    histEx.push(...wEx);
    histSets.push(...wSets);
  }
  return records;
}
