import { useMemo } from 'react';
import { BODY_LOOKBACK_DAYS, bodyStatus, type MuscleStatus } from '@/domain/bodyStatus';
import { recoveryEstimates } from '@/domain/coach/recoveryEstimates';
import { todayKey } from '@/domain/dates';
import type { MuscleId } from '@/domain/types';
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
