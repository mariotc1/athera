import { motion, useReducedMotion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { addDaysKey, todayKey, weekdayOf } from '@/domain/dates';
import { weeklyReview } from '@/domain/weeklyReview';
import { Mascot } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useTrainingData } from '@/features/coach/hooks/useCoach';
import { useWeeklyReviewEntry } from '@/features/coach/hooks/useWeeklyReview';
import { useSessionsInRange } from '@/features/planner/hooks/usePlanner';

/**
 * El resumen semanal, anunciado en el inicio: Atlas te llama una vez («Ey Mario, se acabó la
 * semana») con un gesto y un pulso que se repite tres veces y para. Al verlo desaparece; si luego
 * registras otro entreno de esa semana, vuelve como «Resumen actualizado».
 */
export function WeeklyReviewEntry({ className }: { className?: string }) {
  const entry = useWeeklyReviewEntry();
  const prefs = usePreferences();
  const data = useTrainingData();
  const reduce = useReducedMotion();
  const today = todayKey();
  const weekStart = entry?.weekStart ?? today;
  const sessions = useSessionsInRange(weekStart, addDaysKey(weekStart, 6));
  if (!entry || entry.state === 'hidden' || !entry.weekStart || !prefs || !data || !sessions) return null;

  const review = weeklyReview({ data, weekStart: entry.weekStart, sessions, weeklyActiveTarget: prefs.weeklyActiveTarget });
  const name = prefs.displayName?.trim().split(/\s+/)[0];
  const monday = weekdayOf(today) === 0;
  const updated = entry.state === 'updated';
  const title = updated ? 'Has sumado un entreno más' : `${name ? `Ey ${name}, ` : ''}${monday ? 'así fue tu semana' : 'se acabó la semana'}`;
  const days = `${review.days} ${review.days === 1 ? 'día' : 'días'}`;
  const detail = review.improve.length ? `${days} y ${review.improve.length} ${review.improve.length === 1 ? 'cosa' : 'cosas'} a mejorar` : `${days} y lo que salió bien`;
  const sub = updated ? 'Lo he tenido en cuenta: tu resumen está al día.' : `Te la resumo: ${detail}.`;

  return (
    <Link
      to={`/semana?semana=${entry.weekStart}`}
      aria-label={`${title}. ${sub}`}
      className={`flex items-center gap-3.5 rounded-[24px] border border-accent/35 bg-accent-soft p-4 transition-transform active:scale-[0.98] ${className ?? ''}`}
    >
      <span className="relative shrink-0">
        {!reduce ? (
          <motion.span
            aria-hidden
            className="absolute inset-1 rounded-full bg-accent/50"
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 1.7], opacity: [0.55, 0] }}
            transition={{ duration: 1.6, repeat: 2, delay: 0.3, ease: 'easeOut' }}
          />
        ) : null}
        <motion.span className="relative block" animate={reduce ? undefined : { rotate: [0, -10, 9, -5, 0] }} transition={{ duration: 0.9, delay: 0.5 }}>
          <Mascot mood="cheer" className="size-12" float={false} />
        </motion.span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-micro font-semibold tracking-[0.14em] text-accent uppercase">{updated ? 'Resumen actualizado' : 'Tu resumen semanal'}</span>
        <span className="mt-0.5 block text-[1.0625rem] leading-tight font-bold tracking-[-0.01em] text-text">{title}</span>
        <span className="mt-0.5 block text-caption text-text-2">{sub}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-accent" aria-hidden />
    </Link>
  );
}
