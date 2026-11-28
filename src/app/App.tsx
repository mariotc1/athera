import { MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { bootstrap } from '@/services/bootstrapService';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { Toaster } from '@/ui/Toaster';
import { LogoMark } from '@/ui/Logo';
import { ErrorBoundary, ErrorScreen } from './ErrorBoundary';
import { ThemeController } from './ThemeController';
import { PwaController } from './PwaController';
import { router } from './router';

type BootState = { status: 'loading' } | { status: 'ready' } | { status: 'error'; error: unknown };

export function App() {
  const [boot, setBoot] = useState<BootState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    bootstrap()
      .then(() => !cancelled && setBoot({ status: 'ready' }))
      .catch((error: unknown) => {
        console.error('[ATHÉRA] Error al abrir la base de datos', error);
        if (!cancelled) setBoot({ status: 'error', error });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (boot.status === 'error') {
    return (
      <ErrorScreen
        error={
          new Error(
            'No se pudo abrir el almacenamiento local. Si usas navegación privada o has bloqueado el almacenamiento del sitio, ATHÉRA no puede guardar tus datos.',
          )
        }
      />
    );
  }

  if (boot.status === 'loading') {
    return (
      <div className="flex min-h-dvh items-center justify-center" aria-busy="true">
        <LogoMark className="size-12 animate-pulse" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeController />
        <RouterProvider router={router} />
        <PwaController />
        <Toaster />
        <ConfirmDialog />
      </MotionConfig>
    </ErrorBoundary>
  );
}
