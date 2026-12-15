import { useWeeklyReviewEntry } from '@/features/coach/hooks/useWeeklyReview';

/** ¿Hay algo nuevo en esta pestaña? Por ahora, el resumen semanal sin ver (en Atlas). */
export function useNavNews(): Partial<Record<string, string>> {
  const entry = useWeeklyReviewEntry();
  return entry && entry.state !== 'hidden' ? { '/coach': entry.state === 'updated' ? 'resumen semanal actualizado' : 'resumen semanal nuevo' } : {};
}
