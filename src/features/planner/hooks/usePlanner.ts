import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { planRepository, scheduleRepository, workoutRepository } from '@/db/repositories';
import { addDaysKey, todayKey } from '@/domain/dates';
import { analyzeWeek, type SchedulingContext } from '@/domain/scheduling';
import type { DateKey, ScheduledSession, SessionTemplate, TrainingPlan, Workout } from '@/domain/types';
import { scheduleService } from '@/services/scheduleService';
import { useExerciseMap } from '@/features/library/hooks/useExercises';
import { usePreferences } from '@/features/profile/hooks/usePreferences';

export function useActivePlan(): { plan: TrainingPlan | null; templates: SessionTemplate[] } | undefined {
  return useLiveQuery(async () => {
    const plan = (await planRepository.getActive()) ?? null;
    const templates = plan ? await planRepository.listTemplates(plan.id) : [];
    return { plan, templates };
  }, []);
}

export function usePlans(): TrainingPlan[] | undefined {
  return useLiveQuery(() => planRepository.list(), []);
}

export function useTemplate(id: string | null | undefined): SessionTemplate | null | undefined {
  return useLiveQuery(async () => (id ? ((await planRepository.getTemplate(id)) ?? null) : null), [id]);
}

/** Entrenos completados de la semana que no salen de una sesión planificada (libres o registrados a posteriori). */
export function useWeekFreeWorkouts(weekStart: DateKey): Workout[] | undefined {
  return useLiveQuery(
    async () => (await workoutRepository.listByRange(weekStart, addDaysKey(weekStart, 6))).filter((w) => w.status === 'completed' && !w.scheduledSessionId),
    [weekStart],
  );
}

/** Sesiones de la semana; garantiza antes que esté materializada desde el plan activo. */
export function useWeekSessions(weekStart: DateKey): ScheduledSession[] | undefined {
  const [ready, setReady] = useState<DateKey | null>(null);
  useEffect(() => {
    let cancelled = false;
    scheduleService
      .ensureWeek(weekStart)
      .catch((e: unknown) => console.error('[ATHÉRA] No se pudo preparar la semana', e))
      .finally(() => !cancelled && setReady(weekStart));
    return () => {
      cancelled = true;
    };
  }, [weekStart]);
  const sessions = useLiveQuery(() => scheduleRepository.listByWeek(weekStart), [weekStart]);
  return ready === weekStart ? sessions : undefined;
}

export function useSessionsInRange(from: DateKey, to: DateKey): ScheduledSession[] | undefined {
  return useLiveQuery(() => scheduleRepository.listByRange(from, to), [from, to]);
}

export function useScheduledSession(id: string | undefined): ScheduledSession | null | undefined {
  return useLiveQuery(async () => (id ? ((await scheduleRepository.get(id)) ?? null) : null), [id]);
}

export function useSchedulingContext(): SchedulingContext | undefined {
  const exerciseMap = useExerciseMap();
  const prefs = usePreferences();
  return useMemo(
    () =>
      exerciseMap && prefs
        ? { exerciseMap, secondaryWeight: prefs.secondaryMuscleWeight, recoveryMultiplier: prefs.recoveryMultiplier, today: todayKey() }
        : undefined,
    [exerciseMap, prefs],
  );
}

export function useWeekAnalysis(weekStart: DateKey, sessions: ScheduledSession[] | undefined) {
  const ctx = useSchedulingContext();
  return useMemo(() => (ctx && sessions ? analyzeWeek(weekStart, sessions, ctx) : undefined), [ctx, sessions, weekStart]);
}
