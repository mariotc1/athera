import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { capitalize, formatDateKey, formatDuration, formatVolume } from '@/lib/format';
import type { WorkoutSummary } from '@/services/historyService';
import { Badge } from '@/ui';

export function WorkoutCard({ summary, unit }: { summary: WorkoutSummary; unit: WeightUnit }) {
  const { workout, totals, groups, partial } = summary;
  const stats = [
    workout.durationSec ? formatDuration(workout.durationSec) : null,
    totals.workingSets ? `${totals.workingSets} series` : null,
    totals.volumeKg ? formatVolume(totals.volumeKg, unit) : null,
    totals.cardioDistanceKm ? `${totals.cardioDistanceKm} km` : null,
  ].filter(Boolean);
  return (
    <Link to={`/historial/${workout.id}`} className="flex items-center gap-3 rounded-[20px] border border-border bg-surface/70 p-3.5 active:bg-surface-2">
      <div className="flex w-11 shrink-0 flex-col items-center rounded-xl bg-surface-2 py-1.5">
        <span className="text-micro font-semibold text-text-3 uppercase">{formatDateKey(workout.date, 'MMM')}</span>
        <span className="tabular text-headline leading-tight font-bold text-text">{formatDateKey(workout.date, 'd')}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-semibold text-text">{workout.name}</p>
          {workout.status === 'abandoned' ? <Badge tone="danger">Abandonado</Badge> : partial ? <Badge tone="warning">Parcial</Badge> : null}
        </div>
        <p className="tabular truncate text-caption text-text-2">{stats.join(' · ') || capitalize(formatDateKey(workout.date))}</p>
        {groups.length ? <p className="truncate text-caption text-text-3">{groups.map((g) => t.groups[g]).join(' · ')}</p> : null}
      </div>
      <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
    </Link>
  );
}
