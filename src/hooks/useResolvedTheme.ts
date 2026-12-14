import { useMediaQuery } from './useMediaQuery';
import { usePreferences } from '@/features/profile/hooks/usePreferences';

/**
 * El tema que se ve de verdad: el elegido o, en «sistema», el del dispositivo. Se calcula desde
 * las preferencias (no leyendo el documento) para que quien lo use se entere al momento.
 */
export function useResolvedTheme(): 'light' | 'dark' {
  const prefs = usePreferences();
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const pref = prefs?.theme ?? 'system';
  return pref === 'system' ? (systemDark ? 'dark' : 'light') : pref;
}
