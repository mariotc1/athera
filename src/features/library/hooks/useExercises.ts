import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { exerciseRepository } from '@/db/repositories';
import { exerciseService } from '@/services/exerciseService';
import type { Exercise } from '@/domain/types';
import { exerciseBoard, type BoardEntry } from '@/domain/exerciseBoard';
import { useTrainingData } from '@/features/coach/hooks/useCoach';

export function useExercises(): Exercise[] | undefined {
  return useLiveQuery(() => exerciseRepository.listActive(), []);
}

/** Todos los ejercicios, incluidos los archivados (para resolver referencias históricas). */
export function useExerciseMap(): Map<string, Exercise> | undefined {
  const all = useLiveQuery(() => exerciseRepository.listAll(), []);
  return useMemo(() => (all ? new Map(all.map((e) => [e.id, e])) : undefined), [all]);
}

export function useExercise(id: string | undefined): Exercise | null | undefined {
  return useLiveQuery(async () => (id ? ((await exerciseRepository.get(id)) ?? null) : null), [id]);
}

export function useFavoriteIds(): Set<string> | undefined {
  const favs = useLiveQuery(() => exerciseRepository.listFavorites(), []);
  return useMemo(() => (favs ? new Set(favs.map((f) => f.exerciseId)) : undefined), [favs]);
}

export function useRecentExerciseIds(): string[] | undefined {
  return useLiveQuery(() => exerciseService.recentExerciseIds(), []);
}

/** Última serie top de cada ejercicio entrenado, para enseñarla al elegir («última 60 kg × 8»). */
export function useLastPerformance(): Map<string, BoardEntry['last']> | undefined {
  const data = useTrainingData();
  return useMemo(() => (data ? new Map(exerciseBoard(data).flatMap((s) => s.entries.map((e) => [e.exerciseId, e.last] as const))) : undefined), [data]);
}
