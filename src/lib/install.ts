/** Instalación de la PWA: detección de plataforma y navegador, y el aviso nativo de instalación. */
import { useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    installed = true;
    notify();
  });
}

/** Si la app ya se está usando instalada (pantalla completa, desde el icono). */
export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Si el navegador ofrece su propio aviso de instalación. */
export const canPromptInstall = () => deferred !== null;

/** Lanza el aviso nativo; devuelve si el usuario aceptó. */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null;
  notify();
  return outcome === 'accepted';
}

/**
 * El aviso nativo puede llegar tarde (Chrome lo lanza cuando el service worker está listo): este
 * hook re-pinta en cuanto llega, y también cuando la app se acaba de instalar.
 */
export function useInstallPrompt(): { canPrompt: boolean; justInstalled: boolean } {
  const snapshot = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => (deferred ? 1 : 0) + (installed ? 2 : 0),
    () => 0,
  );
  return { canPrompt: (snapshot & 1) === 1, justInstalled: (snapshot & 2) === 2 };
}

/**
 * Dónde se está abriendo la app, para enseñar la forma correcta de instalarla:
 * - iPhone en Safari: Compartir › Añadir a pantalla de inicio (el vídeo).
 * - iPhone en Chrome, Edge o Firefox (iOS 16.4+): también se puede, desde su botón de compartir.
 * - iPhone dentro de una app (Instagram, TikTok…): ahí no se puede; hay que abrirla en Safari.
 * - Android: aviso nativo si el navegador lo da (Chrome, Edge, Samsung…); si no, desde su menú.
 * - Ordenador: la app funciona, pero se entrena con el móvil: se invita a abrirla allí.
 */
export type InstallContext =
  | { kind: 'standalone' }
  | { kind: 'ios-safari' }
  | { kind: 'ios-browser'; browser: 'Chrome' | 'Edge' | 'Firefox' | 'otro' }
  | { kind: 'ios-inapp'; app: string }
  | { kind: 'android'; browser: 'Chrome' | 'Samsung Internet' | 'Firefox' | 'Edge' | 'Opera' | 'otro' }
  | { kind: 'desktop'; browser: 'Chrome' | 'Edge' | 'Safari' | 'Firefox' | 'otro' };

const IN_APP: [RegExp, string][] = [
  [/Instagram/i, 'Instagram'],
  [/FBAN|FBAV|FB_IAB/i, 'Facebook'],
  [/TikTok|musical_ly|Bytedance/i, 'TikTok'],
  [/LinkedInApp/i, 'LinkedIn'],
  [/Twitter|XApp/i, 'X'],
  [/Snapchat/i, 'Snapchat'],
  [/WhatsApp/i, 'WhatsApp'],
  [/Telegram/i, 'Telegram'],
  [/GSA\//i, 'la app de Google'],
];

export function installContext(ua = navigator.userAgent): InstallContext {
  if (typeof window !== 'undefined' && isStandalone()) return { kind: 'standalone' };
  const inApp = IN_APP.find(([re]) => re.test(ua));
  if (isIos()) {
    if (inApp) return { kind: 'ios-inapp', app: inApp[1] };
    if (/CriOS/i.test(ua)) return { kind: 'ios-browser', browser: 'Chrome' };
    if (/EdgiOS/i.test(ua)) return { kind: 'ios-browser', browser: 'Edge' };
    if (/FxiOS/i.test(ua)) return { kind: 'ios-browser', browser: 'Firefox' };
    if (/OPiOS|YaBrowser|DuckDuckGo/i.test(ua)) return { kind: 'ios-browser', browser: 'otro' };
    return { kind: 'ios-safari' };
  }
  if (/android/i.test(ua)) {
    if (/SamsungBrowser/i.test(ua)) return { kind: 'android', browser: 'Samsung Internet' };
    if (/Firefox/i.test(ua)) return { kind: 'android', browser: 'Firefox' };
    if (/EdgA/i.test(ua)) return { kind: 'android', browser: 'Edge' };
    if (/OPR|Opera/i.test(ua)) return { kind: 'android', browser: 'Opera' };
    if (/Chrome/i.test(ua)) return { kind: 'android', browser: 'Chrome' };
    return { kind: 'android', browser: 'otro' };
  }
  if (/Edg\//i.test(ua)) return { kind: 'desktop', browser: 'Edge' };
  if (/Firefox/i.test(ua)) return { kind: 'desktop', browser: 'Firefox' };
  if (/Chrome/i.test(ua)) return { kind: 'desktop', browser: 'Chrome' };
  if (/Safari/i.test(ua)) return { kind: 'desktop', browser: 'Safari' };
  return { kind: 'desktop', browser: 'otro' };
}

/** La dirección pública de la app (la que se enseña y se copia). */
export const PUBLIC_URL = 'https://athera-pi.vercel.app';
