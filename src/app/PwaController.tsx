import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useUpdateStore } from '@/stores/updateStore';
import { Button } from '@/ui/Button';

/** Cada cuánto se busca una versión nueva mientras la app está abierta. */
const UPDATE_CHECK_MS = 30 * 60 * 1000;

/**
 * Aviso de nueva versión disponible e indicador de modo sin conexión.
 *
 * El navegador solo busca un service worker nuevo al cargar la página; una PWA instalada en iPhone
 * que vuelve del segundo plano no recarga, así que el aviso podía tardar horas. Por eso se busca
 * también al volver a la app y cada 30 minutos. No se aplica sola: recargar en mitad de un
 * entreno sería molesto, así que se ofrece «Actualizar».
 */
export function PwaController() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => {
        if (navigator.onLine && !registration.installing) void registration.update().catch(() => undefined);
      };
      window.setInterval(check, UPDATE_CHECK_MS);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
    },
    onRegisterError(error) {
      console.warn('[ATHÉRA] No se pudo registrar el service worker', error);
    },
  });
  const online = useOnlineStatus();
  // «Luego» solo cierra el aviso: la versión sigue disponible desde el botón del perfil.
  const [dismissed, setDismissed] = useState(false);
  const setApply = useUpdateStore((st) => st.setApply);
  useEffect(() => {
    setApply(needRefresh ? () => void updateServiceWorker(true) : null);
  }, [needRefresh, setApply, updateServiceWorker]);

  return (
    <>
      {!online ? (
        <div
          role="status"
          className="fixed top-[calc(env(safe-area-inset-top)+0.5rem)] left-1/2 z-[65] flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-caption font-semibold text-text-2 shadow-card"
        >
          <WifiOff className="size-3.5" aria-hidden />
          Sin conexión · tus datos siguen disponibles
        </div>
      ) : null}
      {needRefresh && !dismissed ? (
        <div className="fixed inset-x-3 bottom-[calc(74px+env(safe-area-inset-bottom))] z-[65] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-border bg-surface p-3 pl-4 shadow-raised lg:bottom-6">
          <RefreshCw className="size-5 shrink-0 text-accent" aria-hidden />
          <p className="flex-1 text-caption font-medium text-text">Hay una nueva versión de ATHÉRA.</p>
          <Button size="sm" variant="ghost" onClick={() => setDismissed(true)}>
            Luego
          </Button>
          <Button size="sm" onClick={() => void updateServiceWorker(true)}>
            Actualizar
          </Button>
        </div>
      ) : null}
    </>
  );
}

function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}
