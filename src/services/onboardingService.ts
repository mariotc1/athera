import { defaultPlanningProfile } from '@/domain/onboarding';
import type { BodyFigure, ExperienceLevel, TrainingObjective, WeightUnit } from '@/domain/types';
import { APP_STATE_KEYS, appStateRepository, preferencesRepository } from '@/db/repositories';
import { planService } from './planService';

export interface OnboardingAnswers {
  displayName: string;
  weightUnit: WeightUnit;
  bodyFigure?: BodyFigure;
  objectives: TrainingObjective[];
  experience: ExperienceLevel;
  daysPerWeek: number;
  minutesPerSession: number;
}

export type OnboardingStart = 'assistant' | 'demo' | 'free';

export const onboardingService = {
  /**
   * Guarda las respuestas, deja preparado el perfil del asistente y marca el
   * recorrido guiado como pendiente. El plan de ejemplo solo se crea si el
   * usuario lo elige explícitamente.
   */
  async complete(answers: OnboardingAnswers, start: OnboardingStart): Promise<void> {
    await preferencesRepository.update({
      displayName: answers.displayName.trim(),
      weightUnit: answers.weightUnit,
      bodyFigure: answers.bodyFigure ?? 'male',
      objectives: answers.objectives,
      experience: answers.experience,
      weeklyActiveTarget: answers.daysPerWeek,
      planningProfile: defaultPlanningProfile({
        experience: answers.experience,
        objectives: answers.objectives,
        daysPerWeek: answers.daysPerWeek,
        minutesPerSession: answers.minutesPerSession,
      }),
      onboardingCompleted: true,
    });
    await appStateRepository.set(APP_STATE_KEYS.tourPending, true);
    if (start === 'demo') await planService.createDemoPlan();
  },

  async isTourPending(): Promise<boolean> {
    return (await appStateRepository.get<boolean>(APP_STATE_KEYS.tourPending)) === true;
  },

  async finishTour(): Promise<void> {
    await appStateRepository.remove(APP_STATE_KEYS.tourPending);
  },
};
