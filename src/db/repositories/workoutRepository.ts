import { db } from '../database';
import type { DateKey, ExerciseSet, Workout, WorkoutExercise } from '@/domain/types';

export const workoutRepository = {
  get(id: string): Promise<Workout | undefined> {
    return db.workouts.get(id);
  },

  async getInProgress(): Promise<Workout | undefined> {
    return db.workouts.where('status').equals('in_progress').first();
  },

  async listCompleted(): Promise<Workout[]> {
    const rows = await db.workouts.where('status').equals('completed').toArray();
    return rows.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  },

  async listByRange(from: DateKey, to: DateKey): Promise<Workout[]> {
    const rows = await db.workouts.where('date').between(from, to, true, true).toArray();
    return rows.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  },

  async listAll(): Promise<Workout[]> {
    const rows = await db.workouts.toArray();
    return rows.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  },

  put(workout: Workout): Promise<string> {
    return db.workouts.put(workout);
  },

  update(id: string, changes: Partial<Workout>): Promise<number> {
    return db.workouts.update(id, { ...changes, updatedAt: new Date().toISOString() });
  },

  delete(id: string): Promise<void> {
    return db.workouts.delete(id);
  },

  // --- Ejercicios del entreno ------------------------------------------------

  async listExercises(workoutId: string): Promise<WorkoutExercise[]> {
    const rows = await db.workoutExercises.where('workoutId').equals(workoutId).toArray();
    return rows.sort((a, b) => a.order - b.order);
  },

  async listExercisesForWorkouts(workoutIds: readonly string[]): Promise<WorkoutExercise[]> {
    return db.workoutExercises.where('workoutId').anyOf([...workoutIds]).toArray();
  },

  listAllExercises(): Promise<WorkoutExercise[]> {
    return db.workoutExercises.toArray();
  },

  async listExercisesByExerciseId(exerciseId: string): Promise<WorkoutExercise[]> {
    return db.workoutExercises.where('exerciseId').equals(exerciseId).toArray();
  },

  getExercise(id: string): Promise<WorkoutExercise | undefined> {
    return db.workoutExercises.get(id);
  },

  putExercise(we: WorkoutExercise): Promise<string> {
    return db.workoutExercises.put(we);
  },

  bulkPutExercises(rows: WorkoutExercise[]): Promise<string> {
    return db.workoutExercises.bulkPut(rows);
  },

  updateExercise(id: string, changes: Partial<WorkoutExercise>): Promise<number> {
    return db.workoutExercises.update(id, changes);
  },

  deleteExercise(id: string): Promise<void> {
    return db.workoutExercises.delete(id);
  },

  // --- Series ----------------------------------------------------------------

  async listSets(workoutId: string): Promise<ExerciseSet[]> {
    const rows = await db.exerciseSets.where('workoutId').equals(workoutId).toArray();
    return rows.sort((a, b) => a.order - b.order);
  },

  async listSetsForWorkouts(workoutIds: readonly string[]): Promise<ExerciseSet[]> {
    return db.exerciseSets.where('workoutId').anyOf([...workoutIds]).toArray();
  },

  listAllSets(): Promise<ExerciseSet[]> {
    return db.exerciseSets.toArray();
  },

  async listSetsByExercise(exerciseId: string): Promise<ExerciseSet[]> {
    return db.exerciseSets.where('exerciseId').equals(exerciseId).toArray();
  },

  async listSetsOfWorkoutExercise(workoutExerciseId: string): Promise<ExerciseSet[]> {
    const rows = await db.exerciseSets.where('workoutExerciseId').equals(workoutExerciseId).toArray();
    return rows.sort((a, b) => a.order - b.order);
  },

  async countSetsByExercise(exerciseId: string): Promise<number> {
    return db.exerciseSets.where('exerciseId').equals(exerciseId).count();
  },

  getSet(id: string): Promise<ExerciseSet | undefined> {
    return db.exerciseSets.get(id);
  },

  putSet(set: ExerciseSet): Promise<string> {
    return db.exerciseSets.put(set);
  },

  bulkPutSets(sets: ExerciseSet[]): Promise<string> {
    return db.exerciseSets.bulkPut(sets);
  },

  updateSet(id: string, changes: Partial<ExerciseSet>): Promise<number> {
    return db.exerciseSets.update(id, changes);
  },

  deleteSet(id: string): Promise<void> {
    return db.exerciseSets.delete(id);
  },

  async deleteSetsOfWorkoutExercise(workoutExerciseId: string): Promise<number> {
    return db.exerciseSets.where('workoutExerciseId').equals(workoutExerciseId).delete();
  },
};
