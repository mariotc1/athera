import { db } from '../database';
import type { UnlockedAchievement } from '@/domain/types';

export const achievementRepository = {
  listAll(): Promise<UnlockedAchievement[]> {
    return db.achievements.toArray();
  },

  bulkPut(rows: UnlockedAchievement[]): Promise<string> {
    return db.achievements.bulkPut(rows);
  },
};
