import { describe, expect, it } from 'vitest';
import { defaultSessionName, presetLine, presetMuscles, SESSION_PRESETS, sessionPreset } from '@/domain/sessionPresets';
import { suggestSessionExercises } from '@/domain/planner/engine';
import { defaultPlanningProfile } from '@/domain/onboarding';
import { estimateSessionMinutes } from '@/domain/planning';
import { LIBRARY_EXERCISES } from '@/db/seed/exercises';
import type { Exercise } from '@/domain/types';

const library: Exercise[] = LIBRARY_EXERCISES.map((e) => ({ ...e, source: 'library', archived: false, createdAt: '', updatedAt: '' }));
const byId = new Map(library.map((e) => [e.id, e]));
const profile = defaultPlanningProfile({ experience: 'intermediate', objectives: ['hypertrophy'] });

describe('puntos de partida de una sesión', () => {
  it('tienen ids únicos y se encuentran por id', () => {
    expect(new Set(SESSION_PRESETS.map((p) => p.id)).size).toBe(SESSION_PRESETS.length);
    expect(sessionPreset('legs')?.name).toBe('Pierna');
    expect(sessionPreset('nada')).toBeUndefined();
    expect(presetLine(sessionPreset('pull')!)).toBe('Espalda y bíceps');
    expect(presetMuscles(sessionPreset('pull')!)).toEqual(expect.arrayContaining(['lats', 'biceps']));
    expect(presetMuscles(sessionPreset('pull')!)).not.toContain('chest');
  });

  it('el nombre por defecto sale de los grupos o del tipo', () => {
    expect(defaultSessionName(['chest', 'triceps', 'shoulders'], 'strength')).toBe('Pecho y tríceps');
    expect(defaultSessionName(['back'], 'strength')).toBe('Espalda');
    expect(defaultSessionName([], 'cardio')).toBe('Cardio');
  });
});

describe('Atlas propone ejercicios para una sesión manual', () => {
  it('solo de los grupos pedidos y dentro del tiempo', () => {
    const list = suggestSessionExercises(['back', 'biceps'], 45, library, profile);
    expect(list.length).toBeGreaterThanOrEqual(3);
    for (const pe of list) {
      const ex = byId.get(pe.exerciseId)!;
      expect(ex.primaryMuscles.some((m) => ['lats', 'upper_back', 'traps', 'lower_back', 'biceps'].includes(m))).toBe(true);
    }
    expect(estimateSessionMinutes(list, byId)).toBeLessThanOrEqual(50);
  });

  it('respeta el material y no propone nada para cardio', () => {
    const home = { ...profile, equipment: ['dumbbell', 'bodyweight'] as const };
    for (const pe of suggestSessionExercises(['chest'], 30, library, { ...home, equipment: [...home.equipment] })) {
      expect(byId.get(pe.exerciseId)!.equipment.some((e) => e === 'dumbbell' || e === 'bodyweight')).toBe(true);
    }
    expect(suggestSessionExercises(['cardio'], 30, library, profile)).toEqual([]);
  });
});
