import { useMemo } from 'react';
import { BODY_LOOKBACK_DAYS, bodyStatus, sessionConflicts, trainingMoment, type MuscleStatus } from '@/domain/bodyStatus';
import { plannedSetsByMuscle } from '@/domain/planning';
import { recoveryEstimates } from '@/domain/coach/recoveryEstimates';
import { todayKey } from '@/domain/dates';
import type { MuscleId, ScheduledSession } from '@/domain/types';
import { useExerciseMap } from '@/features/library/hooks/useExercises';
import { useNow } from '@/hooks/useNow';
import { useTrainingData } from '@/features/coach/hooks/useCoach';
import { usePreferences } from '@/features/profile/hooks/usePreferences';

/** Estado actual de cada músculo (se refresca cada minuto: las horas que faltan cambian solas). */
export function useBodyStatus(): Map<MuscleId, MuscleStatus> | undefined {
  const data = useTrainingData();
  const prefs = usePreferences();
  const now = useNow(60_000);
  return useMemo(() => {
    if (!data || !prefs) return undefined;
    const effort = { rirThreshold: prefs.effectiveRirThreshold, countUnknown: prefs.countUnknownEffortAsEffective, secondaryWeight: prefs.secondaryMuscleWeight };
    const at = new Date(now);
    return bodyStatus(recoveryEstimates(data, effort, prefs.recoveryMultiplier, todayKey(), at, BODY_LOOKBACK_DAYS), at);
  }, [data, prefs, now]);
}

/** Músculos que una sesión planificada cargaría antes de terminar su descanso (regla común). */
export function useSessionConflicts(session: ScheduledSession | undefined): MuscleStatus[] {
  const status = useBodyStatus();
  const prefs = usePreferences();
  const exerciseMap = useExerciseMap();
  return useMemo(() => {
    if (!session || !status || !prefs || !exerciseMap || session.status !== 'planned' || session.date < todayKey()) return [];
    const load = plannedSetsByMuscle(session.exercises, session.groups, exerciseMap, prefs.secondaryMuscleWeight);
    return sessionConflicts(load, status, trainingMoment(session.date, new Date()));
  }, [session, status, prefs, exerciseMap]);
}
