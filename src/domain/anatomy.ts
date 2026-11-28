import { addDaysKey, daysBetween, hoursBetween, weekStartOf } from './dates';
import { estimatedOneRepMax, isWorkingSet } from './workoutMetrics';
import { classifySet, countsAsEffective, inRange, muscleStats, type AnalyticsInput, type EffortSettings } from './analytics';
import { recoveryState, recoveryWindowHours, type RecoveryState } from './recovery';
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
  effectiveSets30d: number;
  history: MuscleHistoryItem[];
  /** Tendencia del ejercicio principal más frecuente (e1RM estimado, últimas 8 semanas). */
  trend: { exerciseId: string; exerciseName: string; first: number; last: number; sessions: number } | null;
  recommendations: string[];
}

/** Series efectivas por músculo en un rango (para el mapa de calor). */
export function muscleHeat(data: AnalyticsInput, effort: EffortSettings, from: DateKey, to: DateKey): Map<MuscleId, number> {
  const stats = muscleStats(inRange(data, { from, to }), effort);
  return new Map([...stats.values()].map((s) => [s.muscle, s.effectiveSets]));
}

/** Nivel de calor 0-4 relativo al músculo más trabajado (mínimo de referencia: 10 series). */
export function heatLevel(value: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0) return 0;
  const ref = Math.max(10, max);
  const r = value / ref;
  if (r < 0.25) return 1;
  if (r < 0.5) return 2;
  if (r < 0.75) return 3;
  return 4;
}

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
    if (recovery === 'recent') recommendations.push('El último estímulo es reciente. Si vuelves a entrenarlo pronto, valora reducir el volumen.');
    if (daysSince !== null && daysSince >= 10) recommendations.push(`Llevas ${daysSince} días sin trabajarlo. Si no es intencionado, inclúyelo en tus próximas sesiones.`);
    const perWeek = sessionsSince(addDaysKey(today, -27)) / 4;
    if (daysSince !== null && daysSince < 10 && perWeek < 1) recommendations.push('Frecuencia baja en el último mes (menos de una sesión semanal como músculo principal).');
    if (perWeek >= 1 && perWeek <= 3 && recovery !== 'recent') recommendations.push('Frecuencia semanal dentro de un rango habitual para progresar.');
    if (st30.workingSets > 0 && st30.unknownEffortSets / st30.workingSets > 0.5) recommendations.push('Registra el RIR de tus series para que el análisis de esfuerzo sea más preciso.');
    if (trend && trend.last > trend.first * 1.02) recommendations.push(`Tu 1RM estimado en ${trend.exerciseName} ha mejorado en las últimas semanas.`);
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
    effectiveSets30d: st30.effectiveSets,
    history: history.slice(0, 8),
    trend,
    recommendations,
  };
}

// Reexportado para la UI (clasificación de esfuerzo).
export { classifySet, countsAsEffective };
