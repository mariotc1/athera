import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'motion/react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { addDaysKey } from '@/domain/dates';
import type { DateKey } from '@/domain/types';
import { haptic } from '@/lib/haptics';
import { useWeekFreeWorkouts, useWeekSessions } from '@/features/planner/hooks/usePlanner';
import { WeekDots } from './WeekDots';

/** Semanas alcanzables deslizando: un año hacia atrás y tres meses hacia delante. */
const WEEKS_BACK = 52;
const WEEKS_AHEAD = 12;
/** Recordatorio (por dispositivo) de que ya se enseñó el amago de deslizar. */
const HINT_KEY = 'athera-week-swipe-hint';

/**
 * Semana que estabas viendo al salir del inicio. Al volver atrás (de un entreno pasado o de una
 * sesión futura) la tira sigue donde la dejaste; al entrar de nuevo, en esta semana.
 */
let remembered: { current: DateKey; index: number } | null = null;

function hintSeen(): boolean {
  try {
    return localStorage.getItem(HINT_KEY) === '1';
  } catch {
    return true;
  }
}

function markHintSeen(): void {
  try {
    localStorage.setItem(HINT_KEY, '1');
  } catch {
    /* sin almacenamiento: el amago se repetirá, sin más */
  }
}

/** Una semana con sus datos (y su plan materializado, si es actual o futura). */
function LiveWeek({ weekStart }: { weekStart: DateKey }) {
  const sessions = useWeekSessions(weekStart);
  const free = useWeekFreeWorkouts(weekStart);
  return <WeekDots weekStart={weekStart} sessions={sessions ?? []} freeWorkouts={free ?? []} />;
}

/** Ancho de una semana (la tira deja asomar las vecinas en el margen, así que no es el del contenedor). */
const stepOf = (el: HTMLElement) => (el.querySelector<HTMLElement>('[data-week]')?.offsetWidth ?? el.clientWidth) || 1;

/**
 * La tira de la semana, deslizable: a la izquierda las semanas pasadas (con lo que entrenaste),
 * a la derecha las siguientes (con lo planificado). Sin rótulos ni flechas: los números de los
 * días ya dicen qué semana es, y en los márgenes asoman, difuminados, el último día de la semana
 * anterior y el primero de la siguiente, como una rueda que sigue girando. La primera vez, un
 * amago de deslizar. Solo se cargan la semana visible y sus vecinas.
 */
export function WeekStrip({ current }: { current: DateKey }) {
  const weeks = useMemo(() => Array.from({ length: WEEKS_BACK + WEEKS_AHEAD + 1 }, (_, i) => addDaysKey(current, (i - WEEKS_BACK) * 7)), [current]);
  const navType = useNavigationType();
  const location = useLocation();
  const [index, setIndex] = useState(() => (navType === 'POP' && remembered?.current === current ? remembered.index : WEEKS_BACK));
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const reduce = useReducedMotion();
  const nudge = useAnimationControls();

  useLayoutEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = index * stepOf(el);
    // Solo al montar (o si cambia la semana actual): después manda el dedo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  // Si el inicio sigue montado y entras de nuevo desde la barra (no «atrás»), vuelve a esta semana.
  useEffect(() => {
    const el = ref.current;
    if (navType === 'POP' || location.pathname !== '/' || !el) return;
    el.scrollLeft = WEEKS_BACK * stepOf(el);
    setIndex(WEEKS_BACK);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  useEffect(() => {
    remembered = { current, index };
  }, [current, index]);

  // La primera vez: la tira se asoma a la semana pasada y vuelve, para que se intuya el gesto.
  useEffect(() => {
    if (reduce || hintSeen()) return;
    markHintSeen();
    const id = window.setTimeout(() => void nudge.start({ x: [0, 44, 0], transition: { duration: 1, ease: 'easeInOut', times: [0, 0.4, 1] } }), 900);
    return () => window.clearTimeout(id);
  }, [nudge, reduce]);

  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = ref.current;
      // Al salir del inicio la tira se recoloca durante la transición: eso no es el dedo, se ignora.
      if (!el || window.location.pathname !== '/') return;
      const i = Math.round(el.scrollLeft / stepOf(el));
      if (i === index) return;
      haptic('light');
      setIndex(i);
    });
  };

  return (
    <div
      ref={ref}
      onScroll={onScroll}
      aria-label="Semanas: desliza para ver otras"
      // En el móvil la tira llega al borde de la pantalla y se difumina en los márgenes.
      className="scrollbar-none -mx-5 snap-x snap-mandatory overflow-x-auto overscroll-x-contain px-5 [mask-image:linear-gradient(to_right,transparent,black_1.5rem,black_calc(100%-1.5rem),transparent)] lg:mx-0 lg:px-0 lg:[mask-image:none]"
    >
      <motion.div animate={nudge} className="flex">
        {weeks.map((w, i) => (
          <div key={w} data-week className="w-full shrink-0 snap-center" aria-hidden={i !== index}>
            {Math.abs(i - index) <= 1 ? <LiveWeek weekStart={w} /> : <WeekDots weekStart={w} sessions={[]} freeWorkouts={[]} />}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
