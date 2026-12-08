import { ArrowDownRight, ArrowUpRight, Flame, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DateRange, Overview } from '@/domain/analytics';
import type { WeightUnit } from '@/domain/types';
import { cn } from '@/lib/cn';
import { formatDateKey, formatDurationShort, formatInt, formatVolume } from '@/lib/format';

function Delta({ value, previous }: { value: number | null; previous: DateRange }) {
  if (value === null) return null;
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
 * Cabecera de progreso: el volumen del periodo como cifra principal y su variación frente
 * al periodo anterior de igual duración; debajo, las cifras de apoyo en una sola fila.
 */
export function ProgressHero({
  ov,
  volumeDelta,
  previous,
  unit,
  streak,
}: {
  ov: Overview;
  volumeDelta: number | null;
  previous: DateRange;
  unit: WeightUnit;
  streak: number;
}) {
  return (
    <section aria-label="Resumen del periodo">
      <p className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Volumen levantado</p>
      <p className="mt-1 text-[3rem] leading-none font-bold tracking-[-0.05em] text-text tabular">{ov.volumeKg ? formatVolume(ov.volumeKg, unit) : '—'}</p>
      <Delta value={volumeDelta} previous={previous} />

      <dl className="mt-6 grid grid-cols-3 divide-x divide-border rounded-[24px] border border-border bg-surface/70 py-4">
        {[
          { label: 'Sesiones', value: formatInt(ov.sessions), hint: `${ov.activeDays} ${ov.activeDays === 1 ? 'día' : 'días'}` },
          { label: 'Series', value: formatInt(ov.workingSets), hint: 'de trabajo' },
          { label: 'Tiempo', value: ov.durationSec ? formatDurationShort(ov.durationSec) : '—', hint: 'entrenando' },
        ].map((m) => (
          <div key={m.label} className="px-3 text-center">
            <dt className="text-micro font-semibold tracking-[0.1em] text-text-3 uppercase">{m.label}</dt>
            <dd className="mt-1 text-[1.375rem] leading-none font-bold tracking-[-0.03em] text-text tabular">{m.value}</dd>
            <dd className="mt-1 text-micro text-text-3">{m.hint}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 flex flex-wrap gap-2">
        <Link to="/perfil/logros" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface/70 px-3 text-caption font-semibold text-text">
          <Flame className="size-4 text-warning" aria-hidden />
          Racha {streak} {streak === 1 ? 'semana' : 'semanas'}
        </Link>
        <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface/70 px-3 text-caption font-semibold text-text">
          <Trophy className="size-4 text-accent" aria-hidden />
          {ov.records} {ov.records === 1 ? 'récord' : 'récords'}
        </span>
        {ov.consistency.total ? (
          <span className="inline-flex h-9 items-center rounded-full border border-border bg-surface/70 px-3 text-caption font-semibold text-text tabular">
            {ov.consistency.met}/{ov.consistency.total} semanas con objetivo
          </span>
        ) : null}
      </div>
    </section>
  );
}
