import { addDaysKey, daysBetween, hoursBetween, weekStartOf } from './dates';
import { estimatedOneRepMax, isWorkingSet } from './workoutMetrics';
import { classifySet, countsAsEffective, inRange, muscleStats, type AnalyticsInput, type EffortSettings } from './analytics';
import { recoveryState, recoveryWindowHours, type RecoveryState } from './recovery';
import { MUSCLE_SIZE, type MuscleSize } from './muscles';
import type { DateKey, MuscleId } from './types';

export interface MuscleHistoryItem {
  workoutId: string;
  date: DateKey;
  exerciseId: string;
  exerciseName: string;
  role: 'primary' | 'secondary';
  workingSets: number;
  topSet: { weightKg: number | null; reps: number | null } | null;
}

export interface MuscleDetail {
  muscle: MuscleId;
  lastTrained: DateKey | null;
  daysSince: number | null;
  hoursSince: number | null;
  windowHours: number | null;
  recovery: RecoveryState;
  sessionsThisWeek: number;
  sessionsThisMonth: number;
  workingSets30d: number;
  /** Series ponderadas de los últimos 7 días (principal = 1, secundario = fracción), sus sesiones y el rango habitual. */
  weekSets: number;
  weekSessions: number;
  weekRange: [number, number];
  effectiveSets30d: number;
  history: MuscleHistoryItem[];
  /** Tendencia del ejercicio principal más frecuente (e1RM estimado, últimas 8 semanas). */
  trend: { exerciseId: string; exerciseName: string; first: number; last: number; sessions: number } | null;
  recommendations: string[];
}

/**
 * Series semanales que suelen bastar para progresar, por tamaño del músculo (orientativo; los
 * músculos pequeños reciben además mucho trabajo indirecto).
 */
export const WEEKLY_SETS: Record<MuscleSize, [number, number]> = { small: [6, 14], medium: [10, 20], large: [10, 20] };

export function muscleDetail(
  muscle: MuscleId,
  data: AnalyticsInput,
  effort: EffortSettings,
  today: DateKey,
  now: Date,
  recoveryMultiplier: number,
): MuscleDetail {
  const completed = data.workouts.filter((w) => w.status === 'completed');
  const workoutById = new Map(completed.map((w) => [w.id, w]));
  const relevant = data.exercises.filter((e) => workoutById.has(e.workoutId) && e.snapshot.type !== 'cardio' && (e.snapshot.primaryMuscles.includes(muscle) || e.snapshot.secondaryMuscles.includes(muscle)));

  const history: MuscleHistoryItem[] = [];
  for (const we of relevant) {
    const sets = data.sets.filter((s) => s.workoutExerciseId === we.id && isWorkingSet(s));
    if (!sets.length) continue;
    const top = sets.reduce((a, s) => ((s.weightKg ?? 0) > (a.weightKg ?? 0) || ((s.weightKg ?? 0) === (a.weightKg ?? 0) && (s.reps ?? 0) > (a.reps ?? 0)) ? s : a), sets[0]!);
    const w = workoutById.get(we.workoutId)!;
    history.push({
      workoutId: w.id,
      date: w.date,
      exerciseId: we.exerciseId,
      exerciseName: we.snapshot.nameEs,
      role: we.snapshot.primaryMuscles.includes(muscle) ? 'primary' : 'secondary',
      workingSets: sets.length,
      topSet: { weightKg: top.weightKg, reps: top.reps },
    });
  }
  history.sort((a, b) => b.date.localeCompare(a.date));

  const primaryDates = new Set(history.filter((h) => h.role === 'primary').map((h) => `${h.date}|${h.workoutId}`));
  const sessionsSince = (from: DateKey) => [...primaryDates].filter((k) => k.split('|')[0]! >= from).length;

  const weekSets = muscleStats(inRange(data, { from: addDaysKey(today, -6), to: today }), effort).get(muscle)!.workingSets;
  const scoped30 = inRange(data, { from: addDaysKey(today, -29), to: today });
  const st30 = muscleStats(scoped30, effort).get(muscle)!;
  const all = muscleStats(data, effort).get(muscle)!;
  const lastTrained = all.lastTrained;
  const hoursSince = all.lastTrainedAt ? Math.max(0, Math.round(hoursBetween(all.lastTrainedAt, now))) : null;
  const energy = lastTrained ? (completed.find((w) => w.date === lastTrained)?.feedback?.energy ?? null) : null;
  const windowHours = lastTrained ? recoveryWindowHours(muscle, { sets: all.lastSessionSets, avgRir: all.lastSessionAvgRir, energy, multiplier: recoveryMultiplier }) : null;

  // Tendencia del ejercicio principal más usado en las últimas 8 semanas.
  const since = addDaysKey(today, -56);
  const counts = new Map<string, number>();
  for (const h of history) if (h.role === 'primary' && h.date >= since) counts.set(h.exerciseId, (counts.get(h.exerciseId) ?? 0) + 1);
  const mainId = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  let trend: MuscleDetail['trend'] = null;
  if (mainId) {
    const points = relevant
      .filter((we) => we.exerciseId === mainId && workoutById.get(we.workoutId)!.date >= since)
      .map((we) => {
        const best = Math.max(0, ...data.sets.filter((s) => s.workoutExerciseId === we.id && isWorkingSet(s)).map((s) => estimatedOneRepMax(s.weightKg, s.reps) ?? 0));
        return { date: workoutById.get(we.workoutId)!.date, best };
      })
      .filter((p) => p.best > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
    if (points.length >= 2) {
      trend = { exerciseId: mainId, exerciseName: history.find((h) => h.exerciseId === mainId)!.exerciseName, first: points[0]!.best, last: points[points.length - 1]!.best, sessions: points.length };
    }
  }

  const daysSince = lastTrained ? daysBetween(lastTrained, today) : null;
  const recovery = recoveryState(hoursSince, windowHours ?? 48);
  const recommendations: string[] = [];
  if (lastTrained === null) recommendations.push('Aún no hay entrenamientos registrados para este músculo.');
  else {
    if (daysSince !== null && daysSince >= 10) recommendations.push(`Hace ${daysSince} días que no lo entrenas. Si no es a propósito, mételo en tu próxima sesión.`);
    const perWeek = sessionsSince(addDaysKey(today, -27)) / 4;
    if (daysSince !== null && daysSince < 10 && perWeek < 1) recommendations.push('Este mes lo has entrenado menos de una vez por semana. Para progresar suele ir mejor entre 1 y 3 veces.');
    if (perWeek >= 1 && perWeek <= 3 && recovery !== 'recent') recommendations.push('Lo entrenas con una frecuencia buena para progresar.');
    if (st30.workingSets > 0 && st30.unknownEffortSets / st30.workingSets > 0.5) recommendations.push('Apunta el RIR (las repeticiones que te quedaban) y afinaré estos cálculos.');
    if (trend && trend.last > trend.first * 1.02) recommendations.push(`Vas a más en ${trend.exerciseName}: tu fuerza estimada ha subido estas semanas.`);
  }

  return {
    muscle,
    lastTrained,
    daysSince,
    hoursSince,
    windowHours,
    recovery,
    sessionsThisWeek: sessionsSince(weekStartOf(today)),
    sessionsThisMonth: sessionsSince(addDaysKey(today, -29)),
    workingSets30d: st30.workingSets,
    weekSets,
    weekSessions: sessionsSince(addDaysKey(today, -6)),
    weekRange: WEEKLY_SETS[MUSCLE_SIZE[muscle]],
    effectiveSets30d: st30.effectiveSets,
    history: history.slice(0, 8),
    trend,
    recommendations,
  };
}

// Reexportado para la UI (clasificación de esfuerzo).
export { classifySet, countsAsEffective };
