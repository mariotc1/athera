import { useEffect } from 'react';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { applyAppIcon } from '@/lib/appIcon';
import { usePreferences } from '@/features/profile/hooks/usePreferences';

export const THEME_CACHE_KEY = 'athera-theme';

/** Aplica el tema elegido (o el del sistema) al documento, y el icono de la app elegido. */
export function ThemeController() {
  const prefs = usePreferences();
  const resolved = useResolvedTheme();
  const icon = prefs?.appIcon ?? 'dark';

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    const color = resolved === 'dark' ? '#000000' : '#eceee8';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
    try {
      // Solo una conveniencia para evitar el parpadeo inicial; la preferencia real vive en IndexedDB.
      localStorage.setItem(THEME_CACHE_KEY, resolved);
    } catch {
      /* almacenamiento no disponible */
    }
  }, [resolved]);

  useEffect(() => {
    if (prefs) applyAppIcon(icon);
  }, [prefs, icon]);

  return null;
}
