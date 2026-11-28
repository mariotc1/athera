import type { ExerciseSet, ExerciseSnapshot, SetType, WorkoutExercise } from './types';

/**
 * Metodología de cálculo (ver docs/METHODOLOGY.md):
 * - Solo cuentan las series COMPLETADAS.
 * - Las series de calentamiento nunca cuentan como series de trabajo ni suman volumen.
 * - Volumen = peso (kg) × repeticiones, solo en ejercicios de peso y repeticiones.
 * - El cardio nunca se mezcla con el volumen de fuerza.
 */
export const WORKING_SET_TYPES: readonly SetType[] = ['working', 'drop', 'failure'];

export function isWorkingSet(s: Pick<ExerciseSet, 'completed' | 'type'>): boolean {
  return s.completed && WORKING_SET_TYPES.includes(s.type);
}

export function setVolumeKg(s: Pick<ExerciseSet, 'weightKg' | 'reps'>): number {
  if (s.weightKg === null || s.reps === null || s.weightKg <= 0 || s.reps <= 0) return 0;
  return s.weightKg * s.reps;
}

/** Máximo número de repeticiones con el que se calcula un e1RM fiable. */
export const E1RM_MAX_REPS = 12;

/**
 * 1RM estimado (fórmula de Epley). Devuelve null si la serie no es apta:
 * sin peso, sin repeticiones o con más de 12 repeticiones (la estimación pierde fiabilidad).
 * Es una ESTIMACIÓN: nunca debe mostrarse como un máximo real probado.
 */
export function estimatedOneRepMax(weightKg: number | null, reps: number | null): number | null {
  if (weightKg === null || reps === null || weightKg <= 0 || reps <= 0 || reps > E1RM_MAX_REPS) return null;
  if (reps === 1) return weightKg;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export interface WorkoutTotals {
  completedExercises: number;
  workingSets: number;
  warmupSets: number;
  totalReps: number;
  volumeKg: number;
  cardioSeconds: number;
  cardioDistanceKm: number;
}

function exerciseDone(we: WorkoutExercise, sets: readonly ExerciseSet[]): boolean {
  if (we.snapshot.type === 'cardio') return (we.cardio?.durationSec ?? 0) > 0 || (we.cardio?.distanceKm ?? 0) > 0;
  return sets.some((s) => s.workoutExerciseId === we.id && s.completed);
}

export function workoutTotals(exercises: readonly WorkoutExercise[], sets: readonly ExerciseSet[]): WorkoutTotals {
  const byType = new Map(exercises.map((e) => [e.id, e.snapshot.type]));
  const totals: WorkoutTotals = { completedExercises: 0, workingSets: 0, warmupSets: 0, totalReps: 0, volumeKg: 0, cardioSeconds: 0, cardioDistanceKm: 0 };
  for (const s of sets) {
    if (!s.completed) continue;
    if (s.type === 'warmup') {
      totals.warmupSets += 1;
      continue;
    }
    totals.workingSets += 1;
    totals.totalReps += s.reps ?? 0;
    if (byType.get(s.workoutExerciseId) === 'weight_reps') totals.volumeKg += setVolumeKg(s);
  }
  for (const we of exercises) {
    if (exerciseDone(we, sets)) totals.completedExercises += 1;
    if (we.snapshot.type === 'cardio') {
      totals.cardioSeconds += we.cardio?.durationSec ?? 0;
      totals.cardioDistanceKm += we.cardio?.distanceKm ?? 0;
    }
  }
  totals.volumeKg = Math.round(totals.volumeKg * 10) / 10;
  totals.cardioDistanceKm = Math.round(totals.cardioDistanceKm * 100) / 100;
  return totals;
}

/** Ejercicios realizados (con alguna serie completada o métrica de cardio). */
export function completedExerciseIds(exercises: readonly WorkoutExercise[], sets: readonly ExerciseSet[]): Set<string> {
  return new Set(exercises.filter((we) => exerciseDone(we, sets)).map((we) => we.id));
}

/** Resumen textual de una serie: "60 kg × 8", "× 12", "45 s". */
export function describeSet(s: Pick<ExerciseSet, 'weightKg' | 'reps' | 'durationSec'>, snapshot: Pick<ExerciseSnapshot, 'type'>, formatKg: (kg: number) => string): string {
  if (snapshot.type === 'duration') return s.durationSec ? `${s.durationSec} s` : '—';
  if (snapshot.type === 'bodyweight_reps') {
    const extra = s.weightKg && s.weightKg > 0 ? ` (+${formatKg(s.weightKg)})` : '';
    return s.reps ? `${s.reps} reps${extra}` : '—';
  }
  if (s.weightKg === null && s.reps === null) return '—';
  return `${s.weightKg !== null ? formatKg(s.weightKg) : '—'} × ${s.reps ?? '—'}`;
}
