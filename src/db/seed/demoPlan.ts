import { defaultPlannedExercise, estimateSessionMinutes } from '@/domain/planning';
import type { Exercise, SessionKind, TrainingGroup, Weekday } from '@/domain/types';
import type { SessionDraft } from '@/services/scheduleService';
import { LIBRARY_EXERCISES } from './exercises';

const libraryMap = new Map<string, Exercise>(
  LIBRARY_EXERCISES.map((e) => [e.id, { ...e, source: 'library', archived: false, createdAt: '', updatedAt: '' }]),
);

function session(weekday: Weekday, name: string, kind: SessionKind, groups: TrainingGroup[], ids: string[]): SessionDraft & { weekday: Weekday } {
  const exercises = ids.map((id, i) => {
    const ex = libraryMap.get(id);
    if (!ex) throw new Error(`Ejercicio de ejemplo desconocido: ${id}`);
    return defaultPlannedExercise(ex, `demo-${weekday}-${i}`);
  });
  return { weekday, name, kind, groups, exercises, estimatedMin: estimateSessionMinutes(exercises, libraryMap) };
}

/** Plan de ejemplo: Empuje / Tirón / Pierna + Torso / Pierna, con cardio ligero. Siempre marcado como demo. */
export function demoPlanTemplates(): (SessionDraft & { weekday: Weekday })[] {
  return [
    session(0, 'Empuje', 'strength', ['chest', 'shoulders', 'triceps'], ['bench-press-barbell', 'incline-press-dumbbell', 'shoulder-press-dumbbell', 'lateral-raise-dumbbell', 'triceps-pushdown']),
    session(1, 'Tirón', 'strength', ['back', 'biceps'], ['lat-pulldown', 'barbell-row', 'seated-cable-row', 'face-pull', 'hammer-curl']),
    session(2, 'Pierna', 'strength', ['quads', 'hamstrings', 'glutes', 'calves'], ['back-squat', 'romanian-deadlift', 'leg-press', 'lying-leg-curl', 'standing-calf-raise']),
    session(3, 'Cardio suave', 'cardio', ['cardio'], ['cycling']),
    session(4, 'Torso', 'strength', ['chest', 'back', 'shoulders'], ['chest-press-machine', 'pull-up', 'dumbbell-row', 'cable-fly', 'rear-delt-fly-machine']),
    session(5, 'Pierna y core', 'strength', ['glutes', 'quads', 'core'], ['hip-thrust', 'bulgarian-split-squat', 'leg-extension', 'seated-leg-curl', 'plank']),
  ];
}

export const DEMO_PLAN_NAME = 'Plan de ejemplo';
