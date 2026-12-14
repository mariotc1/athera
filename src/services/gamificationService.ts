import { achievementRepository, goalRepository, preferencesRepository, recordRepository } from '@/db/repositories';
import { evaluateFamilies, reachedMedals } from '@/domain/achievements';
import { weeklyStreak } from '@/domain/analytics';
import { MAX_CUSTOM_GOALS } from '@/domain/weekRings';
import { todayKey } from '@/domain/dates';
import type { GoalType, TrainingGroup, UnlockedAchievement, WeeklyGoal } from '@/domain/types';
import { createId, nowIso } from '@/lib/id';
import { historyService } from './historyService';

/** Medalla recién ganada: su id («constancy:gold») y la cifra que la desbloqueó. */
export interface NewMedal {
  id: string;
  evidence: string;
}

export const gamificationService = {
  /**
   * Evalúa las medallas con los datos reales y guarda las nuevas (cada nivel es una medalla).
   * Las ya ganadas nunca se retiran. Devuelve las nuevas, de menor a mayor nivel, para celebrarlas.
   */
  async evaluateAndPersist(): Promise<NewMedal[]> {
    const [data, records, goals, prefs, unlocked] = await Promise.all([
      historyService.loadAll(),
      recordRepository.listAll(),
      goalRepository.listAll(),
      preferencesRepository.get(),
      achievementRepository.listAll(),
    ]);
    const have = new Set(unlocked.map((a) => a.id));
    const statuses = evaluateFamilies({ today: todayKey(), ...data, records, goals, weeklyTarget: prefs.weeklyActiveTarget });
    const fresh = reachedMedals(statuses).filter((m) => !have.has(m.id));
    const now = nowIso();
    await achievementRepository.bulkPut(fresh.map((m): UnlockedAchievement => ({ id: m.id, unlockedAt: now, evidence: m.evidence })));
    return fresh.map((m) => ({ id: m.id, evidence: m.evidence }));
  },

  /** Semanas seguidas cumpliendo tu objetivo de días, ahora mismo (y ese objetivo). */
  async currentStreak(): Promise<{ weeks: number; target: number }> {
    const [data, prefs] = await Promise.all([historyService.loadAll(), preferencesRepository.get()]);
    const dates = data.workouts.filter((w) => w.status === 'completed').map((w) => w.date);
    return { weeks: weeklyStreak(dates, prefs.weeklyActiveTarget, todayKey()).current, target: prefs.weeklyActiveTarget };
  },

  async addGoal(type: GoalType, target: number, group?: TrainingGroup): Promise<WeeklyGoal> {
    if (!Number.isInteger(target) || target < 1 || target > 14) throw new Error('El objetivo debe estar entre 1 y 14');
    if (type === 'group_sessions' && !group) throw new Error('Elige un grupo muscular');
    const current = (await goalRepository.listAll()).filter((g) => g.active && g.type !== 'active_days');
    if (type !== 'active_days' && current.length >= MAX_CUSTOM_GOALS) throw new Error(`Como mucho ${MAX_CUSTOM_GOALS} objetivos: quita uno para añadir otro`);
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
