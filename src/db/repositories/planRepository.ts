import { db } from '../database';
import type { SessionTemplate, TrainingPlan } from '@/domain/types';

export const planRepository = {
  async list(): Promise<TrainingPlan[]> {
    const rows = await db.plans.toArray();
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getActive(): Promise<TrainingPlan | undefined> {
    const plans = await db.plans.toArray();
    return plans.find((p) => p.isActive);
  },

  get(id: string): Promise<TrainingPlan | undefined> {
    return db.plans.get(id);
  },

  put(plan: TrainingPlan): Promise<string> {
    return db.plans.put(plan);
  },

  update(id: string, changes: Partial<TrainingPlan>): Promise<number> {
    return db.plans.update(id, changes);
  },

  delete(id: string): Promise<void> {
    return db.plans.delete(id);
  },

  async listTemplates(planId: string): Promise<SessionTemplate[]> {
    const rows = await db.sessionTemplates.where('planId').equals(planId).toArray();
    return rows.sort((a, b) => a.weekday - b.weekday || a.order - b.order);
  },

  getTemplate(id: string): Promise<SessionTemplate | undefined> {
    return db.sessionTemplates.get(id);
  },

  putTemplate(template: SessionTemplate): Promise<string> {
    return db.sessionTemplates.put(template);
  },

  bulkPutTemplates(templates: SessionTemplate[]): Promise<string> {
    return db.sessionTemplates.bulkPut(templates);
  },

  deleteTemplate(id: string): Promise<void> {
    return db.sessionTemplates.delete(id);
  },

  async deleteTemplatesOfPlan(planId: string): Promise<number> {
    return db.sessionTemplates.where('planId').equals(planId).delete();
  },
};
