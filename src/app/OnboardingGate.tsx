import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { PageSkeleton } from '@/ui/Skeleton';

/** Redirige al onboarding si el usuario aún no lo ha completado. */
export function OnboardingGate() {
  const prefs = usePreferences();
  const { pathname } = useLocation();
  if (!prefs) return <PageSkeleton />;
  if (!prefs.onboardingCompleted && pathname !== '/bienvenida') return <Navigate to="/bienvenida" replace />;
  if (prefs.onboardingCompleted && pathname === '/bienvenida') return <Navigate to="/" replace />;
  return <Outlet />;
}
