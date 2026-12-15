import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { toast } from '@/stores/uiStore';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useUpdateStore } from '@/stores/updateStore';
import { Button } from '@/ui/Button';

/** Cada cuánto se busca una versión nueva mientras la app está abierta. */
const UPDATE_CHECK_MS = 30 * 60 * 1000;

/**
 * Aviso de nueva versión disponible y aviso breve al quedarse sin conexión.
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
  // Al perder la conexión, un aviso breve que se va solo; el detalle está en el wifi tachado del inicio.
  const [wasOnline, setWasOnline] = useState(online);
  if (online !== wasOnline) {
    setWasOnline(online);
    if (!online) toast.info('Sin conexión: puedes seguir entrenando, todo se guarda en tu móvil.');
  }
  // «Luego» solo cierra el aviso: la versión sigue disponible desde el botón del perfil.
  const [dismissed, setDismissed] = useState(false);
  const setApply = useUpdateStore((st) => st.setApply);
  useEffect(() => {
    setApply(needRefresh ? () => void updateServiceWorker(true) : null);
  }, [needRefresh, setApply, updateServiceWorker]);

  return (
    <>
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
