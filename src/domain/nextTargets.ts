import { exerciseProgress, type AnalyticsInput } from './analytics';
import { daysBetween } from './dates';
import type { DateKey, WorkoutExercise } from './types';

/**
 * Próximo objetivo por ejercicio con doble progresión: primero repeticiones, después peso.
 * - Si la última serie top llegó al techo del rango planificado (o a 12 sin rango), toca subir
 *   carga y volver al suelo del rango (u 8).
 * - Si no, toca una repetición más con el mismo peso.
 * Solo usa datos reales del último entreno; es una referencia, no una obligación.
 */
export interface NextTarget {
  exerciseId: string;
  name: string;
  last: { weightKg: number | null; reps: number; date: DateKey };
  next: { weightKg: number | null; reps: number };
  reason: 'more_reps' | 'more_weight';
  /** Sesiones seguidas sin mejorar la serie top (para avisar de estancamiento). */
  flatSessions: number;
}

const DEFAULT_TOP_REPS = 12;
const DEFAULT_RESET_REPS = 8;
/** Solo ejercicios hechos en las últimas semanas: lo antiguo no es una referencia fiable. */
const MAX_AGE_DAYS = 28;

export interface NextTargetsOptions {
  today: DateKey;
  /** Incremento de carga en kg según el ejercicio (mancuernas y barras suben distinto). */
  increment: (we: WorkoutExercise) => number;
  /** Ejercicios que conviene poner primero (por ejemplo, los de la próxima sesión). */
  priority?: readonly string[];
  limit?: number;
}

export function nextTargets(data: AnalyticsInput, { today, increment, priority = [], limit = 5 }: NextTargetsOptions): NextTarget[] {
  const dateOf = new Map(data.workouts.filter((w) => w.status === 'completed').map((w) => [w.id, w.date]));
  const latest = new Map<string, WorkoutExercise>();
  for (const e of data.exercises) {
    if (!dateOf.has(e.workoutId) || e.snapshot.type === 'cardio' || e.snapshot.type === 'duration') continue;
    const prev = latest.get(e.exerciseId);
    if (!prev || dateOf.get(e.workoutId)! >= dateOf.get(prev.workoutId)!) latest.set(e.exerciseId, e);
  }

  const out: NextTarget[] = [];
  for (const [exerciseId, we] of latest) {
    const points = exerciseProgress(exerciseId, data);
    const lastPoint = points[points.length - 1];
    if (!lastPoint || daysBetween(lastPoint.date, today) > MAX_AGE_DAYS) continue;
    const loaded = lastPoint.topWeightKg !== null;
    const reps = loaded ? (lastPoint.topWeightReps ?? 0) : lastPoint.maxReps;
    if (!reps) continue;
    const top = we.plannedRepsMax ?? DEFAULT_TOP_REPS;
    const floor = we.plannedRepsMin ?? DEFAULT_RESET_REPS;
    const bumpWeight = loaded && reps >= top;
    const next = bumpWeight ? { weightKg: lastPoint.topWeightKg! + increment(we), reps: floor } : { weightKg: lastPoint.topWeightKg, reps: reps + 1 };

    let flat = 0;
    for (let i = points.length - 1; i > 0; i--) {
      const a = points[i]!;
      const b = points[i - 1]!;
      const same = loaded ? (a.topWeightKg ?? 0) <= (b.topWeightKg ?? 0) && (a.topWeightReps ?? 0) <= (b.topWeightReps ?? 0) : a.maxReps <= b.maxReps;
      if (!same) break;
      flat += 1;
    }
    out.push({ exerciseId, name: we.snapshot.nameEs, last: { weightKg: lastPoint.topWeightKg, reps, date: lastPoint.date }, next, reason: bumpWeight ? 'more_weight' : 'more_reps', flatSessions: flat });
  }

  const rank = (id: string) => {
    const i = priority.indexOf(id);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  return out.sort((a, b) => rank(a.exerciseId) - rank(b.exerciseId) || b.last.date.localeCompare(a.last.date) || a.name.localeCompare(b.name, 'es')).slice(0, limit);
}
