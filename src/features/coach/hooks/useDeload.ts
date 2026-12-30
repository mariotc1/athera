import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { activeDeload, deloadProposal, type DeloadProposal, type DeloadRecord } from '@/domain/deload';
import { todayKey } from '@/domain/dates';
import { deloadService } from '@/services/deloadService';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useCoachInsights, useTrainingData } from './useCoach';

export interface DeloadState {
  history: DeloadRecord[];
  /** La descarga en curso o ya aceptada para la semana que viene. */
  active: DeloadRecord | null;
  /** Lo que propone Atlas ahora (solo si no hay una en curso). */
  proposal: DeloadProposal | null;
}

/** La semana de descarga: si hay una en marcha y si Atlas propone una (con sus motivos). */
export function useDeload(): DeloadState | undefined {
  const history = useLiveQuery(() => deloadService.history(), []);
  const data = useTrainingData();
  const insights = useCoachInsights();
  const prefs = usePreferences();
  return useMemo(() => {
    if (!history || !data || !insights || !prefs) return undefined;
    const today = todayKey();
    const active = activeDeload(history, today);
    const proposal = active
      ? null
      : deloadProposal({ today, data, weeklyTarget: prefs.weeklyActiveTarget, history, stalledExercises: insights.filter((i) => i.id.startsWith('stall-')).length });
    return { history, active, proposal };
  }, [history, data, insights, prefs]);
}
