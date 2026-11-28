import { scheduleRepository, workoutRepository } from '@/db/repositories';
import { completedExerciseIds, workoutTotals, type WorkoutTotals } from '@/domain/workoutMetrics';
import { groupsFromSnapshots } from '@/domain/planning';
import { isPartial } from '@/domain/activity';
import type { DateKey, ExerciseSet, ScheduledSession, TrainingGroup, Workout, WorkoutExercise } from '@/domain/types';

export interface HistoryData {
  workouts: Workout[];
  exercises: WorkoutExercise[];
  sets: ExerciseSet[];
  sessions: ScheduledSession[];
}

export interface WorkoutSummary {
  workout: Workout;
  totals: WorkoutTotals;
  groups: TrainingGroup[];
  exerciseIds: string[];
  exerciseNames: string[];
  partial: boolean;
}

export const historyService = {
  async loadRange(from: DateKey, to: DateKey): Promise<HistoryData> {
    const workouts = (await workoutRepository.listByRange(from, to)).filter((w) => w.status !== 'in_progress');
    const ids = workouts.map((w) => w.id);
    const [exercises, sets, sessions] = await Promise.all([
      workoutRepository.listExercisesForWorkouts(ids),
      workoutRepository.listSetsForWorkouts(ids),
      scheduleRepository.listByRange(from, to),
    ]);
    return { workouts, exercises, sets, sessions };
  },

  /** Todo el historial (entrenos terminados o abandonados). */
  async loadAll(): Promise<HistoryData> {
    const workouts = (await workoutRepository.listAll()).filter((w) => w.status !== 'in_progress');
    const [exercises, sets, sessions] = await Promise.all([workoutRepository.listAllExercises(), workoutRepository.listAllSets(), scheduleRepository.listAll()]);
    const ids = new Set(workouts.map((w) => w.id));
    return { workouts, exercises: exercises.filter((e) => ids.has(e.workoutId)), sets: sets.filter((s) => ids.has(s.workoutId)), sessions };
  },

  summarize(data: Pick<HistoryData, 'workouts' | 'exercises' | 'sets'>): WorkoutSummary[] {
    const exBy = new Map<string, WorkoutExercise[]>();
    for (const e of data.exercises) exBy.set(e.workoutId, [...(exBy.get(e.workoutId) ?? []), e]);
    const setsBy = new Map<string, ExerciseSet[]>();
    for (const s of data.sets) setsBy.set(s.workoutId, [...(setsBy.get(s.workoutId) ?? []), s]);
    return data.workouts.map((workout) => {
      const ex = (exBy.get(workout.id) ?? []).sort((a, b) => a.order - b.order);
      const sets = setsBy.get(workout.id) ?? [];
      return {
        workout,
        totals: workoutTotals(ex, sets),
        groups: groupsFromSnapshots(ex.map((e) => e.snapshot)),
        exerciseIds: ex.map((e) => e.exerciseId),
        exerciseNames: ex.map((e) => e.snapshot.nameEs),
        partial: workout.status === 'completed' && isPartial(workout, completedExerciseIds(ex, sets).size),
      };
    });
  },
};
