import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { recordRepository } from '@/db/repositories';
import type { EffortSettings } from '@/domain/analytics';
import type { PersonalRecord } from '@/domain/types';
import { historyService, type HistoryData } from '@/services/historyService';
import { usePreferences } from '@/features/profile/hooks/usePreferences';

export interface AnalyticsData extends HistoryData {
  records: PersonalRecord[];
}

/** Todo el historial necesario para la analítica (se recalcula al cambiar la base de datos). */
export function useAnalyticsData(): AnalyticsData | undefined {
  return useLiveQuery(async () => {
    const [data, records] = await Promise.all([historyService.loadAll(), recordRepository.listAll()]);
    return { ...data, records };
  }, []);
}

export function useEffortSettings(): EffortSettings | undefined {
  const prefs = usePreferences();
  return useMemo(
    () => (prefs ? { rirThreshold: prefs.effectiveRirThreshold, countUnknown: prefs.countUnknownEffortAsEffective, secondaryWeight: prefs.secondaryMuscleWeight } : undefined),
    [prefs],
  );
}
