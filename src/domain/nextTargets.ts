import { exerciseProgress, type AnalyticsInput } from './analytics';
import { daysBetween } from './dates';
import type { DateKey, ExerciseSnapshot, WorkoutExercise } from './types';

/**
 * Próximo objetivo por ejercicio con doble progresión: primero repeticiones, después peso.
 * - Si todas las series con el peso más alto llegaron al techo del rango planificado (o a 12 sin
 *   rango), toca subir carga y volver al suelo del rango (u 8).
 * - Si la primera llegó al techo pero las demás no, se mantiene el peso: el objetivo es hacer el
 *   techo en todas las series (subir antes de tiempo hace que las siguientes se caigan).
 * - Si no, una repetición más con el mismo peso (y, si se quedó por debajo del suelo del rango,
 *   el objetivo es volver a él).
 * El incremento de carga depende del material y del peso: subir 2 kg en unas elevaciones con
 * 6 kg es un salto enorme; en una sentadilla con 80 kg, 5 kg es razonable.
 * Solo usa datos reales del último entreno; es una referencia, no una obligación.
 */
export interface NextTarget {
  exerciseId: string;
  name: string;
  last: { weightKg: number | null; reps: number; date: DateKey };
  next: { weightKg: number | null; reps: number };
  reason: 'more_reps' | 'more_weight' | 'all_sets' | 'deload';
  /** Sesiones seguidas sin mejorar la serie top (para avisar de estancamiento). */
  flatSessions: number;
}

const DEFAULT_TOP_REPS = 12;
const DEFAULT_RESET_REPS = 8;
/** Solo ejercicios hechos en las últimas semanas: lo antiguo no es una referencia fiable. */
const MAX_AGE_DAYS = 28;

export interface NextTargetsOptions {
  today: DateKey;
  /** Incremento de carga en kg según el ejercicio y el peso actual (ver `loadIncrementKg`). */
  increment: (we: WorkoutExercise, weightKg: number) => number;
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
    // Series efectivas del último día con el peso más alto: todas deben llegar al techo.
    const working = data.sets.filter((s) => s.workoutExerciseId === we.id && s.completed && s.type !== 'warmup' && (s.reps ?? 0) > 0);
    const atTop = loaded ? working.filter((s) => s.weightKg === lastPoint.topWeightKg) : working;
    const weakest = atTop.length ? Math.min(...atTop.map((s) => s.reps ?? 0)) : reps;
    const bumpWeight = loaded && reps >= top && weakest >= top;
    const allSets = loaded && reps >= top && weakest < top;
    const weightKg = lastPoint.topWeightKg;
    const next = bumpWeight
      ? { weightKg: weightKg! + increment(we, weightKg!), reps: floor }
      : allSets
        ? { weightKg, reps: top }
        : { weightKg, reps: reps < floor && loaded ? floor : reps + 1 };

    let flat = 0;
    for (let i = points.length - 1; i > 0; i--) {
      const a = points[i]!;
      const b = points[i - 1]!;
      const same = loaded ? (a.topWeightKg ?? 0) <= (b.topWeightKg ?? 0) && (a.topWeightReps ?? 0) <= (b.topWeightReps ?? 0) : a.maxReps <= b.maxReps;
      if (!same) break;
      flat += 1;
    }
    out.push({ exerciseId, name: we.snapshot.nameEs, last: { weightKg: lastPoint.topWeightKg, reps, date: lastPoint.date }, next, reason: bumpWeight ? 'more_weight' : allSets ? 'all_sets' : 'more_reps', flatSessions: flat });
  }

  const rank = (id: string) => {
    const i = priority.indexOf(id);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  return out.sort((a, b) => rank(a.exerciseId) - rank(b.exerciseId) || b.last.date.localeCompare(a.last.date) || a.name.localeCompare(b.name, 'es')).slice(0, limit);
}

/** Qué toca la próxima vez, en dos palabras (mismo texto en el entreno, el resumen y Coach). */
export const TARGET_HINT: Record<NextTarget['reason'], string> = {
  more_reps: '+1 repetición',
  more_weight: 'sube peso',
  all_sets: 'todas las series',
  deload: 'descarga: sin forzar',
};

/** En una semana de descarga no se progresa: el mismo peso y las mismas repeticiones que la última vez. */
export function deloadTarget(t: NextTarget): NextTarget {
  return { ...t, next: { weightKg: t.last.weightKg, reps: t.last.reps }, reason: 'deload' };
}

const LB = 0.45359237;

/**
 * Incremento de carga razonable en kg:
 * - mancuernas: 1 kg hasta 10 kg (ahí 2 kg es un 20 % o más), 2 kg a partir de ahí;
 * - barra en pierna y bisagras (sentadilla, peso muerto, hip thrust) con 40 kg o más: 5 kg;
 * - resto (barra de torso, máquinas, poleas): 2,5 kg;
 * - en libras: 5 lb (10 lb en barra de pierna pesada).
 */
export function loadIncrementKg(snapshot: Pick<ExerciseSnapshot, 'equipment' | 'category' | 'primaryMuscles'>, weightKg: number, unit: 'kg' | 'lb' = 'kg'): number {
  const lowerBarbell =
    snapshot.equipment.includes('barbell') && (snapshot.category === 'legs' || snapshot.category === 'glutes' || snapshot.primaryMuscles.some((m) => m === 'quads' || m === 'hamstrings' || m === 'glutes'));
  if (unit === 'lb') return (lowerBarbell && weightKg >= 40 ? 10 : 5) * LB;
  if (snapshot.equipment.includes('dumbbell') && !snapshot.equipment.includes('barbell')) return weightKg <= 10 ? 1 : 2;
  if (lowerBarbell && weightKg >= 40) return 5;
  return 2.5;
}
