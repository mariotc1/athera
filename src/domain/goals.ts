import { groupsFromSnapshots } from './planning';
import { isWorkingSet } from './workoutMetrics';
import type { DateKey, ExerciseSet, WeeklyGoal, Workout, WorkoutExercise } from './types';
import { addDaysKey } from './dates';
import { t } from '@/i18n/es';

export interface GoalProgress {
  goal: WeeklyGoal;
  current: number;
  target: number;
  met: boolean;
  label: string;
}

export function goalLabel(goal: WeeklyGoal): string {
  switch (goal.type) {
    case 'strength_sessions':
      return `${goal.target} ${goal.target === 1 ? 'sesión' : 'sesiones'} de fuerza`;
    case 'cardio_sessions':
      return `${goal.target} ${goal.target === 1 ? 'sesión' : 'sesiones'} de cardio`;
    case 'group_sessions':
      return `${goal.target} ${goal.target === 1 ? 'sesión' : 'sesiones'} de ${goal.group ? t.groups[goal.group].toLowerCase() : 'un grupo'}`;
    case 'active_days':
      return `${goal.target} días activos`;
  }
}

/** Progreso de los objetivos en la semana que empieza en `weekStart` (solo entrenos completados). */
export function weeklyGoalProgress(
  goals: readonly WeeklyGoal[],
  weekStart: DateKey,
  data: { workouts: readonly Workout[]; exercises: readonly WorkoutExercise[]; sets: readonly ExerciseSet[] },
): GoalProgress[] {
  const end = addDaysKey(weekStart, 6);
  const workouts = data.workouts.filter((w) => w.status === 'completed' && w.date >= weekStart && w.date <= end);
  const info = workouts.map((w) => {
    const ex = data.exercises.filter((e) => e.workoutId === w.id);
    const working = data.sets.filter((s) => s.workoutId === w.id && isWorkingSet(s)).length;
    const cardio = ex.some((e) => e.snapshot.type === 'cardio' && ((e.cardio?.durationSec ?? 0) > 0 || (e.cardio?.distanceKm ?? 0) > 0));
    return { w, strength: working > 0, cardio, groups: groupsFromSnapshots(ex.filter((e) => e.snapshot.type !== 'cardio').map((e) => e.snapshot)) };
  });
  return goals
    .filter((g) => g.active)
    .map((goal) => {
      let current = 0;
      if (goal.type === 'strength_sessions') current = info.filter((i) => i.strength).length;
      if (goal.type === 'cardio_sessions') current = info.filter((i) => i.cardio).length;
      if (goal.type === 'group_sessions') current = info.filter((i) => goal.group && i.groups.includes(goal.group)).length;
      if (goal.type === 'active_days') current = new Set(workouts.map((w) => w.date)).size;
      return { goal, current, target: goal.target, met: current >= goal.target, label: goalLabel(goal) };
    });
}
