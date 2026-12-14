import { useState } from 'react';
import { Info, Minus, Plus } from 'lucide-react';
import { HOW_TO_MEASURE, MEASURE_STEP, toneOf } from '@/domain/bodyTrend';
import { addDaysKey, todayKey } from '@/domain/dates';
import { kgToUnit, unitToKg } from '@/domain/units';
import type { BodyMeasurement, MeasurementKind, TrainingObjective, WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';
import { formatDateKey, formatDecimal } from '@/lib/format';
import { MEASUREMENT_LIMITS, measurementService } from '@/services/measurementService';
import { toast } from '@/stores/uiStore';
import { Button, Chip, Field, Sheet, TextInput } from '@/ui';

const KINDS: MeasurementKind[] = ['weight', 'body_fat', 'waist', 'chest', 'arm', 'thigh', 'hips', 'custom'];
type When = 'today' | 'yesterday' | 'other';

const TONE_TEXT = { good: 'text-success', bad: 'text-warning', neutral: 'text-text-2' } as const;

/**
 * Apuntar una medida: eliges cuál, el número grande parte de tu última medida (solo hay que
 * ajustarlo con − / + o escribirlo), ves al momento cuánto cambia, cuándo (hoy, ayer u otro día)
 * y cómo medirse bien para que se pueda comparar.
 */
export function AddMeasurementSheet({
  open,
  onClose,
  initial,
  all,
  customLabels,
  unit,
  objectives,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initial: { kind: MeasurementKind; label?: string };
  all: readonly BodyMeasurement[];
  customLabels: readonly string[];
  unit: WeightUnit;
  objectives: readonly TrainingObjective[];
  onSaved: (s: { kind: MeasurementKind; label?: string }) => void;
}) {
  const today = todayKey();
  const show = (k: MeasurementKind, v: number) => (k === 'weight' ? kgToUnit(v, unit) : v);
  const lastOf = (k: MeasurementKind, label?: string) =>
    all
      .filter((m) => m.kind === k && (k !== 'custom' || m.customLabel === label))
      .sort((a, b) => a.date.localeCompare(b.date))
      .at(-1) ?? null;
  const startValue = (k: MeasurementKind, label?: string) => {
    const last = lastOf(k, label);
    return last ? formatDecimal(Math.round(show(k, last.value) * 10) / 10) : '';
  };

  const [kind, setKind] = useState<MeasurementKind>(initial.kind);
  const [label, setLabel] = useState(initial.label ?? '');
  const [value, setValue] = useState(() => startValue(initial.kind, initial.label));
  const [when, setWhen] = useState<When>('today');
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Cada vez que se abre, empieza de cero con la medida que estabas mirando.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setKind(initial.kind);
      setLabel(initial.label ?? '');
      setValue(startValue(initial.kind, initial.label));
      setWhen('today');
      setDate(today);
      setNotes('');
      setErrors({});
    }
  }

  const u = kind === 'weight' ? unit : MEASUREMENT_LIMITS[kind].unit;
  const last = lastOf(kind, kind === 'custom' ? label.trim() : undefined);
  const num = Number(value.replace(',', '.'));
  const valid = value.trim() !== '' && Number.isFinite(num);
  const diff = valid && last ? num - show(kind, last.value) : null;
  const tone = toneOf(kind, diff === null ? null : kind === 'weight' ? unitToKg(diff, unit) : diff, objectives);
  const name = kind === 'custom' ? label.trim() || 'medida personalizada' : t.measurements[kind].toLowerCase();

  const pickKind = (k: MeasurementKind) => {
    setKind(k);
    setValue(startValue(k, k === 'custom' ? label.trim() : undefined));
    setErrors({});
  };
  const step = (d: number) => {
    const base = valid ? num : last ? show(kind, last.value) : 0;
    const next = Math.max(0, Math.round((base + d * MEASURE_STEP[kind]) * 10) / 10);
    haptic('light');
    setValue(formatDecimal(next));
  };
  const pickWhen = (w: When) => {
    setWhen(w);
    if (w === 'today') setDate(today);
    if (w === 'yesterday') setDate(addDaysKey(today, -1));
  };

  const save = async () => {
    const stored = kind === 'weight' ? unitToKg(num, unit) : num;
    const res = await measurementService.add({ date, kind, value: valid ? stored : NaN, customLabel: kind === 'custom' ? label : undefined, notes });
    if (!res.ok) return setErrors(res.errors);
    toast.success('Medida guardada');
    onSaved({ kind, label: kind === 'custom' ? label.trim() : undefined });
    onClose();
  };

  const roundBtn = 'flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-2 transition-transform active:scale-90 active:text-text';
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Apuntar medida"
      footer={
        <Button block size="lg" onClick={() => void save()}>
          Guardar
        </Button>
      }
    >
      <div className="space-y-5">
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Qué mides">
          {KINDS.map((k) => (
            <Chip key={k} selected={kind === k} onClick={() => pickKind(k)} className="shrink-0">
              {k === 'custom' ? 'Otra' : t.measurements[k]}
            </Chip>
          ))}
        </div>

        {kind === 'custom' ? (
          <Field label="Qué mides" htmlFor="m-label" error={errors.customLabel}>
            <TextInput
              id="m-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              onBlur={() => {
                if (!value) setValue(startValue('custom', label.trim()));
              }}
              placeholder="Ej. Gemelo, cuello"
              list="m-labels"
            />
            <datalist id="m-labels">
              {customLabels.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
          </Field>
        ) : null}

        <div className="rounded-[24px] border border-border bg-surface/70 px-3 py-4">
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={roundBtn} onClick={() => step(-1)} aria-label={`Restar ${formatDecimal(MEASURE_STEP[kind])}`}>
              <Minus className="size-5" strokeWidth={2.5} />
            </button>
            <label className="flex min-w-0 flex-1 items-baseline justify-center gap-1">
              <span className="sr-only">Valor ({u || 'unidad'})</span>
              <input
                id="m-value"
                inputMode="decimal"
                value={value}
                placeholder="0"
                onChange={(e) => setValue(e.target.value)}
                style={{ width: `${Math.max(2, value.length) + 0.5}ch` }}
                className="max-w-[6ch] min-w-0 bg-transparent text-center text-[3rem] leading-none font-bold tracking-[-0.04em] text-text tabular outline-none placeholder:text-text-3"
                aria-invalid={!!errors.value}
              />
              {u ? <span className="text-body font-semibold text-text-3">{u}</span> : null}
            </label>
            <button type="button" className={roundBtn} onClick={() => step(1)} aria-label={`Sumar ${formatDecimal(MEASURE_STEP[kind])}`}>
              <Plus className="size-5" strokeWidth={2.5} />
            </button>
          </div>
          <p className={cn('mt-2 text-center text-caption', errors.value ? 'text-danger' : TONE_TEXT[tone])}>
            {errors.value
              ? errors.value
              : last
                ? diff !== null && Math.abs(diff) >= 0.05
                  ? `${diff > 0 ? '+' : ''}${formatDecimal(diff)} ${u} respecto a la última (${formatDateKey(last.date, "d 'de' MMM")})`
                  : `Igual que la última (${formatDateKey(last.date, "d 'de' MMM")})`
                : `Tu primera medida de ${name}`}
          </p>
        </div>

        <div>
          <p className="mb-2 px-1 text-caption font-semibold text-text-2">Cuándo</p>
          <div className="flex gap-2">
            <Chip selected={when === 'today'} onClick={() => pickWhen('today')}>
              Hoy
            </Chip>
            <Chip selected={when === 'yesterday'} onClick={() => pickWhen('yesterday')}>
              Ayer
            </Chip>
            <Chip selected={when === 'other'} onClick={() => pickWhen('other')}>
              {when === 'other' && date !== today ? formatDateKey(date, "d 'de' MMM") : 'Otro día'}
            </Chip>
          </div>
          {when === 'other' ? (
            <Field label="Fecha" htmlFor="m-date" error={errors.date} className="mt-3">
              <TextInput id="m-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
          ) : null}
        </div>

        <div className="flex gap-2.5 rounded-[18px] bg-surface-2/70 p-3">
          <Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
          <p className="text-caption text-text-2">
            <span className="font-semibold text-text">Cómo medirte. </span>
            {HOW_TO_MEASURE[kind]}
          </p>
        </div>

        <Field label="Notas" htmlFor="m-notes">
          <TextInput id="m-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opcional: báscula del gimnasio, tras entrenar…" />
        </Field>
      </div>
    </Sheet>
  );
}
