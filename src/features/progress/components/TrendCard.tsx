import { useState } from 'react';
import type { WeekBucket } from '@/domain/analytics';
import type { WeightUnit } from '@/domain/types';
import { formatDateKey, formatInt, formatVolume } from '@/lib/format';
import { Segmented } from '@/ui';
import { SingleBarChart } from './Charts';

type TrendKey = 'volumeKg' | 'sessions' | 'workingSets';

const OPTIONS = [
  { value: 'volumeKg', label: 'Volumen' },
  { value: 'sessions', label: 'Sesiones' },
  { value: 'workingSets', label: 'Series' },
] as const;

const SUBTITLE: Record<TrendKey, string> = {
  volumeKg: 'Peso × repeticiones en series de trabajo, por semana.',
  sessions: 'Entrenos completados por semana.',
  workingSets: 'Series de trabajo por semana (sin calentamientos).',
};

/** Evolución semanal con una sola medida visible cada vez: un eje, una lectura. */
export function TrendCard({ weeks, unit }: { weeks: WeekBucket[]; unit: WeightUnit }) {
  const [metric, setMetric] = useState<TrendKey>('volumeKg');
  const weekLabel = (w: string) => formatDateKey(w, 'd MMM');
  const format = metric === 'volumeKg' ? (v: number) => formatVolume(v, unit) : (v: number) => formatInt(v);
  const label = OPTIONS.find((o) => o.value === metric)!.label;
  return (
    <section aria-label="Evolución semanal" className="rounded-[24px] border border-border bg-surface/70 p-4">
      <Segmented options={OPTIONS} value={metric} onChange={setMetric} size="sm" ariaLabel="Medida de la gráfica" />
      <p className="mt-3 px-1 text-caption text-text-3">{SUBTITLE[metric]}</p>
      <div className="mt-2">
        <SingleBarChart
          ariaLabel={`${label} por semana`}
          data={weeks}
          xKey="weekStart"
          dataKey={metric}
          xFormat={weekLabel}
          labelFormat={(l) => `Semana del ${weekLabel(l)}`}
          format={format}
        />
      </div>
    </section>
  );
}
