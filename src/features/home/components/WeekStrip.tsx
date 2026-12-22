import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDaysKey, daysBetween } from '@/domain/dates';
import type { DateKey } from '@/domain/types';
import { cn } from '@/lib/cn';
import { formatDateKey } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useWeekFreeWorkouts, useWeekSessions } from '@/features/planner/hooks/usePlanner';
import { WeekDots } from './WeekDots';

/** Semanas alcanzables deslizando: un año hacia atrás y tres meses hacia delante. */
const WEEKS_BACK = 52;
const WEEKS_AHEAD = 12;

/** «Semana pasada», «Próxima semana» o «7 – 13 dic». */
function weekLabel(weekStart: DateKey, current: DateKey): string {
  const diff = daysBetween(current, weekStart) / 7;
  if (diff === -1) return 'Semana pasada';
  if (diff === 1) return 'Próxima semana';
  return `${formatDateKey(weekStart, 'd MMM')} – ${formatDateKey(addDaysKey(weekStart, 6), 'd MMM')}`;
}

/** Una semana con sus datos (y su plan materializado, si es actual o futura). */
function LiveWeek({ weekStart }: { weekStart: DateKey }) {
  const sessions = useWeekSessions(weekStart);
  const free = useWeekFreeWorkouts(weekStart);
  return <WeekDots weekStart={weekStart} sessions={sessions ?? []} freeWorkouts={free ?? []} />;
}

/**
 * La tira de la semana, deslizable: a la izquierda las semanas pasadas (con lo que entrenaste),
 * a la derecha las siguientes (con lo planificado). Cada día sigue llevando a su sesión o a su
 * entreno. Solo se cargan la semana visible y sus vecinas; al alejarte aparece cuál estás viendo
 * y un botón para volver a esta semana.
 */
export function WeekStrip({ current }: { current: DateKey }) {
  const weeks = useMemo(() => Array.from({ length: WEEKS_BACK + WEEKS_AHEAD + 1 }, (_, i) => addDaysKey(current, (i - WEEKS_BACK) * 7)), [current]);
  const [index, setIndex] = useState(WEEKS_BACK);
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const reduce = useReducedMotion();

  useLayoutEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = WEEKS_BACK * el.clientWidth;
  }, [current]);

  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      const i = Math.round(el.scrollLeft / el.clientWidth);
      if (i === index) return;
      haptic('light');
      setIndex(i);
    });
  };
  // Desde lejos, salto directo: deslizar por decenas de semanas no aporta y carga cada una al pasar.
  const goTo = (i: number) => ref.current?.scrollTo({ left: i * ref.current.clientWidth, behavior: reduce || Math.abs(i - index) > 3 ? 'auto' : 'smooth' });
  const away = index - WEEKS_BACK;

  return (
    <div>
      <div ref={ref} onScroll={onScroll} aria-label="Semanas: desliza para ver otras" className="scrollbar-none flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain">
        {weeks.map((w, i) => (
          <div key={w} className="w-full shrink-0 snap-center" aria-hidden={i !== index}>
            {Math.abs(i - index) <= 1 ? <LiveWeek weekStart={w} /> : <WeekDots weekStart={w} sessions={[]} freeWorkouts={[]} />}
          </div>
        ))}
      </div>

      {/* Fuera de esta semana: cuál estás viendo y la vuelta, de un toque. */}
      <AnimatePresence initial={false}>
        {away !== 0 ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="text-caption font-semibold text-text-2 tabular" aria-live="polite">
                {weekLabel(weeks[index]!, current)}
              </span>
              <button
                type="button"
                onClick={() => goTo(WEEKS_BACK)}
                className={cn('flex h-8 items-center gap-0.5 rounded-full bg-surface-2 text-caption font-semibold text-text active:opacity-80', away > 0 ? 'pr-3 pl-2' : 'pr-2 pl-3')}
              >
                {away > 0 ? <ChevronLeft className="size-4" aria-hidden /> : null}
                Esta semana
                {away < 0 ? <ChevronRight className="size-4" aria-hidden /> : null}
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
