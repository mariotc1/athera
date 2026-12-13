import { inRange, type AnalyticsInput } from './analytics';
import { addDaysKey } from './dates';
import { weeklyGoalProgress } from './goals';
import { isActiveSession } from './scheduling';
import type { DateKey, ScheduledSession, WeeklyGoal } from './types';

/**
 * Anillos de la semana en curso (lunes-domingo), al estilo de los anillos de actividad. Tres
 * fijos y solo con datos registrados:
 *
 * - Días: días activos frente a tu objetivo semanal de días (el mismo que la racha).
 * - Minutos: tiempo entrenado frente a lo que fijes a mano o, si no, a la duración estimada de las
 *   sesiones de la semana (sin plan, días objetivo × duración por sesión indicada en el perfil).
 * - Objetivos: lo que llevas de los objetivos que tú eliges (dos días de pierna, dos de cardio…),
 *   cada uno hasta su tope. Sin objetivos, el anillo invita a crear uno.
 */
export type RingKey = 'days' | 'minutes' | 'goals';

export interface Ring {
  key: RingKey;
  value: number;
  /** null cuando no hay una referencia honesta con la que comparar. */
  target: number | null;
  /** Origen del objetivo, para explicarlo en la interfaz. */
  targetSource: 'goal' | 'plan' | 'profile' | 'custom' | 'manual' | null;
}

export interface WeekRingsInput {
  data: AnalyticsInput;
  weekStart: DateKey;
  sessions: readonly ScheduledSession[];
  weeklyActiveTarget: number;
  /** Minutos por sesión del perfil de planificación, si el usuario los indicó. */
  minutesPerSession?: number;
  /** Minutos fijados a mano por el usuario: mandan sobre el plan y el perfil. */
  minutesTarget?: number | null;
  goals?: readonly WeeklyGoal[];
}

/** Máximo de objetivos propios: más de cuatro anillos de detalle dejan de leerse de un vistazo. */
export const MAX_CUSTOM_GOALS = 4;

/** Objetivos propios: los fijos (días) no cuentan aquí. */
export const customGoals = (goals: readonly WeeklyGoal[]) => goals.filter((g) => g.active && g.type !== 'active_days');

export function ringProgress(ring: Ring): number {
  if (!ring.target) return 0;
  return Math.min(1, ring.value / ring.target);
}

export function weekRings({ data, weekStart, sessions, weeklyActiveTarget, minutesPerSession, minutesTarget: manual, goals = [] }: WeekRingsInput): Ring[] {
  const weekEnd = addDaysKey(weekStart, 6);
  const scoped = inRange(data, { from: weekStart, to: weekEnd });
  const activeDays = new Set(scoped.workouts.map((w) => w.date)).size;
  const minutes = Math.round(scoped.workouts.reduce((acc, w) => acc + (w.durationSec ?? 0), 0) / 60);

  const planned = sessions.filter((s) => s.date >= weekStart && s.date <= weekEnd && isActiveSession(s));
  const plannedMinutes = planned.reduce((acc, s) => acc + (s.estimatedMin ?? 0), 0);
  let minutesTarget: number | null = plannedMinutes || null;
  let minutesSource: Ring['targetSource'] = plannedMinutes ? 'plan' : null;
  if (!minutesTarget && minutesPerSession) {
    minutesTarget = weeklyActiveTarget * minutesPerSession;
    minutesSource = 'profile';
  }
  if (manual) {
    minutesTarget = manual;
    minutesSource = 'manual';
  }

  const progress = weeklyGoalProgress(customGoals(goals), weekStart, data);
  const goalsTarget = progress.reduce((n, p) => n + p.target, 0);
  const goalsValue = progress.reduce((n, p) => n + Math.min(p.current, p.target), 0);

  return [
    { key: 'days', value: activeDays, target: weeklyActiveTarget, targetSource: 'goal' },
    { key: 'minutes', value: minutes, target: minutesTarget, targetSource: minutesSource },
    { key: 'goals', value: goalsValue, target: goalsTarget || null, targetSource: goalsTarget ? 'custom' : null },
  ];
}
