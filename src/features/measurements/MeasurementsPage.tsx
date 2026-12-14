import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDownRight, ArrowUpRight, Minus, Plus, Ruler, Trash2 } from 'lucide-react';
import { measurementRepository } from '@/db/repositories';
import { bodyInsight, summarize, toneOf, type TrendTone } from '@/domain/bodyTrend';
import { todayKey } from '@/domain/dates';
import { kgToUnit } from '@/domain/units';
import type { BodyMeasurement, MeasurementKind } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDateKey, formatDecimal, formatRelativeDays } from '@/lib/format';
import { MEASUREMENT_LIMITS, measurementService } from '@/services/measurementService';
import { confirmAction } from '@/stores/uiStore';
import { AtlasTip, Button, IconButton, PageHeader, PageSkeleton, SectionTitle } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { SingleLineChart } from '@/features/progress/components/Charts';
import { AddMeasurementSheet } from './AddMeasurementSheet';

/** Medidas fijas, en el orden en que se enseñan. */
const KINDS: Exclude<MeasurementKind, 'custom'>[] = ['weight', 'body_fat', 'waist', 'chest', 'arm', 'thigh', 'hips'];
/** Nombres cortos para las tarjetas de arriba. */
const SHORT: Partial<Record<MeasurementKind, string>> = { weight: 'Peso', body_fat: 'Grasa' };
/** Registros que se ven antes de «Ver todos». */
const RECENT = 5;

/** Qué se está mirando: una medida fija o una personalizada por su nombre. */
type Selection = { kind: MeasurementKind; label?: string };
const keyOf = (s: Selection) => (s.kind === 'custom' ? `custom:${s.label}` : s.kind);

const TONE_TEXT: Record<TrendTone, string> = { good: 'text-success', bad: 'text-warning', neutral: 'text-text-3' };
const TONE_PILL: Record<TrendTone, string> = { good: 'bg-success-soft text-success', bad: 'bg-warning-soft text-warning', neutral: 'bg-surface-2 text-text-2' };

function Delta({ value, suffix, className }: { value: number; suffix?: string; className?: string }) {
  const Arrow = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn('inline-flex items-center gap-0.5 tabular', className)}>
      <Arrow className="size-3.5" aria-hidden />
      {value > 0 ? '+' : ''}
      {formatDecimal(value)}
      {suffix ? ` ${suffix}` : ''}
    </span>
  );
}

/**
 * Tu cuerpo: arriba todas tus medidas de un vistazo, con su último valor y si van a favor de tu
 * objetivo (verde) o en contra (ámbar); al tocar una, su evolución, la lectura de Atlas y un único
 * botón para apuntar otra. Registro manual: ATHÉRA no estima composición corporal.
 */
export default function MeasurementsPage() {
  const all = useLiveQuery(() => measurementRepository.listAll(), []);
  const prefs = usePreferences();
  const [selected, setSelected] = useState<Selection | null>(null);
  const [adding, setAdding] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const customLabels = useMemo(() => [...new Set((all ?? []).filter((m) => m.kind === 'custom').map((m) => m.customLabel ?? ''))].filter(Boolean), [all]);
  if (!all || !prefs) return <PageSkeleton />;

  const unit = prefs.weightUnit;
  const today = todayKey();
  const unitOf = (k: MeasurementKind) => (k === 'weight' ? unit : MEASUREMENT_LIMITS[k].unit);
  const show = (k: MeasurementKind, v: number) => (k === 'weight' ? kgToUnit(v, unit) : v);
  const seriesOf = (s: Selection) => all.filter((m) => m.kind === s.kind && (s.kind !== 'custom' || m.customLabel === s.label)).sort((a, b) => a.date.localeCompare(b.date));
  const nameOf = (s: Selection) => (s.kind === 'custom' ? (s.label ?? t.measurements.custom) : t.measurements[s.kind]);

  const tiles: Selection[] = [...KINDS.map((kind) => ({ kind })), ...customLabels.map((label) => ({ kind: 'custom' as const, label }))];
  // Por defecto, la primera medida con datos (o el peso).
  const current = selected ?? tiles.find((s) => seriesOf(s).length) ?? { kind: 'weight' };
  const series = seriesOf(current);
  const summary = summarize(series, prefs.objectives, today);
  const u = unitOf(current.kind);
  const name = nameOf(current);
  const insight = bodyInsight(series, prefs.objectives, today, name, (v) => `${formatDecimal(show(current.kind, v))} ${u}`.trim());
  const recent = [...series].reverse();

  return (
    <div>
      <PageHeader back title="Tu cuerpo" />
      <div className="space-y-5 pb-6 lg:max-w-2xl">
        <section aria-label="Tus medidas" className="scrollbar-none flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 lg:px-0">
          {tiles.map((s) => {
            const sum = summarize(seriesOf(s), prefs.objectives, today);
            const on = keyOf(s) === keyOf(current);
            return (
              <button
                key={keyOf(s)}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setSelected(s);
                  setShowAll(false);
                }}
                className={cn('w-[7.25rem] shrink-0 snap-start rounded-[20px] border p-3 text-left transition-colors active:scale-[0.98]', on ? 'border-accent bg-accent-soft' : 'border-border bg-surface/70')}
              >
                <span className="block truncate text-micro font-semibold tracking-[0.08em] text-text-3 uppercase">{SHORT[s.kind] ?? nameOf(s)}</span>
                {sum ? (
                  <>
                    <span className="mt-1.5 block text-[1.25rem] leading-none font-bold tracking-[-0.03em] text-text tabular">
                      {formatDecimal(show(s.kind, sum.latest.value))}
                      <span className="ml-0.5 text-caption font-semibold text-text-3">{unitOf(s.kind)}</span>
                    </span>
                    {sum.sinceFirst !== null ? (
                      <Delta value={show(s.kind, sum.sinceFirst)} className={cn('mt-1.5 text-micro font-semibold', TONE_TEXT[sum.tone])} />
                    ) : (
                      <span className="mt-1.5 block text-micro text-text-3">Primera</span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="mt-1.5 block text-[1.25rem] leading-none font-bold text-text-3">—</span>
                    <span className="mt-1.5 block text-micro text-text-3">Sin medir</span>
                  </>
                )}
              </button>
            );
          })}
        </section>

        <div className="space-y-5 px-4 lg:px-0">
          <section aria-label={name} className="rounded-[24px] border border-border bg-surface/70 p-4">
            {summary ? (
              <>
                <p className="text-micro font-semibold tracking-[0.12em] text-text-3 uppercase">{name}</p>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <p className="text-[2.75rem] leading-none font-bold tracking-[-0.04em] text-text tabular">
                    {formatDecimal(show(current.kind, summary.latest.value))}
                    <span className="ml-1 text-body font-semibold text-text-3">{u}</span>
                  </p>
                  {summary.sinceFirst !== null ? (
                    <span className={cn('mb-1 rounded-full px-2.5 py-1 text-caption font-semibold', TONE_PILL[summary.tone])}>
                      <Delta value={show(current.kind, summary.sinceFirst)} suffix={u} />
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 text-caption text-text-2 first-letter:uppercase">
                  {formatRelativeDays(summary.daysSinceLast)} · {formatDateKey(summary.latest.date, "d 'de' MMMM")}
                  {summary.sinceFirst !== null ? ` · desde el ${formatDateKey(summary.first.date, "d 'de' MMMM")}` : ''}
                </p>
                {series.length > 1 ? (
                  <div className="-mx-1 mt-4">
                    <SingleLineChart
                      ariaLabel={`Evolución de ${name}`}
                      height={170}
                      data={series.map((m) => ({ date: m.date, value: Math.round(show(current.kind, m.value) * 10) / 10 }))}
                      xKey="date"
                      dataKey="value"
                      format={(v) => `${formatDecimal(v)} ${u}`}
                      xFormat={(d) => formatDateKey(d, 'd MMM')}
                      labelFormat={(d) => formatDateKey(d, "d 'de' MMMM yyyy")}
                    />
                  </div>
                ) : null}
              </>
            ) : (
              <div className="flex flex-col items-center py-4 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                  <Ruler className="size-6" aria-hidden />
                </span>
                <p className="mt-3 font-semibold text-text">Aún no has medido {name.toLowerCase()}</p>
                <p className="mt-1 max-w-xs text-caption text-text-2">Apunta la primera y aquí verás cómo cambia con el tiempo.</p>
              </div>
            )}
            <Button block size="lg" className="mt-4" icon={<Plus className="size-4" />} onClick={() => setAdding(true)}>
              Apuntar {name.toLowerCase()}
            </Button>
          </section>

          {insight ? <AtlasTip mood={insight.tone === 'good' ? 'cheer' : insight.tone === 'bad' ? 'thinking' : 'happy'}>{insight.text}</AtlasTip> : null}

          {recent.length ? (
            <section>
              <SectionTitle>Registros</SectionTitle>
              <div className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-surface/70">
                {(showAll ? recent : recent.slice(0, RECENT)).map((m, i) => (
                  <RecordRow key={m.id} m={m} prev={recent[i + 1] ?? null} unit={unitOf(m.kind)} show={(v) => show(m.kind, v)} tone={toneOf(m.kind, recent[i + 1] ? m.value - recent[i + 1]!.value : null, prefs.objectives)} />
                ))}
              </div>
              {recent.length > RECENT ? (
                <button type="button" className="mt-2 flex min-h-10 w-full items-center justify-center text-caption font-semibold text-accent" onClick={() => setShowAll(!showAll)}>
                  {showAll ? 'Ver menos' : `Ver los ${recent.length} registros`}
                </button>
              ) : null}
            </section>
          ) : null}

          <p className="px-1 text-caption text-text-3">
            Registro manual: ATHÉRA no estima composición corporal.
            {current.kind === 'body_fat' ? ' El porcentaje de grasa depende del método; no es una medida clínica.' : ''}
          </p>
        </div>
      </div>

      <AddMeasurementSheet
        open={adding}
        onClose={() => setAdding(false)}
        initial={current}
        all={all}
        customLabels={customLabels}
        unit={unit}
        objectives={prefs.objectives}
        onSaved={(s) => {
          setSelected(s);
          setShowAll(false);
        }}
      />
    </div>
  );
}

function RecordRow({ m, prev, unit, show, tone }: { m: BodyMeasurement; prev: BodyMeasurement | null; unit: string; show: (v: number) => number; tone: TrendTone }) {
  return (
    <div className="flex items-center gap-3 py-2 pr-2 pl-4">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-text tabular">
          {formatDecimal(show(m.value))} <span className="text-caption font-medium text-text-3">{unit}</span>
        </span>
        <span className="block truncate text-micro text-text-3">
          {formatDateKey(m.date, "d 'de' MMMM yyyy")}
          {m.notes ? ` · ${m.notes}` : ''}
        </span>
      </span>
      {prev ? <Delta value={show(m.value) - show(prev.value)} className={cn('text-caption font-semibold', TONE_TEXT[tone])} /> : <span className="text-micro text-text-3">Primera</span>}
      <IconButton
        label="Eliminar registro"
        size="sm"
        onClick={async () => {
          if (await confirmAction({ title: '¿Eliminar este registro?', confirmLabel: 'Eliminar', destructive: true })) await measurementService.delete(m.id);
        }}
      >
        <Trash2 className="size-4 text-text-3" />
      </IconButton>
    </div>
  );
}
