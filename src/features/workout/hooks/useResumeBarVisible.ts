import { useLocation } from 'react-router-dom';
import { useInProgressWorkout } from './useWorkout';

/** Si el aviso de entreno en curso está a la vista (en el inicio ya lo ofrece el bloque «Hoy»). */
export function useResumeBarVisible(): boolean {
  const workout = useInProgressWorkout();
  const { pathname } = useLocation();
  return !!workout && pathname !== '/';
}
