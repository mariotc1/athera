import { AnimatePresence, motion } from 'motion/react';
import { Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNow } from '@/hooks/useNow';
import { formatClock } from '@/lib/format';
import { useInProgressWorkout } from '../hooks/useWorkout';

/** Acceso permanente al entreno en curso mientras se navega por la app. */
export function ResumeWorkoutBar() {
  const workout = useInProgressWorkout();
  const now = useNow(1000, !!workout);
  return (
    <AnimatePresence>
      {workout ? (
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          className="fixed inset-x-3 bottom-[calc(70px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md lg:right-8 lg:bottom-8 lg:left-auto lg:w-80"
        >
          <Link to="/entrenamiento" className="flex items-center gap-3 rounded-2xl bg-accent p-2.5 pl-3 text-white shadow-raised active:scale-[0.99]">
            <span className="relative flex size-9 items-center justify-center rounded-xl bg-white/20">
              <Play className="size-4 fill-current" aria-hidden />
              <span className="absolute -top-0.5 -right-0.5 size-2.5 animate-pulse rounded-full bg-white" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-micro font-semibold tracking-wide uppercase opacity-80">En curso</span>
              <span className="block truncate font-semibold">{workout.name}</span>
            </span>
            <span className="tabular pr-1.5 font-bold">{formatClock((now - Date.parse(workout.startedAt)) / 1000)}</span>
          </Link>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
