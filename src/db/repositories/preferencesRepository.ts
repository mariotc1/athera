import { db } from '../database';
import type { UserPreferences } from '@/domain/types';

export function defaultPreferences(now = new Date().toISOString()): UserPreferences {
  return {
    id: 'user',
    displayName: '',
    experience: 'intermediate',
    objectives: [],
    weightUnit: 'kg',
    heightCm: null,
    theme: 'system',
    language: 'es',
    defaultRestSec: 120,
    restTimerSound: true,
    restTimerVibration: true,
    notificationsEnabled: false,
    weeklyActiveTarget: 3,
    effectiveRirThreshold: 3,
    countUnknownEffortAsEffective: true,
    secondaryMuscleWeight: 0.5,
    recoveryMultiplier: 1,
    homeWidgets: ['today', 'week', 'streak', 'coach', 'upcoming', 'summary'],
    onboardingCompleted: false,
    createdAt: now,
    updatedAt: now,
  };
}

export const preferencesRepository = {
  /** Devuelve las preferencias guardadas combinadas con los valores por defecto. */
  async get(): Promise<UserPreferences> {
    const stored = await db.preferences.get('user');
    return { ...defaultPreferences(), ...stored };
  },

  async update(changes: Partial<Omit<UserPreferences, 'id'>>): Promise<UserPreferences> {
    const current = await preferencesRepository.get();
    const next: UserPreferences = { ...current, ...changes, id: 'user', updatedAt: new Date().toISOString() };
    await db.preferences.put(next);
    return next;
  },
};
