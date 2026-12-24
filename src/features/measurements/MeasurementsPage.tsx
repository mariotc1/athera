import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDownRight, ArrowUpRight, Minus, Plus, Ruler, Trash2 } from 'lucide-react';
import { measurementRepository } from '@/db/repositories';
import { summarize, toneOf, type TrendTone } from '@/domain/bodyTrend';
import { todayKey } from '@/domain/dates';
import { kgToUnit } from '@/domain/units';
import type { BodyMeasurement, MeasurementKind, TrainingObjective } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { capitalize, formatDateKey, formatDecimal, formatRelativeDays } from '@/lib/format';
import { MEASUREMENT_LIMITS, measurementService } from '@/services/measurementService';
import { confirmAction } from '@/stores/uiStore';
import { Button, IconButton, PageHeader, PageSkeleton, Sheet } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { SingleLineChart } from '@/features/progress/components/Charts';
import { AddMeasurementSheet } from './AddMeasurementSheet';
import { AtlasVerdict } from './AtlasVerdict';
import { MiniSpark } from './MiniSpark';
import { useBodyAnalysis } from './hooks/useBodyAnalysis';

/** Medidas fijas, en el orden en que se enseñan. */
const KINDS: Exclude<MeasurementKind, 'custom'>[] = ['weight', 'body_fat', 'waist', 'chest', 'arm', 'thigh', 'hips'];
/** Nombres cortos para las casillas. */
const SHORT: Partial<Record<MeasurementKind, string>> = { weight: 'Peso', body_fat: 'Grasa' };

/** Qué se está mirando: una medida fija o una personalizada por su nombre. */
type Selection = { kind: MeasurementKind; label?: string };
const keyOf = (s: Selection) => (s.kind === 'custom' ? `custom:${s.label}` : s.kind);

const TONE_TEXT: Record<TrendTone, string> = { good: 'text-success', bad: 'text-warning', neutral: 'text-text-3' };
const TONE_PILL: Record<TrendTone, string> = { good: 'bg-success-soft text-success', bad: 'bg-warning-soft text-warning', neutral: 'bg-surface-2 text-text-2' };

function Delta({ value, suffix, className }: { value: number; suffix?: string; className?: string }) {
  const Arrow = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn('inline-flex items-center gap-0.5 tabular', className)}>
      <Arrow className="size-3" aria-hidden />
      {value > 0 ? '+' : ''}
      {formatDecimal(value)}
      {suffix ? ` ${suffix}` : ''}
    </span>
  );
}

/**
 * Tu cuerpo, en una pantalla: arriba Atlas cruza todas tus medidas con lo que entrenas y dice qué
 * va bien, qué no y qué hacer; debajo, tus medidas en casillas con su mini tendencia (al tocar
 * una, su evolución y registros en una hoja) y «Nueva medición» a mano del pulgar.
 * Registro manual: ATHÉRA no estima composición corporal más allá de lo que tú apuntas.
 */
export default function MeasurementsPage() {
  const all = useLiveQuery(() => measurementRepository.listAll(), []);
  const prefs = usePreferences();
  const [open, setOpen] = useState<Selection | null>(null);
  const [adding, setAdding] = useState(false);
  const analysis = useBodyAnalysis(all, prefs);

  const customLabels = useMemo(() => [...new Set((all ?? []).filter((m) => m.kind === 'custom').map((m) => m.customLabel ?? ''))].filter(Boolean), [all]);
  if (!all || !prefs) return <PageSkeleton />;

  const unit = prefs.weightUnit;
  const today = todayKey();
  const unitOf = (k: MeasurementKind) => (k === 'weight' ? unit : MEASUREMENT_LIMITS[k].unit);
  const show = (k: MeasurementKind, v: number) => (k === 'weight' ? kgToUnit(v, unit) : v);
  const seriesOf = (s: Selection) => all.filter((m) => m.kind === s.kind && (s.kind !== 'custom' || m.customLabel === s.label)).sort((a, b) => a.date.localeCompare(b.date));
  const nameOf = (s: Selection) => (s.kind === 'custom' ? (s.label ?? t.measurements.custom) : t.measurements[s.kind]);
  // Solo las medidas que has apuntado alguna vez: el resto se añade desde «Nueva medición».
  const tiles: Selection[] = [...KINDS.map((kind) => ({ kind })), ...customLabels.map((label) => ({ kind: 'custom' as const, label }))].filter((s) => seriesOf(s).length);
  const openSeries = open ? seriesOf(open) : [];

  return (
    <div>
      <PageHeader back title="Tu cuerpo" />
      <div className="space-y-3.5 px-4 pb-6 lg:max-w-2xl lg:px-0">
        {tiles.length ? (
          <>
            {analysis ? <AtlasVerdict analysis={analysis} /> : null}
            <section aria-label="Tus medidas" className={cn('grid gap-2', tiles.length >= 3 ? 'grid-cols-3' : 'grid-cols-2')}>
              {tiles.map((s) => {
                const series = seriesOf(s);
                const sum = summarize(series, prefs.objectives, today)!;
                return (
                  <button
                    key={keyOf(s)}
                    type="button"
                    aria-label={`${nameOf(s)}: ver evolución`}
                    onClick={() => setOpen(s)}
                    className="min-w-0 rounded-[16px] border border-border bg-surface/70 px-2.5 py-2 text-left transition-transform active:scale-[0.97]"
                  >
                    <span className="block truncate text-[0.625rem] font-semibold tracking-[0.06em] text-text-3 uppercase">{SHORT[s.kind] ?? nameOf(s)}</span>
                    <span className="mt-0.5 block truncate text-[1.125rem] leading-tight font-bold tracking-[-0.02em] text-text tabular">
                      {formatDecimal(show(s.kind, sum.latest.value))}
                      <span className="ml-0.5 text-[0.625rem] font-semibold text-text-3">{unitOf(s.kind)}</span>
                    </span>
                    <span className="mt-1 flex h-3.5 items-center justify-between gap-1">
                      {sum.sinceFirst === null ? <span className="text-[0.6875rem] text-text-3">Primera</span> : Math.abs(show(s.kind, sum.sinceFirst)) < 0.05 ? <span className="text-[0.6875rem] text-text-3">Igual</span> : <Delta value={show(s.kind, sum.sinceFirst)} className={cn('text-[0.6875rem] font-semibold', TONE_TEXT[sum.tone])} />}
                      <MiniSpark values={series.slice(-8).map((m) => m.value)} className="h-3.5 w-9 shrink-0" />
                    </span>
                  </button>
                );
              })}
            </section>
            <Button block size="lg" icon={<Plus className="size-5" />} onClick={() => setAdding(true)}>
              Nueva medición
            </Button>
          </>
        ) : (
          <section className="flex flex-col items-center rounded-[24px] border border-border bg-surface/70 px-6 py-10 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Ruler className="size-7" aria-hidden />
            </span>
            <h2 className="mt-4 text-title font-bold text-text">Tu primera medición</h2>
            <p className="mt-1.5 max-w-xs text-caption text-text-2">Peso, grasa, cintura, brazo, muslo… las que quieras, de una vez. Con dos o más, Atlas te dice cómo vas y qué ajustar.</p>
            <Button size="lg" className="mt-6" icon={<Plus className="size-5" />} onClick={() => setAdding(true)}>
              Medirme
            </Button>
          </section>
        )}
        <p className="px-1 text-micro text-text-3">Registro manual. La masa magra y la grasa se estiman con el % que apuntas; no son medidas clínicas.</p>
      </div>

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? nameOf(open) : ''}>
        {open && openSeries.length ? <Detail series={openSeries} unit={unitOf(open.kind)} show={(v) => show(open.kind, v)} objectives={prefs.objectives} /> : null}
      </Sheet>

      <AddMeasurementSheet open={adding} onClose={() => setAdding(false)} all={all} customLabels={customLabels} unit={unit} objectives={prefs.objectives} />
    </div>
  );
}

/** Una medida: su valor, el cambio, su evolución y todos sus registros. */
function Detail({ series, unit, show, objectives }: { series: BodyMeasurement[]; unit: string; show: (v: number) => number; objectives: TrainingObjective[] }) {
  const summary = summarize(series, objectives, todayKey())!;
  const recent = [...series].reverse();
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[2.5rem] leading-none font-bold tracking-[-0.04em] text-text tabular">
            {formatDecimal(show(summary.latest.value))}
            <span className="ml-1 text-body font-semibold text-text-3">{unit}</span>
          </p>
          <p className="mt-1.5 text-caption text-text-3">
            {capitalize(formatRelativeDays(summary.daysSinceLast))}
            {summary.sinceFirst !== null ? ` · desde el ${formatDateKey(summary.first.date, "d 'de' MMMM")}` : ''}
          </p>
        </div>
        {summary.sinceFirst !== null ? (
          <span className={cn('mb-6 shrink-0 rounded-full px-2.5 py-1 text-caption font-semibold', TONE_PILL[summary.tone])}>
            <Delta value={show(summary.sinceFirst)} suffix={unit} />
          </span>
        ) : null}
      </div>
      {series.length > 1 ? (
        <div className="-mx-1">
          <SingleLineChart
            ariaLabel="Evolución"
            height={150}
            data={series.map((m) => ({ date: m.date, value: Math.round(show(m.value) * 10) / 10 }))}
            xKey="date"
            dataKey="value"
            format={(v) => `${formatDecimal(v)} ${unit}`}
            xFormat={(d) => formatDateKey(d, 'd MMM')}
            labelFormat={(d) => formatDateKey(d, "d 'de' MMMM yyyy")}
          />
        </div>
      ) : null}
      <ul className="divide-y divide-border/70 overflow-hidden rounded-[20px] border border-border bg-surface/70" aria-label="Registros">
        {recent.map((m, i) => {
          const prev = recent[i + 1] ?? null;
          return (
            <li key={m.id} className="flex items-center gap-3 py-1.5 pr-2 pl-4">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-text tabular">
                  {formatDecimal(show(m.value))} <span className="text-caption font-medium text-text-3">{unit}</span>
                </span>
                <span className="block truncate text-micro text-text-3">
                  {formatDateKey(m.date, "d 'de' MMMM yyyy")}
                  {m.notes ? ` · ${m.notes}` : ''}
                </span>
              </span>
              {prev ? <Delta value={show(m.value) - show(prev.value)} className={cn('text-caption font-semibold', TONE_TEXT[toneOf(m.kind, m.value - prev.value, objectives)])} /> : <span className="text-micro text-text-3">Primera</span>}
              <IconButton
                label="Eliminar registro"
                size="sm"
                onClick={async () => {
                  if (await confirmAction({ title: '¿Eliminar este registro?', confirmLabel: 'Eliminar', destructive: true })) await measurementService.delete(m.id);
                }}
              >
                <Trash2 className="size-4 text-text-3" />
              </IconButton>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
