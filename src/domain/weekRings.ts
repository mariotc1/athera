import { inRange, weeklyBuckets, type AnalyticsInput } from './analytics';
import { addDaysKey } from './dates';
import { isActiveSession } from './scheduling';
import type { DateKey, ScheduledSession } from './types';
import { workoutTotals } from './workoutMetrics';

/**
 * Anillos de la semana en curso (lunes-domingo), al estilo de los anillos de actividad.
 * Solo usan datos registrados; los objetivos salen de lo que el usuario ha decidido:
 *
 * - Días: días activos frente al objetivo semanal de días (el mismo que la racha).
 * - Series: series de trabajo frente a las planificadas esta semana. Sin plan, la referencia
 *   es la media de las 4 semanas anteriores con actividad. Sin historial, no hay objetivo.
 * - Minutos: tiempo entrenado frente a la duración estimada de las sesiones de la semana.
 *   Sin plan, días objetivo × duración por sesión indicada en el perfil (si existe).
 */
export type RingKey = 'days' | 'sets' | 'minutes';

export interface Ring {
  key: RingKey;
  value: number;
  /** null cuando no hay una referencia honesta con la que comparar. */
  target: number | null;
  /** Origen del objetivo, para explicarlo en la interfaz. */
  targetSource: 'goal' | 'plan' | 'average' | 'profile' | null;
}

export interface WeekRingsInput {
  data: AnalyticsInput;
  weekStart: DateKey;
  sessions: readonly ScheduledSession[];
  weeklyActiveTarget: number;
  /** Minutos por sesión del perfil de planificación, si el usuario los indicó. */
  minutesPerSession?: number;
}

export function ringProgress(ring: Ring): number {
  if (!ring.target) return 0;
  return Math.min(1, ring.value / ring.target);
}

export function weekRings({ data, weekStart, sessions, weeklyActiveTarget, minutesPerSession }: WeekRingsInput): Ring[] {
  const weekEnd = addDaysKey(weekStart, 6);
  const scoped = inRange(data, { from: weekStart, to: weekEnd });
  const totals = workoutTotals(scoped.exercises, scoped.sets);
  const activeDays = new Set(scoped.workouts.map((w) => w.date)).size;
  const minutes = Math.round(scoped.workouts.reduce((acc, w) => acc + (w.durationSec ?? 0), 0) / 60);

  const planned = sessions.filter((s) => s.date >= weekStart && s.date <= weekEnd && isActiveSession(s));
  const plannedSets = planned.reduce((acc, s) => acc + s.exercises.reduce((n, e) => n + (e.durationMin ? 0 : e.sets), 0), 0);
  const plannedMinutes = planned.reduce((acc, s) => acc + (s.estimatedMin ?? 0), 0);

  let setsTarget: number | null = plannedSets || null;
  let setsSource: Ring['targetSource'] = plannedSets ? 'plan' : null;
  if (!setsTarget) {
    const previous = weeklyBuckets(data, { from: addDaysKey(weekStart, -28), to: addDaysKey(weekStart, -1) }).filter((b) => b.workingSets > 0);
    if (previous.length) {
      setsTarget = Math.round(previous.reduce((acc, b) => acc + b.workingSets, 0) / previous.length);
      setsSource = 'average';
    }
  }

  let minutesTarget: number | null = plannedMinutes || null;
  let minutesSource: Ring['targetSource'] = plannedMinutes ? 'plan' : null;
  if (!minutesTarget && minutesPerSession) {
    minutesTarget = weeklyActiveTarget * minutesPerSession;
    minutesSource = 'profile';
  }

  return [
    { key: 'days', value: activeDays, target: weeklyActiveTarget, targetSource: 'goal' },
    { key: 'sets', value: totals.workingSets, target: setsTarget, targetSource: setsSource },
    { key: 'minutes', value: minutes, target: minutesTarget, targetSource: minutesSource },
  ];
}
