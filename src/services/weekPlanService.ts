import { APP_STATE_KEYS, appStateRepository, exerciseRepository, planRepository, scheduleRepository, workoutRepository } from '@/db/repositories';
import { todayKey, weekStartOf } from '@/domain/dates';
import { estimateSessionMinutes } from '@/domain/planning';
import { plannedFromDone, type WeekSession } from '@/domain/weekAsPlan';
import type { DateKey, TrainingPlan } from '@/domain/types';
import { nowIso } from '@/lib/id';
import { planService } from './planService';

/**
 * Lo entrenado, guardado como plan: la semana entera como plan nuevo o una sesión del plan
 * actualizada con lo que se hizo. Ver `domain/weekAsPlan.ts`.
 */
export const weekPlanService = {
  /** Crea el plan con las sesiones de la semana. Lo entrenado hoy queda como hecho, no pendiente. */
  async saveWeekAsPlan(name: string, sessions: readonly WeekSession[], today = todayKey()): Promise<TrainingPlan> {
    const map = await exerciseRepository.getMany(sessions.flatMap((s) => s.exercises.map((e) => e.exerciseId)));
    const plan = await planService.createPlan(
      { name: name.trim() || 'Mi semana', splitType: 'custom', origin: 'manual' },
      sessions.map((s) => ({ weekday: s.weekday, name: s.name, kind: s.kind, groups: s.groups, exercises: s.exercises, estimatedMin: estimateSessionMinutes(s.exercises, map) })),
    );
    // El plan empieza hoy: si hoy ya entrenaste, esa sesión no debe aparecer como pendiente.
    const todays = (await scheduleRepository.listByDate(today)).filter((s) => s.planId === plan.id && s.status === 'planned');
    const templates = await planRepository.listTemplates(plan.id);
    for (const s of todays) {
      const tpl = templates.find((x) => x.id === s.templateId);
      const source = sessions.find((x) => x.name === tpl?.name && x.weekday === tpl?.weekday);
      const workout = source ? await workoutRepository.get(source.workoutId) : undefined;
      if (!workout || workout.date !== today) continue;
      await scheduleRepository.put({ ...s, status: 'completed', workoutId: workout.id, updatedAt: nowIso() });
      await workoutRepository.update(workout.id, { scheduledSessionId: s.id, planId: plan.id });
    }
    return plan;
  },

  /** Actualiza la sesión del plan con lo hecho en un entreno (los ejercicios que seguían, igual). */
  async saveWorkoutToTemplate(templateId: string, workoutId: string): Promise<void> {
    const tpl = await planRepository.getTemplate(templateId);
    if (!tpl) throw new Error('La sesión del plan no existe');
    const [exercises, sets] = await Promise.all([workoutRepository.listExercises(workoutId), workoutRepository.listSets(workoutId)]);
    const next = plannedFromDone(exercises, sets, tpl.exercises);
    if (!next.length) return;
    const map = await exerciseRepository.getMany(next.map((e) => e.exerciseId));
    const { name, kind, groups, customActivity, notes } = tpl;
    await planService.updateTemplate(templateId, { name, kind, groups, customActivity, notes, exercises: next, estimatedMin: estimateSessionMinutes(next, map) });
  },

  async dismissedWeek(): Promise<DateKey | null> {
    return (await appStateRepository.get<DateKey>(APP_STATE_KEYS.weekPlanOfferDismissed)) ?? null;
  },

  async dismissOffer(today = todayKey()): Promise<void> {
    await appStateRepository.set(APP_STATE_KEYS.weekPlanOfferDismissed, weekStartOf(today));
  },
};
