import { Download, Share, SquarePlus } from 'lucide-react';
import { Button, Sheet } from '@/ui';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
  });
}

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Instrucciones de instalación honestas según la plataforma. */
export function InstallGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  // El evento se captura a nivel de módulo; se lee al renderizar la hoja abierta.
  const canPrompt = open && deferred !== null;
  const installed = isStandalone();
  return (
    <Sheet open={open} onClose={onClose} title="Instalar ATHÉRA">
      <div className="space-y-4 text-body text-text-2">
        {installed ? (
          <p>Ya estás usando ATHÉRA como aplicación instalada.</p>
        ) : isIos() ? (
          <>
            <p>En iPhone y iPad la instalación se hace desde Safari:</p>
            <ol className="space-y-3">
              <li className="flex gap-3">
                <Share className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden /> Toca el botón Compartir de la barra de Safari.
              </li>
              <li className="flex gap-3">
                <SquarePlus className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden /> Elige «Añadir a pantalla de inicio» y confirma.
              </li>
            </ol>
            <p className="rounded-xl bg-surface-2 p-3 text-caption">
              En iOS, las notificaciones del temporizador solo funcionan con la app instalada (iOS 16.4 o posterior) y mientras esté abierta. iOS no permite ejecutar el temporizador en segundo plano; al volver a la app el tiempo restante se recalcula correctamente.
            </p>
          </>
        ) : canPrompt ? (
          <>
            <p>Instala ATHÉRA para abrirla a pantalla completa y usarla sin conexión.</p>
            <Button
              block
              icon={<Download className="size-4" />}
              onClick={async () => {
                if (!deferred) return;
                await deferred.prompt();
                await deferred.userChoice;
                deferred = null;
                onClose();
              }}
            >
              Instalar aplicación
            </Button>
          </>
        ) : (
          <p>Abre el menú del navegador y busca «Instalar aplicación» o «Añadir a pantalla de inicio». Si no aparece, tu navegador no admite la instalación de aplicaciones web.</p>
        )}
        <p className="text-caption text-text-3">Tras la primera carga, ATHÉRA funciona sin conexión. Tus datos permanecen en este dispositivo.</p>
      </div>
    </Sheet>
  );
}
