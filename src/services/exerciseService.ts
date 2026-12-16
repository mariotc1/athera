import { exercisePhotoRepository, exerciseRepository, workoutRepository } from '@/db/repositories';
import { customExerciseSchema, type CustomExerciseInput } from '@/domain/schemas';
import type { Exercise, ExerciseSnapshot } from '@/domain/types';
import { createId, nowIso } from '@/lib/id';

export function snapshotOf(e: Exercise): ExerciseSnapshot {
  return {
    nameEs: e.nameEs,
    primaryMuscles: [...e.primaryMuscles],
    secondaryMuscles: [...e.secondaryMuscles],
    category: e.category,
    equipment: [...e.equipment],
    type: e.type,
    cardioActivity: e.cardioActivity,
  };
}

export const exerciseService = {
  async createCustom(input: CustomExerciseInput): Promise<Exercise> {
    const data = customExerciseSchema.parse(input);
    const now = nowIso();
    const exercise: Exercise = {
      ...data,
      id: `custom-${createId()}`,
      source: 'custom',
      aliases: [],
      cardioActivity: data.type === 'cardio' ? 'other' : undefined,
      archived: false,
      createdAt: now,
      updatedAt: now,
    };
    await exerciseRepository.put(exercise);
    return exercise;
  },

  /**
   * Edita un ejercicio personalizado. El historial no cambia: cada entreno guarda un snapshot
   * del nombre y los músculos en el momento en que se realizó.
   */
  async updateCustom(id: string, input: CustomExerciseInput): Promise<Exercise> {
    const current = await exerciseRepository.get(id);
    if (!current) throw new Error('El ejercicio no existe');
    if (current.source !== 'custom') throw new Error('Los ejercicios de la biblioteca no se pueden editar');
    const data = customExerciseSchema.parse(input);
    const next: Exercise = {
      ...current,
      ...data,
      cardioActivity: data.type === 'cardio' ? (current.cardioActivity ?? 'other') : undefined,
      // Sin ilustración en el formulario significa quitarla, no conservar la anterior.
      imageRef: data.imageRef,
      updatedAt: nowIso(),
    };
    await exerciseRepository.put(next);
    return next;
  },

  /**
   * Elimina un ejercicio personalizado. Si ya tiene historial se archiva (deja de aparecer en la
   * biblioteca pero los entrenos antiguos lo siguen mostrando).
   */
  async removeCustom(id: string): Promise<'deleted' | 'archived'> {
    const current = await exerciseRepository.get(id);
    if (!current) return 'deleted';
    if (current.source !== 'custom') throw new Error('Los ejercicios de la biblioteca no se pueden eliminar');
    const used = (await workoutRepository.listExercisesByExerciseId(id)).length > 0;
    if (used) {
      await exerciseRepository.update(id, { archived: true, updatedAt: nowIso() });
      await exerciseRepository.setFavorite(id, false);
      return 'archived';
    }
    await exerciseRepository.delete(id);
    await exerciseRepository.setFavorite(id, false);
    await exercisePhotoRepository.delete(id);
    return 'deleted';
  },

  /** Foto propia de un ejercicio personalizado (ya reducida, ver `fitImage`). */
  async setPhoto(exerciseId: string, dataUrl: string): Promise<void> {
    const current = await exerciseRepository.get(exerciseId);
    if (current?.source !== 'custom') throw new Error('Solo los ejercicios propios pueden llevar foto');
    await exercisePhotoRepository.put({ exerciseId, dataUrl, updatedAt: nowIso() });
  },

  removePhoto(exerciseId: string): Promise<void> {
    return exercisePhotoRepository.delete(exerciseId);
  },

  async restoreCustom(id: string): Promise<void> {
    await exerciseRepository.update(id, { archived: false, updatedAt: nowIso() });
  },

  toggleFavorite(id: string, favorite: boolean): Promise<void> {
    return exerciseRepository.setFavorite(id, favorite);
  },

  /** Ejercicios usados recientemente (por fecha del último entreno en que aparecen). */
  async recentExerciseIds(limit = 12): Promise<string[]> {
    const workouts = (await workoutRepository.listAll()).filter((w) => w.status !== 'abandoned').slice(0, 30);
    if (workouts.length === 0) return [];
    const rank = new Map(workouts.map((w, i) => [w.id, i]));
    const rows = await workoutRepository.listExercisesForWorkouts(workouts.map((w) => w.id));
    rows.sort((a, b) => (rank.get(a.workoutId) ?? 0) - (rank.get(b.workoutId) ?? 0) || a.order - b.order);
    const ids: string[] = [];
    for (const r of rows) {
      if (!ids.includes(r.exerciseId)) ids.push(r.exerciseId);
      if (ids.length >= limit) break;
    }
    return ids;
  },
};
