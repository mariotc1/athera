import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Flame, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { percentChange, type DateRange, type Overview, type WeekBucket } from '@/domain/analytics';
import type { WeightUnit } from '@/domain/types';
import { cn } from '@/lib/cn';
import { formatDateKey, formatDurationShort, formatInt, formatVolume } from '@/lib/format';
import { SingleBarChart } from './Charts';

type MetricKey = 'volumeKg' | 'sessions' | 'workingSets' | 'durationSec';

interface MetricDef {
  key: MetricKey;
  label: string;
  title: string;
  format: (v: number, unit: WeightUnit) => string;
}

const METRICS: MetricDef[] = [
  { key: 'volumeKg', label: 'Volumen', title: 'Volumen levantado', format: (v, unit) => formatVolume(v, unit) },
  { key: 'sessions', label: 'Sesiones', title: 'Sesiones completadas', format: (v) => formatInt(v) },
  { key: 'workingSets', label: 'Series', title: 'Series de trabajo', format: (v) => formatInt(v) },
  { key: 'durationSec', label: 'Tiempo', title: 'Tiempo entrenando', format: (v) => formatDurationShort(v) },
];

function Delta({ value, previous }: { value: number | null; previous: DateRange }) {
  if (value === null) return <p className="mt-2 text-caption text-text-3">Sin periodo anterior con el que comparar</p>;
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-caption">
      <span className={cn('inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-bold tabular', up ? 'bg-success-soft text-success' : 'bg-surface-2 text-text-2')}>
        <Icon className="size-3.5" aria-hidden />
        {up ? '+' : ''}
        {value} %
      </span>
      <span className="text-text-3">
        vs. {formatDateKey(previous.from, 'd MMM')} – {formatDateKey(previous.to, 'd MMM')}
      </span>
    </p>
  );
}

/**
 * Cabecera de progreso: una cifra protagonista, su variación frente al periodo anterior de igual
 * duración y su evolución semanal. Las cuatro medidas se eligen tocando su casilla, así cada dato
 * aparece una sola vez.
 */
export function ProgressHero({
  ov,
  prev,
  previous,
  weeks,
  unit,
  streak,
}: {
  ov: Overview;
  prev: Overview;
  previous: DateRange;
  weeks: WeekBucket[];
  unit: WeightUnit;
  streak: number;
}) {
  const [metric, setMetric] = useState<MetricKey>('volumeKg');
  const def = METRICS.find((m) => m.key === metric)!;
  const value = ov[metric];
  const weekLabel = (w: string) => formatDateKey(w, 'd MMM');

  return (
    <section aria-label="Resumen del periodo" className="space-y-4">
      <div>
        <p className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{def.title}</p>
        <p className="mt-1 text-[3rem] leading-none font-bold tracking-[-0.05em] text-text tabular">{value ? def.format(value, unit) : '—'}</p>
        <Delta value={percentChange(value, prev[metric])} previous={previous} />
      </div>

      <div className="rounded-[24px] border border-border bg-surface/70 p-2">
        <div role="tablist" aria-label="Medida" className="grid grid-cols-4 gap-1">
          {METRICS.map((m) => {
            const active = m.key === metric;
            return (
              <button
                key={m.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMetric(m.key)}
                className={cn('min-w-0 rounded-[18px] px-1 py-2.5 text-center transition-colors', active ? 'bg-surface-2 ring-1 ring-accent/40' : 'active:bg-surface-2')}
              >
                <span className={cn('block text-micro font-semibold tracking-[0.06em] uppercase', active ? 'text-accent' : 'text-text-3')}>{m.label}</span>
                <span className="mt-1 block truncate text-[1.0625rem] leading-none font-bold tracking-[-0.02em] text-text tabular">{ov[m.key] ? m.format(ov[m.key], unit) : '—'}</span>
              </button>
            );
          })}
        </div>
        {weeks.length > 1 ? (
          <div className="px-1 pt-4">
            <SingleBarChart
              ariaLabel={`${def.title} por semana`}
              data={weeks}
              xKey="weekStart"
              dataKey={metric}
              xFormat={weekLabel}
              labelFormat={(l) => `Semana del ${weekLabel(l)}`}
              format={(v) => def.format(v, unit)}
              height={160}
            />
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <Link to="/perfil/objetivos" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface/70 px-3 text-caption font-semibold text-text">
          <Flame className="size-4 text-warning" aria-hidden />
          Racha {streak} {streak === 1 ? 'semana' : 'semanas'}
        </Link>
        <Link to="/perfil/logros" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface/70 px-3 text-caption font-semibold text-text">
          <Trophy className="size-4 text-accent" aria-hidden />
          {ov.records} {ov.records === 1 ? 'récord' : 'récords'}
        </Link>
        {ov.consistency.total ? (
          <span className="inline-flex h-9 items-center rounded-full border border-border bg-surface/70 px-3 text-caption font-semibold text-text tabular">
            {ov.consistency.met}/{ov.consistency.total} semanas con objetivo
          </span>
        ) : null}
      </div>
    </section>
  );
}
