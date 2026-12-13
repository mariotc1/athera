import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { addDaysKey, todayKey } from '@/domain/dates';
import { reviewTeaser, reviewWeekFor, weekLabelOf, weeklyReview } from '@/domain/weeklyReview';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useTrainingData } from '@/features/coach/hooks/useCoach';
import { useSessionsInRange } from '@/features/planner/hooks/usePlanner';

/**
 * Entrada a «Tu semana con Atlas» en el inicio: una sola fila, solo el domingo (semana en curso)
 * y el lunes (la que terminó), y solo si esa semana entrenaste.
 */
export function WeeklyReviewEntry({ className }: { className?: string }) {
  const today = todayKey();
  const weekStart = reviewWeekFor(today);
  const data = useTrainingData();
  const prefs = usePreferences();
  const sessions = useSessionsInRange(weekStart ?? today, addDaysKey(weekStart ?? today, 6));
  const review = useMemo(
    () => (weekStart && data && prefs && sessions ? weeklyReview({ data, weekStart, sessions, weeklyActiveTarget: prefs.weeklyActiveTarget }) : null),
    [weekStart, data, prefs, sessions],
  );
  if (!weekStart || !review || review.days === 0) return null;
  return (
    <Link
      to={`/semana?semana=${weekStart}`}
      className={`flex min-h-16 items-center gap-3 rounded-[22px] border border-accent/30 bg-accent-soft px-3.5 py-2.5 active:opacity-80 ${className ?? ''}`}
    >
      <Mascot mood="cheer" className="size-10 shrink-0" float={false} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-text">
          {weekLabelOf(weekStart, today)} con {MASCOT_NAME}
        </span>
        <span className="block truncate text-caption text-text-2">{reviewTeaser(review)}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-accent" aria-hidden />
    </Link>
  );
}
