import { AnimatePresence, motion } from 'motion/react';
import { Suspense, useEffect, useRef } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { PageSkeleton } from '@/ui/Skeleton';
import { BottomNav } from './BottomNav';
import { SideNav } from './SideNav';
import { ErrorBoundary } from './ErrorBoundary';
import { ResumeWorkoutBar } from '@/features/workout/components/ResumeWorkoutBar';
import { useResumeBarVisible } from '@/features/workout/hooks/useResumeBarVisible';
import { QuickStartButton } from '@/features/workout/components/QuickStartButton';
import { GuidedTour } from '@/features/onboarding/GuidedTour';

/** Mantiene el outlet saliente congelado durante la transición. */
function AnimatedOutlet() {
  const location = useLocation();
  const outlet = useOutlet();
  const section = location.pathname.split('/')[1] ?? '';
  const key = `${section}:${location.pathname}`;
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div
        key={key}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <ErrorBoundary inline>
          <Suspense fallback={<PageSkeleton />}>{outlet}</Suspense>
        </ErrorBoundary>
      </motion.div>
    </AnimatePresence>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  const prev = useRef(pathname);
  useEffect(() => {
    if (prev.current !== pathname) window.scrollTo({ top: 0 });
    prev.current = pathname;
  }, [pathname]);
  return null;
}

/** Rutas de formulario a pantalla completa: sin navegación inferior para dejar sitio a la acción principal. */
const FOCUSED_ROUTES = ['/plan/editor', '/plan/asistente', '/plan/semanal'];

export function AppShell() {
  const { pathname } = useLocation();
  const focused = FOCUSED_ROUTES.some((r) => pathname.startsWith(r));
  // Con un entreno en curso, la píldora de «Volver» ocupa su sitio: el contenido se aparta para no quedar tapado.
  const resume = useResumeBarVisible() && !focused;
  return (
    <div className="flex min-h-dvh">
      <ScrollToTop />
      <SideNav footer={<QuickStartButton />} />
      <main className={focused ? 'min-w-0 flex-1 pb-6 lg:pb-10' : resume ? 'min-w-0 flex-1 pb-[calc(62px+env(safe-area-inset-bottom)+5.75rem)] lg:pb-10' : 'min-w-0 flex-1 pb-[calc(62px+env(safe-area-inset-bottom)+1.5rem)] lg:pb-10'}>
        <div className="mx-auto w-full max-w-2xl lg:max-w-5xl lg:px-10">
          <AnimatedOutlet />
        </div>
      </main>
      {focused ? null : <ResumeWorkoutBar />}
      {focused ? null : <BottomNav />}
      <GuidedTour />
    </div>
  );
}
