import { useLiveQuery } from 'dexie-react-hooks';
import { recordRepository, scheduleRepository, workoutRepository } from '@/db/repositories';
import type { DateKey, ExerciseSet, PersonalRecord, ScheduledSession, Workout, WorkoutExercise } from '@/domain/types';
import { workoutService, type PreviousPerformance } from '@/services/workoutService';

export interface WorkoutBundle {
  workout: Workout;
  exercises: WorkoutExercise[];
  sets: ExerciseSet[];
}

/** Entreno en curso (null si no hay ninguno, undefined mientras carga). */
export function useActiveWorkout(): WorkoutBundle | null | undefined {
  return useLiveQuery(async () => {
    const workout = await workoutRepository.getInProgress();
    if (!workout) return null;
    const [exercises, sets] = await Promise.all([workoutRepository.listExercises(workout.id), workoutRepository.listSets(workout.id)]);
    return { workout, exercises, sets };
  }, []);
}

export function useWorkoutBundle(id: string | undefined): WorkoutBundle | null | undefined {
  return useLiveQuery(async () => {
    if (!id) return null;
    const workout = await workoutRepository.get(id);
    if (!workout) return null;
    const [exercises, sets] = await Promise.all([workoutRepository.listExercises(id), workoutRepository.listSets(id)]);
    return { workout, exercises, sets };
  }, [id]);
}

export function useInProgressWorkout(): Workout | null | undefined {
  return useLiveQuery(async () => (await workoutRepository.getInProgress()) ?? null, []);
}

export function usePreviousPerformance(exerciseId: string, excludeWorkoutId?: string): PreviousPerformance | null | undefined {
  return useLiveQuery(() => workoutService.previousPerformance(exerciseId, excludeWorkoutId), [exerciseId, excludeWorkoutId]);
}

export function useWorkoutRecords(workoutId: string | undefined): PersonalRecord[] | undefined {
  return useLiveQuery(async () => (workoutId ? recordRepository.listByWorkout(workoutId) : []), [workoutId]);
}

/** Sesiones de un día pasado que aún pueden registrarse (planificadas o saltadas). */
export function useLoggableSessions(date: DateKey | null): ScheduledSession[] | undefined {
  return useLiveQuery(
    async () => (date ? (await scheduleRepository.listByDate(date)).filter((s) => s.status === 'planned' || s.status === 'skipped') : []),
    [date],
  );
}
