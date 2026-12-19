import { useMemo } from 'react';
import { inRange } from '@/domain/analytics';
import { shareStats, type ShareStats } from '@/domain/shareStats';
import { recoveryEstimates } from '@/domain/coach/recoveryEstimates';
import { useTrainingData } from '@/features/coach/hooks/useCoach';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useWeekSessions } from '@/features/planner/hooks/usePlanner';
import { useWeekRings } from '@/features/home/hooks/useHome';
import type { Ring } from '@/domain/weekRings';

/**
 * Cifras para una tarjeta: de un entreno (`workoutId`) o de un periodo (`from`–`to`). Usa los
 * mismos ajustes de esfuerzo que el resto de la app para contar los músculos.
 */
export function useShareStats(scope: { workoutId: string } | { from: string; to: string } | null): ShareStats | undefined {
  const data = useTrainingData();
  const prefs = usePreferences();
  const key = scope ? ('workoutId' in scope ? scope.workoutId : `${scope.from}|${scope.to}`) : null;
  return useMemo(() => {
    if (!data || !prefs || !scope) return undefined;
    const effort = { rirThreshold: prefs.effectiveRirThreshold, countUnknown: prefs.countUnknownEffortAsEffective, secondaryWeight: prefs.secondaryMuscleWeight };
    if ('workoutId' in scope) {
      const w = data.workouts.find((x) => x.id === scope.workoutId);
      if (!w) return undefined;
      const sliced = { workouts: [w], exercises: data.exercises.filter((e) => e.workoutId === w.id), sets: data.sets.filter((s) => s.workoutId === w.id) };
      // El cuerpo justo al terminar, con el mismo cálculo que Progreso (incluida la carga que ya traía).
      const end = new Date(Date.parse(w.endedAt ?? w.startedAt) + 60_000);
      const bodyAfter = new Map(
        recoveryEstimates(data, effort, prefs.recoveryMultiplier, w.date, end)
          .filter((e) => e.lastSession.workoutId === w.id)
          .map((e) => [e.muscle, e.level]),
      );
      return shareStats({ data: sliced, records: data.records, unlocked: data.unlocked, from: w.date, to: w.date, effort, bodyAfter });
    }
    return shareStats({ data: inRange(data, scope), records: data.records, unlocked: data.unlocked, from: scope.from, to: scope.to, effort });
    // `key` resume el alcance: el objeto cambia en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, prefs, key]);
}

/** Anillos de actividad de una semana (los mismos del inicio), para Photo Gym. */
export function useShareRings(weekStart: string | null): Ring[] | undefined {
  const prefs = usePreferences();
  const sessions = useWeekSessions(weekStart ?? '1970-01-05');
  return useWeekRings(prefs, weekStart ?? '1970-01-05', weekStart ? sessions : []);
}
