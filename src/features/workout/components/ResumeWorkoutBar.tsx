import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNow } from '@/hooks/useNow';
import { formatClock, formatDateKey } from '@/lib/format';
import { useInProgressWorkout } from '../hooks/useWorkout';
import { useResumeBarVisible } from '../hooks/useResumeBarVisible';

/**
 * Entreno en curso mientras navegas: una píldora fina sobre la barra inferior (cristal oscuro, un
 * punto lima fijo, el nombre, el tiempo y «Volver»). Las pantallas le reservan su hueco, así
 * que nunca tapa contenido.
 */
export function ResumeWorkoutBar() {
  const workout = useInProgressWorkout();
  const visible = useResumeBarVisible();
  const now = useNow(1000, !!workout && !workout.loggedAfter);
  return (
    <AnimatePresence>
      {visible && workout ? (
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          className="fixed inset-x-4 bottom-[calc(80px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-sm lg:right-8 lg:bottom-8 lg:left-auto lg:w-80"
        >
          <Link
            to="/entrenamiento"
            aria-label={`Volver al entreno en curso: ${workout.name}`}
            className="flex h-12 items-center gap-2.5 rounded-full border border-accent/40 bg-bg-elevated/90 pr-2 pl-4 shadow-[0_8px_30px_-8px_var(--accent-glow)] backdrop-blur-xl active:scale-[0.99]"
          >
            <span className="size-2.5 shrink-0 rounded-full bg-accent shadow-[0_0_8px_var(--accent)]" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-caption">
              <span className="font-semibold text-text">{workout.loggedAfter ? 'Registro pendiente' : 'En curso'}</span>
              <span className="text-text-2"> · {workout.name}</span>
            </span>
            <span className="shrink-0 text-caption font-bold text-accent tabular">
              {workout.loggedAfter ? formatDateKey(workout.date, 'd MMM') : formatClock((now - Date.parse(workout.startedAt)) / 1000)}
            </span>
            <span className="flex h-8 shrink-0 items-center gap-0.5 rounded-full bg-accent pr-2 pl-3 text-caption font-bold text-accent-text">
              Volver <ChevronRight className="size-3.5" aria-hidden />
            </span>
          </Link>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
