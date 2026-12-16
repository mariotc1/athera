import { db } from '../database';
import type { ExercisePhoto } from '@/domain/types';

export const exercisePhotoRepository = {
  get(exerciseId: string): Promise<ExercisePhoto | undefined> {
    return db.exercisePhotos.get(exerciseId);
  },

  async listIds(): Promise<Set<string>> {
    return new Set(await db.exercisePhotos.toCollection().primaryKeys());
  },

  put(photo: ExercisePhoto): Promise<string> {
    return db.exercisePhotos.put(photo);
  },

  delete(exerciseId: string): Promise<void> {
    return db.exercisePhotos.delete(exerciseId);
  },
};
