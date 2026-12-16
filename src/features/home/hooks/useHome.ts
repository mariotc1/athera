import { useMemo } from 'react';
import { atlasBriefs, type AtlasBrief } from '@/domain/atlasBrief';
import { plannedSetsByMuscle } from '@/domain/planning';
import { todayKey } from '@/domain/dates';
import type { ScheduledSession, UserPreferences } from '@/domain/types';
import { weekRings, type Ring } from '@/domain/weekRings';
import { formatWeight } from '@/lib/format';
import { t } from '@/i18n/es';
import { useBodyStatus } from '@/features/anatomy/hooks/useBodyStatus';
import { useCoachInsights, useTrainingData } from '@/features/coach/hooks/useCoach';
import { useExerciseMap } from '@/features/library/hooks/useExercises';

/** Minutos por sesión que el usuario indicó al planificar (media si varían por día). */
function profileMinutes(prefs: UserPreferences): number | undefined {
  const values = Object.values(prefs.planningProfile?.minutesPerDay ?? {}).filter((m): m is number => typeof m === 'number' && m > 0);
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : undefined;
}

export function useWeekRings(prefs: UserPreferences | undefined, weekStart: string, sessions: readonly ScheduledSession[] | undefined): Ring[] | undefined {
  const data = useTrainingData();
  return useMemo(() => {
    if (!data || !prefs || !sessions) return undefined;
    return weekRings({ data, weekStart, sessions, weeklyActiveTarget: prefs.weeklyActiveTarget, minutesPerSession: profileMinutes(prefs), minutesTarget: prefs.weeklyMinutesTarget, goals: data.goals });
  }, [data, prefs, weekStart, sessions]);
}

/** Lo que Atlas tiene que decirte hoy, de lo más útil a lo menos (el inicio los va alternando). */
export function useAtlasBriefs(prefs: UserPreferences | undefined, todaySessions: ScheduledSession[] | undefined, nextSession: ScheduledSession | undefined): AtlasBrief[] | undefined {
  const data = useTrainingData();
  const insights = useCoachInsights();
  const exerciseMap = useExerciseMap();
  const body = useBodyStatus();
  return useMemo(() => {
    if (!data || !prefs || !todaySessions || !insights || !exerciseMap) return undefined;
    return atlasBriefs({
      today: todayKey(),
      data,
      todaySessions,
      nextSession,
      insights,
      exerciseName: (id) => exerciseMap.get(id)?.nameEs,
      formatKg: (kg) => formatWeight(kg, prefs.weightUnit),
      body,
      muscleName: (m) => t.muscles[m],
      plannedLoad: (session) => plannedSetsByMuscle(session.exercises, session.groups, exerciseMap, prefs.secondaryMuscleWeight),
    });
  }, [data, prefs, todaySessions, nextSession, insights, exerciseMap, body]);
}

/** El mensaje más importante de Atlas hoy. */
export function useAtlasBrief(prefs: UserPreferences | undefined, todaySessions: ScheduledSession[] | undefined, nextSession: ScheduledSession | undefined): AtlasBrief | undefined {
  return useAtlasBriefs(prefs, todaySessions, nextSession)?.[0];
}
