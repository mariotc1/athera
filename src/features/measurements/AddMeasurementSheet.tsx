import { useState } from 'react';
import { Plus } from 'lucide-react';
import { HOW_TO_MEASURE, toneOf } from '@/domain/bodyTrend';
import { addDaysKey, todayKey } from '@/domain/dates';
import { kgToUnit, unitToKg } from '@/domain/units';
import type { BodyMeasurement, MeasurementKind, TrainingObjective, WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDateKey, formatDecimal } from '@/lib/format';
import { MEASUREMENT_LIMITS, measurementService } from '@/services/measurementService';
import { toast } from '@/stores/uiStore';
import { Button, Chip, Sheet, TextInput } from '@/ui';

const KINDS: Exclude<MeasurementKind, 'custom'>[] = ['weight', 'body_fat', 'waist', 'chest', 'arm', 'thigh', 'hips'];
type When = 'today' | 'yesterday' | 'other';
/** Una fila: medida fija o personalizada (por su nombre). */
type Row = { kind: MeasurementKind; label?: string };
const keyOf = (r: Row) => (r.kind === 'custom' ? `custom:${r.label ?? ''}` : r.kind);

const TONE_TEXT = { good: 'text-success', bad: 'text-warning', neutral: 'text-text-2' } as const;

/**
 * Nueva medición: todas tus medidas en filas, con la última en gris como referencia. Rellenas
 * solo lo que hayas medido (peso y cintura, por ejemplo) y se guarda todo de una vez, en el día
 * elegido. Debajo, cómo medir la que estás escribiendo; en cada fila, cuánto ha cambiado.
 */
export function AddMeasurementSheet({
  open,
  onClose,
  all,
  customLabels,
  unit,
  objectives,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  all: readonly BodyMeasurement[];
  customLabels: readonly string[];
  unit: WeightUnit;
  objectives: readonly TrainingObjective[];
  /** La medida que conviene enseñar después (la primera guardada). */
  onSaved?: (r: Row) => void;
}) {
  const today = todayKey();
  const [values, setValues] = useState<Record<string, string>>({});
  const [when, setWhen] = useState<When>('today');
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState<string | null>(null);
  const [extra, setExtra] = useState<{ label: string; value: string } | null>(null);
  const [focused, setFocused] = useState<MeasurementKind | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Cada vez que se abre, empieza de cero.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setValues({});
      setWhen('today');
      setDate(today);
      setNotes(null);
      setExtra(null);
      setErrors({});
    }
  }

  const rows: Row[] = [...KINDS.map((kind) => ({ kind })), ...customLabels.map((label) => ({ kind: 'custom' as const, label }))];
  const show = (k: MeasurementKind, v: number) => (k === 'weight' ? kgToUnit(v, unit) : v);
  const unitOf = (k: MeasurementKind) => (k === 'weight' ? unit : MEASUREMENT_LIMITS[k].unit);
  const lastOf = (r: Row) =>
    all
      .filter((m) => m.kind === r.kind && (r.kind !== 'custom' || m.customLabel === r.label) && m.date <= date)
      .sort((a, b) => a.date.localeCompare(b.date))
      .at(-1) ?? null;
  const parse = (s: string | undefined) => (s && s.trim() ? Number(s.replace(',', '.')) : null);

  const entries = [
    ...rows.flatMap((r) => {
      const v = parse(values[keyOf(r)]);
      return v === null ? [] : [{ row: r, value: v }];
    }),
    ...(extra && extra.label.trim() && parse(extra.value) !== null ? [{ row: { kind: 'custom' as const, label: extra.label.trim() }, value: parse(extra.value)! }] : []),
  ];

  const pickWhen = (w: When) => {
    setWhen(w);
    if (w === 'today') setDate(today);
    if (w === 'yesterday') setDate(addDaysKey(today, -1));
  };

  const save = async () => {
    const res = await measurementService.addMany(
      date,
      entries.map((e) => ({ kind: e.row.kind, value: e.row.kind === 'weight' ? unitToKg(e.value, unit) : e.value, customLabel: e.row.label })),
      notes ?? undefined,
    );
    if (!res.ok) return setErrors(res.errors);
    toast.success(entries.length === 1 ? 'Medida guardada' : `${entries.length} medidas guardadas`);
    onSaved?.(entries[0]!.row);
    onClose();
  };

  const field = 'h-11 w-[5.5rem] rounded-[13px] border border-border bg-surface-2/60 px-3 text-right text-[1.125rem] font-bold text-text tabular placeholder:font-semibold placeholder:text-text-3/70 focus:border-accent focus:outline-none';

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Nueva medición"
      footer={
        <Button block size="lg" disabled={!entries.length} onClick={() => void save()}>
          {entries.length > 1 ? `Guardar ${entries.length} medidas` : 'Guardar'}
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Cuándo">
          <Chip selected={when === 'today'} onClick={() => pickWhen('today')}>
            Hoy
          </Chip>
          <Chip selected={when === 'yesterday'} onClick={() => pickWhen('yesterday')}>
            Ayer
          </Chip>
          {when === 'other' ? (
            <TextInput aria-label="Fecha" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value || today)} className="h-10 w-auto rounded-full px-3.5 text-caption font-semibold" />
          ) : (
            <Chip onClick={() => pickWhen('other')}>Otro día</Chip>
          )}
        </div>

        <ul className="divide-y divide-border/70 overflow-hidden rounded-[22px] border border-border bg-surface/70" aria-label="Medidas">
          {rows.map((r) => {
            const key = keyOf(r);
            const last = lastOf(r);
            const u = unitOf(r.kind);
            const name = r.kind === 'custom' ? r.label! : t.measurements[r.kind];
            const typed = parse(values[key]);
            const diff = typed !== null && last && Number.isFinite(typed) ? typed - show(r.kind, last.value) : null;
            const tone = toneOf(r.kind, diff === null ? null : r.kind === 'weight' ? unitToKg(diff, unit) : diff, objectives);
            // Una sola línea fija bajo el nombre: la fila nunca cambia de alto mientras escribes.
            const sub = errors[key]
              ? { text: errors[key], cls: 'text-danger' }
              : diff !== null
                ? { text: Math.abs(diff) < 0.05 ? 'Igual que la última' : `${diff > 0 ? '+' : ''}${formatDecimal(diff)} ${u} desde el ${formatDateKey(last!.date, "d 'de' MMM")}`, cls: TONE_TEXT[tone] }
                : last
                  ? { text: `Última: ${formatDateKey(last.date, "d 'de' MMM")}`, cls: 'text-text-3' }
                  : { text: 'Sin medir', cls: 'text-text-3' };
            const id = `m-${key}`;
            return (
              <li key={key} className="flex h-[3.75rem] items-center gap-3 pr-2 pl-4">
                <label htmlFor={id} className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-text">{name}</span>
                  <span className={cn('block truncate text-micro', sub.cls)}>{sub.text}</span>
                </label>
                <input
                  id={id}
                  type="text"
                  inputMode="decimal"
                  enterKeyHint="next"
                  autoComplete="off"
                  aria-label={`${name}${u ? ` (${u})` : ''}`}
                  value={values[key] ?? ''}
                  placeholder={last ? formatDecimal(Math.round(show(r.kind, last.value) * 10) / 10) : '—'}
                  onFocus={() => setFocused(r.kind)}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setValues((v) => ({ ...v, [key]: raw }));
                    if (errors[key])
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next[key];
                        return next;
                      });
                  }}
                  className={cn(field, errors[key] && 'border-danger')}
                />
                <span className="w-6 text-caption font-semibold text-text-3">{u}</span>
              </li>
            );
          })}
          {extra ? (
            <li className="flex items-center gap-3 py-2 pr-2 pl-4">
              <span className="min-w-0 flex-1">
                <input
                  aria-label="Qué mides"
                  value={extra.label}
                  autoFocus
                  placeholder="Qué mides (gemelo…)"
                  onFocus={() => setFocused('custom')}
                  onChange={(e) => setExtra({ ...extra, label: e.target.value })}
                  className="w-full bg-transparent font-semibold text-text placeholder:font-medium placeholder:text-text-3 focus:outline-none"
                />
                {errors[`custom:${extra.label.trim()}`] ? <span className="block text-micro text-danger">{errors[`custom:${extra.label.trim()}`]}</span> : null}
              </span>
              <input type="text" inputMode="decimal" autoComplete="off" aria-label="Valor" onFocus={() => setFocused('custom')} value={extra.value} placeholder="—" onChange={(e) => setExtra({ ...extra, value: e.target.value })} className={field} />
              <span className="w-6" />
            </li>
          ) : (
            <li>
              <button type="button" onClick={() => setExtra({ label: '', value: '' })} className="flex min-h-12 w-full items-center gap-2 px-4 text-caption font-semibold text-accent active:bg-surface-2">
                <Plus className="size-4" aria-hidden />
                Otra medida
              </button>
            </li>
          )}
        </ul>

        {/* Cómo medir la medida que estás escribiendo, siempre en el mismo hueco (sin saltos). */}
        <p className="min-h-[2.5rem] px-1 text-caption leading-snug text-text-2">
          <span className="font-semibold text-text">{focused ? `Cómo medir ${focused === 'custom' ? 'esta medida' : t.measurements[focused].toLowerCase()}: ` : 'Rellena solo lo que hayas medido. '}</span>
          {focused ? HOW_TO_MEASURE[focused] : 'Lo vacío no se guarda; en gris tienes tu última medida.'}
        </p>

        {notes === null ? (
          <button type="button" onClick={() => setNotes('')} className="px-1 text-caption font-semibold text-text-2 active:text-text">
            + Añadir una nota
          </button>
        ) : (
          <TextInput aria-label="Nota" value={notes} autoFocus onChange={(e) => setNotes(e.target.value)} placeholder="Báscula del gimnasio, tras entrenar…" />
        )}
        {errors.form ? <p className="text-caption text-danger">{errors.form}</p> : null}
      </div>
    </Sheet>
  );
}
