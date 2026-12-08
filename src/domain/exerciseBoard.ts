import { exerciseProgress, type AnalyticsInput, type ExerciseSessionPoint } from './analytics';
import { MUSCLE_GROUP, MUSCULAR_GROUPS } from './muscles';
import type { DateKey, TrainingGroup } from './types';

/**
 * Tus ejercicios clasificados por grupo muscular, con lo que importa de un vistazo:
 * tu mejor peso real (nunca un 1RM estimado), la última vez y si subiste o bajaste.
 */
export interface BoardEntry {
  exerciseId: string;
  name: string;
  group: TrainingGroup;
  sessions: number;
  /** Serie más pesada registrada (en ejercicios sin carga, más repeticiones). */
  best: { weightKg: number | null; reps: number; date: DateKey };
  last: { weightKg: number | null; reps: number; date: DateKey };
  /** Diferencia de la última sesión frente a la anterior: kg si hay carga, si no repeticiones. */
  delta: number | null;
}

export interface BoardSection {
  group: TrainingGroup;
  entries: BoardEntry[];
}

const loadOf = (p: ExerciseSessionPoint) => ({ weightKg: p.topWeightKg, reps: p.topWeightKg !== null ? (p.topWeightReps ?? 0) : p.maxReps, date: p.date });

function better(a: BoardEntry['best'], b: BoardEntry['best']): boolean {
  if ((b.weightKg ?? 0) !== (a.weightKg ?? 0)) return (b.weightKg ?? 0) > (a.weightKg ?? 0);
  return b.reps > a.reps;
}

export function exerciseBoard(data: AnalyticsInput): BoardSection[] {
  // El nombre y el grupo salen de la aparición más reciente (las instantáneas conservan el histórico).
  const dateOf = new Map(data.workouts.filter((w) => w.status === 'completed').map((w) => [w.id, w.date]));
  const latest = new Map<string, AnalyticsInput['exercises'][number]>();
  for (const e of data.exercises) {
    if (!dateOf.has(e.workoutId) || e.snapshot.type === 'cardio') continue;
    const prev = latest.get(e.exerciseId);
    if (!prev || dateOf.get(e.workoutId)! >= dateOf.get(prev.workoutId)!) latest.set(e.exerciseId, e);
  }

  const byGroup = new Map<TrainingGroup, BoardEntry[]>();
  for (const [exerciseId, we] of latest) {
    const points = exerciseProgress(exerciseId, data);
    if (!points.length) continue;
    const loads = points.map(loadOf);
    const best = loads.reduce((a, b) => (better(a, b) ? b : a));
    const last = loads[loads.length - 1]!;
    const before = loads[loads.length - 2];
    const delta = !before ? null : last.weightKg !== null && before.weightKg !== null ? last.weightKg - before.weightKg : last.weightKg === null && before.weightKg === null ? last.reps - before.reps : null;
    const muscle = we.snapshot.primaryMuscles[0];
    const group = muscle ? MUSCLE_GROUP[muscle] : 'full_body';
    byGroup.set(group, [...(byGroup.get(group) ?? []), { exerciseId, name: we.snapshot.nameEs, group, sessions: points.length, best, last, delta }]);
  }

  const order = [...MUSCULAR_GROUPS, 'full_body', 'mobility', 'cardio'] as TrainingGroup[];
  return [...byGroup]
    .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
    .map(([group, entries]) => ({ group, entries: entries.sort((a, b) => b.last.date.localeCompare(a.last.date) || a.name.localeCompare(b.name, 'es')) }));
}
