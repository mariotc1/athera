import { useLiveQuery } from 'dexie-react-hooks';
import { scheduleRepository, workoutRepository } from '@/db/repositories';
import { addDaysKey, todayKey } from '@/domain/dates';
import { reviewEntryState, reviewWeekFor, type ReviewEntryState } from '@/domain/weeklyReview';
import { weeklyReviewService } from '@/services/weeklyReviewService';

export interface ReviewEntry {
  state: ReviewEntryState;
  weekStart: string | null;
  /** Entrenos completados de esa semana (para marcar el resumen como visto). */
  workouts: number;
}

/**
 * Estado del anuncio del resumen semanal, con una consulta ligera (solo la semana a revisar, las
 * sesiones de hoy y lo ya visto): lo usan el inicio, la barra de navegación y Coach.
 */
export function useWeeklyReviewEntry(): ReviewEntry | undefined {
  return useLiveQuery(async () => {
    const today = todayKey();
    const weekStart = reviewWeekFor(today);
    if (!weekStart) return { state: 'hidden' as const, weekStart: null, workouts: 0 };
    const [workouts, todays, seen] = await Promise.all([
      workoutRepository.listByRange(weekStart, addDaysKey(weekStart, 6)),
      scheduleRepository.listByDate(today),
      weeklyReviewService.seen(),
    ]);
    const done = workouts.filter((w) => w.status === 'completed').length;
    const pendingToday = todays.some((s) => s.status === 'planned');
    return { state: reviewEntryState({ today, workouts: done, pendingToday, seen }), weekStart, workouts: done };
  }, []);
}
