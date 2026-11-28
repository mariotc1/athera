import { db } from '../database';
import type { Exercise, ExerciseFavorite } from '@/domain/types';

export const exerciseRepository = {
  /** Ejercicios activos (no archivados), biblioteca y personalizados. */
  async listActive(): Promise<Exercise[]> {
    const all = await db.exercises.toArray();
    return all.filter((e) => !e.archived).sort((a, b) => a.nameEs.localeCompare(b.nameEs, 'es'));
  },

  listAll(): Promise<Exercise[]> {
    return db.exercises.toArray();
  },

  get(id: string): Promise<Exercise | undefined> {
    return db.exercises.get(id);
  },

  async getMany(ids: readonly string[]): Promise<Map<string, Exercise>> {
    const rows = await db.exercises.bulkGet([...ids]);
    const map = new Map<string, Exercise>();
    for (const r of rows) if (r) map.set(r.id, r);
    return map;
  },

  put(exercise: Exercise): Promise<string> {
    return db.exercises.put(exercise);
  },

  bulkPut(exercises: Exercise[]): Promise<string> {
    return db.exercises.bulkPut(exercises);
  },

  update(id: string, changes: Partial<Exercise>): Promise<number> {
    return db.exercises.update(id, changes);
  },

  delete(id: string): Promise<void> {
    return db.exercises.delete(id);
  },

  async listFavorites(): Promise<ExerciseFavorite[]> {
    return db.exerciseFavorites.toArray();
  },

  async isFavorite(exerciseId: string): Promise<boolean> {
    return (await db.exerciseFavorites.get(exerciseId)) !== undefined;
  },

  async setFavorite(exerciseId: string, favorite: boolean): Promise<void> {
    if (favorite) await db.exerciseFavorites.put({ exerciseId, createdAt: new Date().toISOString() });
    else await db.exerciseFavorites.delete(exerciseId);
  },
};
