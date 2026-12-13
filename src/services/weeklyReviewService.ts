import { APP_STATE_KEYS, appStateRepository } from '@/db/repositories';
import type { DateKey } from '@/domain/types';
import type { ReviewSeen } from '@/domain/weeklyReview';

/** Recuerda qué resumen semanal se vio para no volver a anunciarlo (salvo que haya entrenos nuevos). */
export const weeklyReviewService = {
  async seen(): Promise<ReviewSeen | null> {
    return (await appStateRepository.get<ReviewSeen>(APP_STATE_KEYS.weeklyReviewSeen)) ?? null;
  },

  async markSeen(weekStart: DateKey, workouts: number): Promise<void> {
    await appStateRepository.set<ReviewSeen>(APP_STATE_KEYS.weeklyReviewSeen, { weekStart, workouts });
  },
};
