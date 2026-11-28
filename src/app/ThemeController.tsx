import { useEffect } from 'react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { usePreferences } from '@/features/profile/hooks/usePreferences';

export const THEME_CACHE_KEY = 'athera-theme';

/** Aplica el tema elegido (o el del sistema) al documento. */
export function ThemeController() {
  const prefs = usePreferences();
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const pref = prefs?.theme ?? 'system';
  const resolved = pref === 'system' ? (systemDark ? 'dark' : 'light') : pref;

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    const color = resolved === 'dark' ? '#060a14' : '#f6f5f2';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
    try {
      // Solo una conveniencia para evitar el parpadeo inicial; la preferencia real vive en IndexedDB.
      localStorage.setItem(THEME_CACHE_KEY, resolved);
    } catch {
      /* almacenamiento no disponible */
    }
  }, [resolved]);

  return null;
}
