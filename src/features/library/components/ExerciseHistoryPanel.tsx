import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { describeSet } from '@/domain/workoutMetrics';
import { formatDateKey, formatWeight } from '@/lib/format';
import { workoutService } from '@/services/workoutService';
import { exerciseRepository } from '@/db/repositories';
import { Card } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';

/** Última actuación real del ejercicio y acceso a su progresión. */
export function ExerciseHistoryPanel({ exerciseId }: { exerciseId: string }) {
  const prev = useLiveQuery(() => workoutService.previousPerformance(exerciseId), [exerciseId]);
  const exercise = useLiveQuery(() => exerciseRepository.get(exerciseId), [exerciseId]);
  const prefs = usePreferences();
  if (!prev || !exercise) return null;
  const unit = prefs?.weightUnit ?? 'kg';
  const summary = prev.sets.length
    ? prev.sets.map((s) => describeSet(s, exercise, (kg) => formatWeight(kg, unit))).join(' · ')
    : prev.cardio?.durationSec
      ? `${Math.round(prev.cardio.durationSec / 60)} min${prev.cardio.distanceKm ? ` · ${prev.cardio.distanceKm} km` : ''}`
      : '—';
  return (
    <Link to={`/progreso/ejercicio/${exerciseId}`}>
      <Card className="flex items-center gap-3 p-4 active:bg-surface-2">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <TrendingUp className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-caption font-semibold text-text-2">Última vez · {formatDateKey(prev.date, "d 'de' MMMM")}</span>
          <span className="tabular block truncate font-semibold text-text">{summary}</span>
        </span>
        <ChevronRight className="size-4 text-text-3" aria-hidden />
      </Card>
    </Link>
  );
}
