import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { achievementRepository, goalRepository, recordRepository } from '@/db/repositories';
import { evaluateFamilies, validUnlocked } from '@/domain/achievements';
import { weeklyStreak } from '@/domain/analytics';
import { localRuleCoach, type Insight } from '@/domain/coach';
import { todayKey, weekStartOf } from '@/domain/dates';
import { weeklyGoalProgress } from '@/domain/goals';
import { formatWeight } from '@/lib/format';
import { historyService } from '@/services/historyService';
import { useExerciseMap } from '@/features/library/hooks/useExercises';
import { usePreferences } from '@/features/profile/hooks/usePreferences';

/** Datos compartidos por coach, inicio y logros. */
export function useTrainingData() {
  return useLiveQuery(async () => {
    const [data, records, goals, unlocked] = await Promise.all([historyService.loadAll(), recordRepository.listAll(), goalRepository.listAll(), achievementRepository.listAll()]);
    return { ...data, records, goals, unlocked };
  }, []);
}

export function useCoachInsights(): Insight[] | undefined {
  const data = useTrainingData();
  const prefs = usePreferences();
  const exerciseMap = useExerciseMap();
  return useMemo(() => {
    if (!data || !prefs || !exerciseMap) return undefined;
    return localRuleCoach.analyze({
      today: todayKey(),
      now: new Date(),
      ...data,
      exerciseMap,
      effort: { rirThreshold: prefs.effectiveRirThreshold, countUnknown: prefs.countUnknownEffortAsEffective, secondaryWeight: prefs.secondaryMuscleWeight },
      recoveryMultiplier: prefs.recoveryMultiplier,
      weeklyTarget: prefs.weeklyActiveTarget,
      formatKg: (kg) => formatWeight(kg, prefs.weightUnit),
    });
  }, [data, prefs, exerciseMap]);
}

export function useStreak() {
  const data = useTrainingData();
  const prefs = usePreferences();
  return useMemo(() => {
    if (!data || !prefs) return undefined;
    return weeklyStreak(
      data.workouts.filter((w) => w.status === 'completed').map((w) => w.date),
      prefs.weeklyActiveTarget,
      todayKey(),
    );
  }, [data, prefs]);
}

export function useGoalProgress() {
  const data = useTrainingData();
  return useMemo(() => (data ? { goals: data.goals, progress: weeklyGoalProgress(data.goals, weekStartOf(todayKey()), data) } : undefined), [data]);
}

/** Estado de cada familia de medallas y las medallas ya ganadas (más recientes primero). */
export function useAchievements() {
  const data = useTrainingData();
  const prefs = usePreferences();
  return useMemo(() => {
    if (!data || !prefs) return undefined;
    const statuses = evaluateFamilies({ today: todayKey(), ...data, weeklyTarget: prefs.weeklyActiveTarget });
    return { statuses, unlocked: validUnlocked(data.unlocked) };
  }, [data, prefs]);
}
