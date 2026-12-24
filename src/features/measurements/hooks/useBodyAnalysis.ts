import { useMemo } from 'react';
import { groupStats, inRange, muscleStats } from '@/domain/analytics';
import { bodyAnalysis, type BodyAnalysis, type StrengthTrend, type TrainingContext } from '@/domain/bodyAnalysis';
import { addDaysKey, daysBetween, todayKey } from '@/domain/dates';
import { kgToUnit } from '@/domain/units';
import type { BodyMeasurement, UserPreferences } from '@/domain/types';
import { formatDateKey, formatDecimal } from '@/lib/format';
import { useCoachInsights, useTrainingData } from '@/features/coach/hooks/useCoach';

/** Como mucho, las últimas 12 semanas de entrenos: lo que explica tus medidas recientes. */
const MAX_WEEKS = 12;

/**
 * El análisis de Atlas sobre tus medidas, cruzado con lo que has entrenado desde tu primera medida
 * (series por grupo) y con si tus marcas suben. El peso, en tu unidad.
 */
export function useBodyAnalysis(all: readonly BodyMeasurement[] | undefined, prefs: UserPreferences | undefined): BodyAnalysis | null | undefined {
  const data = useTrainingData();
  const insights = useCoachInsights();
  return useMemo(() => {
    if (!all || !prefs || !data) return undefined;
    const today = todayKey();
    const firstDate = all.reduce<string | null>((d, m) => (!d || m.date < d ? m.date : d), null);
    let training: TrainingContext | null = null;
    if (firstDate) {
      const from = daysBetween(firstDate, today) > MAX_WEEKS * 7 ? addDaysKey(today, -MAX_WEEKS * 7) : firstDate;
      const scoped = inRange(data, { from, to: today });
      if (scoped.workouts.length) {
        const effort = { rirThreshold: prefs.effectiveRirThreshold, countUnknown: prefs.countUnknownEffortAsEffective, secondaryWeight: prefs.secondaryMuscleWeight };
        const setsByGroup = Object.fromEntries(groupStats(muscleStats(scoped, effort)).map((g) => [g.group, g.workingSets]));
        const strength: StrengthTrend = insights?.some((i) => i.category === 'progression' && i.severity === 'positive') ? 'up' : insights?.some((i) => i.id.startsWith('stall-')) ? 'flat' : null;
        training = { setsByGroup, weeks: Math.max(1, daysBetween(from, today) / 7), strength };
      }
    }
    const unit = prefs.weightUnit;
    return bodyAnalysis(all, prefs.objectives, today, training, {
      weight: (kg) => `${formatDecimal(Math.round(kgToUnit(kg, unit) * 10) / 10)} ${unit}`,
      date: (d) => formatDateKey(d, "d 'de' MMMM"),
    });
  }, [all, prefs, data, insights]);
}
