import { beforeEach, describe, expect, it } from 'vitest';
import { onboardingService, type OnboardingAnswers } from '@/services/onboardingService';
import { planRepository, preferencesRepository } from '@/db/repositories';
import { seedLibrary } from '@/db/seed/seedLibrary';
import { resetDb } from '@/test/db';

const answers: OnboardingAnswers = {
  displayName: '  Lucía ',
  weightUnit: 'kg',
  objectives: ['strength'],
  experience: 'beginner',
  daysPerWeek: 4,
  minutesPerSession: 45,
};

describe('onboardingService', () => {
  beforeEach(async () => {
    await resetDb();
    await seedLibrary(true);
  });

  it('guarda respuestas, prepara el asistente y deja el recorrido pendiente', async () => {
    await onboardingService.complete(answers, 'free');
    const prefs = await preferencesRepository.get();
    expect(prefs.onboardingCompleted).toBe(true);
    expect(prefs.displayName).toBe('Lucía');
    expect(prefs.weeklyActiveTarget).toBe(4);
    expect(prefs.planningProfile?.availableDays).toEqual([0, 1, 3, 4]);
    expect(prefs.planningProfile?.minutesPerDay[0]).toBe(45);
    expect(await onboardingService.isTourPending()).toBe(true);
    expect(await planRepository.list()).toHaveLength(0);
  });

  it('solo crea datos de ejemplo cuando se eligen', async () => {
    await onboardingService.complete(answers, 'demo');
    const plans = await planRepository.list();
    expect(plans).toHaveLength(1);
    expect(plans[0]!.isDemo).toBe(true);
  });

  it('el recorrido se marca como visto una sola vez', async () => {
    await onboardingService.complete(answers, 'free');
    await onboardingService.finishTour();
    expect(await onboardingService.isTourPending()).toBe(false);
  });
});
