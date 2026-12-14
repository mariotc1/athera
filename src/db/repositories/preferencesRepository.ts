import { db } from '../database';
import type { HomeWidget, UserPreferences } from '@/domain/types';

/** Inicio por defecto: anillos, lo de hoy, Atlas y la semana. Lo justo para no hacer scroll. */
export const DEFAULT_HOME_WIDGETS: HomeWidget[] = ['streak', 'today', 'coach', 'week'];
/** Valor por defecto anterior al rediseño del inicio. */
const LEGACY_HOME_WIDGETS: HomeWidget[] = ['today', 'week', 'streak', 'coach', 'upcoming', 'summary'];

export function defaultPreferences(now = new Date().toISOString()): UserPreferences {
  return {
    id: 'user',
    displayName: '',
    experience: 'intermediate',
    objectives: [],
    weightUnit: 'kg',
    heightCm: null,
    theme: 'system',
    appIcon: 'dark',
    language: 'es',
    defaultRestSec: 120,
    restTimerSound: true,
    restTimerVibration: true,
    notificationsEnabled: false,
    weeklyActiveTarget: 3,
    weeklyMinutesTarget: null,
    effectiveRirThreshold: 3,
    countUnknownEffortAsEffective: true,
    secondaryMuscleWeight: 0.5,
    recoveryMultiplier: 1,
    homeWidgets: [...DEFAULT_HOME_WIDGETS],
    onboardingCompleted: false,
    createdAt: now,
    updatedAt: now,
  };
}

export const preferencesRepository = {
  /** Devuelve las preferencias guardadas combinadas con los valores por defecto. */
  async get(): Promise<UserPreferences> {
    const stored = await db.preferences.get('user');
    const prefs = { ...defaultPreferences(), ...stored };
    // Quien nunca personalizó el inicio recibe la nueva composición; una lista personalizada se respeta.
    if (prefs.homeWidgets.join() === LEGACY_HOME_WIDGETS.join()) prefs.homeWidgets = [...DEFAULT_HOME_WIDGETS];
    return prefs;
  },

  async update(changes: Partial<Omit<UserPreferences, 'id'>>): Promise<UserPreferences> {
    const current = await preferencesRepository.get();
    const next: UserPreferences = { ...current, ...changes, id: 'user', updatedAt: new Date().toISOString() };
    await db.preferences.put(next);
    return next;
  },
};
