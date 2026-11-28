import { db } from '../database';
import type { PersonalRecord } from '@/domain/types';

export const recordRepository = {
  async listAll(): Promise<PersonalRecord[]> {
    const rows = await db.personalRecords.toArray();
    return rows.sort((a, b) => b.achievedAt.localeCompare(a.achievedAt));
  },

  listByExercise(exerciseId: string): Promise<PersonalRecord[]> {
    return db.personalRecords.where('exerciseId').equals(exerciseId).toArray();
  },

  listByWorkout(workoutId: string): Promise<PersonalRecord[]> {
    return db.personalRecords.where('workoutId').equals(workoutId).toArray();
  },

  bulkPut(records: PersonalRecord[]): Promise<string> {
    return db.personalRecords.bulkPut(records);
  },

  clear(): Promise<void> {
    return db.personalRecords.clear();
  },
};
