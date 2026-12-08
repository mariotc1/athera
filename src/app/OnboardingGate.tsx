import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useUiStore } from '@/stores/uiStore';
import { PageSkeleton } from '@/ui/Skeleton';

/**
 * Redirige al onboarding si el usuario aún no lo ha completado. Al completarlo,
 * lleva al destino que eligió (asistente, inicio…): la redirección depende de las
 * preferencias guardadas, así que navegar antes desde la página provocaría un rebote.
 */
export function OnboardingGate() {
  const prefs = usePreferences();
  const { pathname } = useLocation();
  const next = useUiStore((s) => s.postOnboardingPath);
  const setNext = useUiStore((s) => s.setPostOnboardingPath);
  const leavingOnboarding = !!prefs?.onboardingCompleted && pathname === '/bienvenida';

  useEffect(() => {
    if (prefs?.onboardingCompleted && pathname !== '/bienvenida' && next) setNext(null);
  }, [prefs?.onboardingCompleted, pathname, next, setNext]);

  if (!prefs) return <PageSkeleton />;
  if (!prefs.onboardingCompleted && pathname !== '/bienvenida') return <Navigate to="/bienvenida" replace />;
  if (leavingOnboarding) return <Navigate to={next ?? '/'} replace />;
  return <Outlet />;
}
