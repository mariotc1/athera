import { AnimatePresence, motion } from 'motion/react';
import { Play } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useNow } from '@/hooks/useNow';
import { formatClock, formatDateKey } from '@/lib/format';
import { useInProgressWorkout } from '../hooks/useWorkout';

/** Acceso permanente al entreno en curso mientras se navega por la app. */
export function ResumeWorkoutBar() {
  const workout = useInProgressWorkout();
  const { pathname } = useLocation();
  const now = useNow(1000, !!workout && !workout.loggedAfter);
  // En el inicio el bloque «Hoy» ya ofrece reanudar: no se duplica la acción.
  const visible = !!workout && pathname !== '/';
  return (
    <AnimatePresence>
      {visible && workout ? (
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          className="fixed inset-x-3 bottom-[calc(70px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md lg:right-8 lg:bottom-8 lg:left-auto lg:w-80"
        >
          <Link to="/entrenamiento" className="flex items-center gap-3 rounded-2xl bg-accent p-2.5 pl-3 text-accent-text shadow-raised ring-1 ring-white/10 active:scale-[0.99]">
            <span className="relative flex size-10 items-center justify-center rounded-xl bg-black/10">
              <Play className="size-4 fill-current" aria-hidden />
              <span className="absolute -top-0.5 -right-0.5 size-2.5 animate-pulse rounded-full bg-current" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.65rem] font-bold tracking-[0.1em] uppercase opacity-70">{workout.loggedAfter ? 'Registro pendiente' : 'En curso'}</span>
              <span className="block truncate text-body font-bold">{workout.name}</span>
            </span>
            <span className="tabular pr-1.5 text-headline font-bold">
              {workout.loggedAfter ? formatDateKey(workout.date, 'd MMM') : formatClock((now - Date.parse(workout.startedAt)) / 1000)}
            </span>
          </Link>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
