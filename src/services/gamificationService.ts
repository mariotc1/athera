import { achievementRepository, goalRepository, preferencesRepository, recordRepository } from '@/db/repositories';
import { evaluateAchievements, type AchievementDef } from '@/domain/achievements';
import { todayKey } from '@/domain/dates';
import type { GoalType, TrainingGroup, UnlockedAchievement, WeeklyGoal } from '@/domain/types';
import { createId, nowIso } from '@/lib/id';
import { historyService } from './historyService';

export const gamificationService = {
  /**
   * Evalúa los logros con los datos reales y persiste los nuevos.
   * Los ya desbloqueados nunca se retiran: se ganaron con eventos reales.
   */
  async evaluateAndPersist(): Promise<AchievementDef[]> {
    const [data, records, goals, prefs, unlocked] = await Promise.all([
      historyService.loadAll(),
      recordRepository.listAll(),
      goalRepository.listAll(),
      preferencesRepository.get(),
      achievementRepository.listAll(),
    ]);
    const have = new Set(unlocked.map((a) => a.id));
    const results = evaluateAchievements({ today: todayKey(), ...data, records, goals, weeklyTarget: prefs.weeklyActiveTarget });
    const fresh = results.filter((r) => r.result.unlocked && !have.has(r.def.id));
    const now = nowIso();
    await achievementRepository.bulkPut(fresh.map((r): UnlockedAchievement => ({ id: r.def.id, unlockedAt: now, evidence: r.result.evidence })));
    return fresh.map((r) => r.def);
  },

  async addGoal(type: GoalType, target: number, group?: TrainingGroup): Promise<WeeklyGoal> {
    if (!Number.isInteger(target) || target < 1 || target > 14) throw new Error('El objetivo debe estar entre 1 y 14');
    if (type === 'group_sessions' && !group) throw new Error('Elige un grupo muscular');
    const goal: WeeklyGoal = { id: createId(), type, target, group: type === 'group_sessions' ? group : undefined, active: true, createdAt: nowIso() };
    await goalRepository.put(goal);
    return goal;
  },

  setGoalActive(id: string, active: boolean): Promise<number> {
    return goalRepository.update(id, { active });
  },

  updateGoalTarget(id: string, target: number): Promise<number> {
    return goalRepository.update(id, { target: Math.min(14, Math.max(1, Math.round(target))) });
  },

  deleteGoal(id: string): Promise<void> {
    return goalRepository.delete(id);
  },
};
