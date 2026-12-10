import { describe, expect, it } from 'vitest';
import { defaultPlanningProfile } from '@/domain/onboarding';
import { discomfortsOf, patternsFor, PLACE_EQUIPMENT, placeOf, withDays, withGoal, withMinutes } from '@/domain/planner/assistantProfile';

const base = defaultPlanningProfile({ experience: 'beginner', objectives: ['hypertrophy'], daysPerWeek: 3, minutesPerSession: 45 });

describe('respuestas del asistente', () => {
  it('el objetivo ajusta el cardio recomendado', () => {
    expect(withGoal(base, 'fat_loss')).toMatchObject({ objectives: ['fat_loss'], includeCardio: true, cardioSessions: 2 });
    expect(withGoal(base, 'strength')).toMatchObject({ objectives: ['strength'], includeCardio: false });
  });

  it('los días marcados son los de entreno; con siete se deja uno de descanso', () => {
    const p = withDays(base, [4, 0, 2]);
    expect(p).toMatchObject({ availableDays: [0, 2, 4], daysPerWeek: 3 });
    expect(p.minutesPerDay).toEqual({ 0: 45, 2: 45, 4: 45 });
    expect(withDays(base, [0, 1, 2, 3, 4, 5, 6]).daysPerWeek).toBe(6);
  });

  it('el tiempo se aplica a todos los días o a uno', () => {
    expect(withMinutes(base, 75).minutesPerDay).toEqual(Object.fromEntries(base.availableDays.map((d) => [d, 75])));
    expect(withMinutes(base, 30, base.availableDays[0]).minutesPerDay[base.availableDays[0]!]).toBe(30);
  });

  it('el lugar se traduce a equipamiento y vuelta', () => {
    expect(placeOf(PLACE_EQUIPMENT.home)).toBe('home');
    expect(placeOf(['dumbbell'])).toBeNull();
    expect(placeOf([])).toBe('gym');
  });

  it('las molestias se traducen a movimientos a evitar y vuelta', () => {
    const patterns = patternsFor(['knees', 'lower_back']);
    expect(patterns).toEqual(['squat', 'lunge', 'hinge', 'carry']);
    expect(discomfortsOf(patterns)).toEqual(['knees', 'lower_back']);
  });
});
