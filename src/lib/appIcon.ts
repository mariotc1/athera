import type { AppIcon } from '@/domain/types';

export const APP_ICON_CACHE_KEY = 'athera-icon';
/** Súbela si cambian los iconos (iOS y el service worker los cachean por URL). */
const ICON_VERSION = 2;

/** Ficheros de cada variante del icono de la app. */
export const APP_ICON_FILES: Record<AppIcon, { touch: string; manifest: string; preview: string }> = {
  dark: { touch: `/apple-touch-icon.png?v=${ICON_VERSION}`, manifest: '/manifest.webmanifest', preview: '/logo-dark.webp' },
  light: { touch: `/apple-touch-icon-light.png?v=${ICON_VERSION}`, manifest: '/manifest-light.webmanifest', preview: '/logo-light.webp' },
};

/**
 * Apunta el icono de inicio (iPhone) y el manifiesto (Android) a la variante elegida. Los
 * sistemas lo leen al instalar: una app ya instalada conserva el icono con el que se añadió.
 */
export function applyAppIcon(icon: AppIcon): void {
  const files = APP_ICON_FILES[icon];
  document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute('href', files.touch);
  document.querySelector('link[rel="manifest"]')?.setAttribute('href', files.manifest);
  try {
    // Solo para aplicarlo antes de pintar en la próxima carga; la preferencia vive en IndexedDB.
    localStorage.setItem(APP_ICON_CACHE_KEY, icon);
  } catch {
    /* almacenamiento no disponible */
  }
}
