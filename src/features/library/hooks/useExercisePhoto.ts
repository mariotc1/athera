import { useLiveQuery } from 'dexie-react-hooks';
import { exercisePhotoRepository } from '@/db/repositories';

/** Foto propia de un ejercicio (solo los personalizados la tienen); `null` si no hay. */
export function useExercisePhoto(exerciseId: string | undefined): string | null | undefined {
  return useLiveQuery(async () => (exerciseId ? ((await exercisePhotoRepository.get(exerciseId))?.dataUrl ?? null) : null), [exerciseId]);
}
