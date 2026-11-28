import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import { preferencesRepository } from '@/db/repositories';
import type { UserPreferences } from '@/domain/types';

export function usePreferences(): UserPreferences | undefined {
  return useLiveQuery(() => preferencesRepository.get(), []);
}

export function useUpdatePreferences() {
  return useCallback((changes: Partial<Omit<UserPreferences, 'id'>>) => preferencesRepository.update(changes), []);
}
