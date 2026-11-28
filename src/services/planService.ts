import { db } from '@/db/database';
import { planRepository } from '@/db/repositories';
import type { SessionTemplate, SplitType, TrainingPlan, Weekday } from '@/domain/types';
import { createId, nowIso } from '@/lib/id';
import { scheduleService, type SessionDraft } from './scheduleService';

const PLAN_TABLES = [db.plans, db.sessionTemplates, db.scheduledSessions, db.weeklySchedules];

export const planService = {
  /** Crea un plan y lo activa (solo puede haber uno activo). */
  async createPlan(input: { name: string; splitType: SplitType; origin?: TrainingPlan['origin']; isDemo?: boolean; explanation?: string[] }, templates: (SessionDraft & { weekday: Weekday })[] = []): Promise<TrainingPlan> {
    const now = nowIso();
    const plan: TrainingPlan = {
      id: createId(),
      name: input.name.trim() || 'Mi plan',
      splitType: input.splitType,
      origin: input.origin ?? 'manual',
      isActive: true,
      isDemo: input.isDemo ?? false,
      explanation: input.explanation,
      createdAt: now,
      updatedAt: now,
    };
    await db.transaction('rw', PLAN_TABLES, async () => {
      for (const p of await planRepository.list()) if (p.isActive) await planRepository.update(p.id, { isActive: false });
      await planRepository.put(plan);
      const order = new Map<number, number>();
      await planRepository.bulkPutTemplates(
        templates.map((tpl) => {
          const n = order.get(tpl.weekday) ?? 0;
          order.set(tpl.weekday, n + 1);
          return { ...tpl, id: createId(), planId: plan.id, order: n, createdAt: now, updatedAt: now };
        }),
      );
    });
    await scheduleService.resyncFromToday();
    return plan;
  },

  /** Devuelve el plan activo o crea uno vacío. */
  async ensureActivePlan(): Promise<TrainingPlan> {
    return (await planRepository.getActive()) ?? planService.createPlan({ name: 'Mi plan', splitType: 'custom' });
  },

  async createDemoPlan(): Promise<TrainingPlan> {
    const { demoPlanTemplates, DEMO_PLAN_NAME } = await import('@/db/seed/demoPlan');
    return planService.createPlan({ name: DEMO_PLAN_NAME, splitType: 'push_pull_legs', origin: 'demo', isDemo: true }, demoPlanTemplates());
  },

  async renamePlan(id: string, name: string): Promise<void> {
    await planRepository.update(id, { name: name.trim() || 'Mi plan', updatedAt: nowIso() });
  },

  async updatePlan(id: string, changes: Partial<Pick<TrainingPlan, 'name' | 'splitType'>>): Promise<void> {
    await planRepository.update(id, { ...changes, updatedAt: nowIso() });
  },

  async activatePlan(id: string): Promise<void> {
    await db.transaction('rw', db.plans, async () => {
      for (const p of await planRepository.list()) await planRepository.update(p.id, { isActive: p.id === id });
    });
    await scheduleService.resyncFromToday();
  },

  /** Convierte el plan de ejemplo en un plan propio (con consentimiento explícito del usuario). */
  async adoptDemoPlan(id: string): Promise<void> {
    await db.transaction('rw', PLAN_TABLES, async () => {
      await planRepository.update(id, { isDemo: false, origin: 'manual', name: 'Mi plan', updatedAt: nowIso() });
      await db.scheduledSessions.where('planId').equals(id).modify({ isDemo: false });
    });
  },

  /**
   * Elimina un plan y sus plantillas. Las sesiones futuras planificadas generadas por él desaparecen;
   * el historial (sesiones pasadas, completadas o con estado) se conserva.
   */
  async deletePlan(id: string): Promise<void> {
    await db.transaction('rw', PLAN_TABLES, async () => {
      await planRepository.deleteTemplatesOfPlan(id);
      await planRepository.delete(id);
    });
    await scheduleService.resyncFromToday();
  },

  async addTemplate(planId: string, weekday: Weekday, draft: SessionDraft): Promise<SessionTemplate> {
    const now = nowIso();
    const existing = (await planRepository.listTemplates(planId)).filter((t) => t.weekday === weekday);
    const tpl: SessionTemplate = { ...draft, id: createId(), planId, weekday, order: existing.length, createdAt: now, updatedAt: now };
    await planRepository.putTemplate(tpl);
    await scheduleService.resyncFromToday();
    return tpl;
  },

  async updateTemplate(id: string, draft: SessionDraft, weekday?: Weekday): Promise<void> {
    const tpl = await planRepository.getTemplate(id);
    if (!tpl) throw new Error('La sesión del plan no existe');
    await planRepository.putTemplate({ ...tpl, ...draft, weekday: weekday ?? tpl.weekday, updatedAt: nowIso() });
    await scheduleService.resyncFromToday();
  },

  async moveTemplate(id: string, weekday: Weekday): Promise<void> {
    const tpl = await planRepository.getTemplate(id);
    if (!tpl) throw new Error('La sesión del plan no existe');
    await planRepository.putTemplate({ ...tpl, weekday, updatedAt: nowIso() });
    await scheduleService.resyncFromToday();
  },

  async duplicateTemplate(id: string, weekday: Weekday): Promise<SessionTemplate> {
    const tpl = await planRepository.getTemplate(id);
    if (!tpl) throw new Error('La sesión del plan no existe');
    const { name, kind, groups, customActivity, exercises, estimatedMin, notes } = tpl;
    return planService.addTemplate(tpl.planId, weekday, {
      name,
      kind,
      groups: [...groups],
      customActivity,
      exercises: exercises.map((e) => ({ ...e, key: createId() })),
      estimatedMin,
      notes,
    });
  },

  async deleteTemplate(id: string): Promise<void> {
    await planRepository.deleteTemplate(id);
    await scheduleService.resyncFromToday();
  },
};
