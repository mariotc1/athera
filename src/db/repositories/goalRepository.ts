import { db } from '../database';
import type { WeeklyGoal } from '@/domain/types';

export const goalRepository = {
  async listAll(): Promise<WeeklyGoal[]> {
    const rows = await db.goals.toArray();
    return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  put(goal: WeeklyGoal): Promise<string> {
    return db.goals.put(goal);
  },

  update(id: string, changes: Partial<WeeklyGoal>): Promise<number> {
    return db.goals.update(id, changes);
  },

  delete(id: string): Promise<void> {
    return db.goals.delete(id);
  },
};
