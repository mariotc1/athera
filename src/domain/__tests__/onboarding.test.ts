import { describe, expect, it } from 'vitest';
import { defaultPlanningProfile, spreadTrainingDays } from '../onboarding';
import { profileProblems } from '../planner/engine';

describe('spreadTrainingDays', () => {
  it('devuelve exactamente el número de días pedido, ordenados y sin repetir', () => {
    for (let n = 1; n <= 7; n++) {
      const days = spreadTrainingDays(n);
      expect(days).toHaveLength(n);
      expect(new Set(days).size).toBe(n);
      expect([...days].sort((a, b) => a - b)).toEqual(days);
    }
  });

  it('deja descanso entre sesiones cuando hay margen', () => {
    expect(spreadTrainingDays(3)).toEqual([0, 2, 4]);
    expect(spreadTrainingDays(2)).toEqual([0, 3]);
  });

  it('acota valores fuera de rango', () => {
    expect(spreadTrainingDays(0)).toHaveLength(1);
    expect(spreadTrainingDays(12)).toHaveLength(7);
  });
});

describe('defaultPlanningProfile', () => {
  it('genera un perfil válido para el asistente', () => {
    const p = defaultPlanningProfile({ experience: 'beginner', objectives: ['strength'], daysPerWeek: 4, minutesPerSession: 45 });
    expect(profileProblems(p)).toEqual([]);
    expect(p.availableDays).toEqual([0, 1, 3, 4]);
    expect(Object.values(p.minutesPerDay)).toEqual([45, 45, 45, 45]);
    expect(p.includeCardio).toBe(false);
  });

  it('propone cardio si el objetivo lo sugiere y usa hipertrofia por defecto', () => {
    expect(defaultPlanningProfile({ experience: 'intermediate', objectives: ['fat_loss'] }).includeCardio).toBe(true);
    expect(defaultPlanningProfile({ experience: 'intermediate', objectives: [] }).objectives).toEqual(['hypertrophy']);
  });
});
