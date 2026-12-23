import { useEffect } from 'react';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { applyAppIcon } from '@/lib/appIcon';
import { PALETTE_VAR_NAMES, paletteVars } from '@/ui/palettes';
import { usePreferences } from '@/features/profile/hooks/usePreferences';

export const THEME_CACHE_KEY = 'athera-theme';
/** Variables de la paleta del último arranque, para pintarlas antes de React (ver index.html). */
export const PALETTE_CACHE_KEY = 'athera-palette';

/** Aplica el tema elegido (o el del sistema), su paleta de color y el icono de la app elegido. */
export function ThemeController() {
  const prefs = usePreferences();
  const resolved = useResolvedTheme();
  const icon = prefs?.appIcon ?? 'dark';
  // Hasta que cargan las preferencias se respeta lo que pintó index.html (sin parpadeo).
  const palette = prefs ? (prefs.palette ?? 'lima') : null;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    const style = getComputedStyle(root);
    if (palette) {
      const vars = paletteVars(palette, resolved);
      for (const name of PALETTE_VAR_NAMES) root.style.removeProperty(name);
      for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
      root.dataset.palette = palette;
    }
    // El color de la barra del sistema es el fondo del tema (también con paleta).
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', style.getPropertyValue('--bg').trim() || (resolved === 'dark' ? '#000000' : '#eceee8'));
    try {
      // Solo una conveniencia para evitar el parpadeo inicial; la preferencia real vive en IndexedDB.
      localStorage.setItem(THEME_CACHE_KEY, resolved);
      if (palette) localStorage.setItem(PALETTE_CACHE_KEY, JSON.stringify({ id: palette, light: paletteVars(palette, 'light'), dark: paletteVars(palette, 'dark') }));
    } catch {
      /* almacenamiento no disponible */
    }
  }, [resolved, palette]);

  useEffect(() => {
    if (prefs) applyAppIcon(icon);
  }, [prefs, icon]);

  return null;
}
