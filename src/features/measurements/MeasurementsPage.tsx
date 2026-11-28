import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Ruler, Trash2 } from 'lucide-react';
import { measurementRepository } from '@/db/repositories';
import { todayKey } from '@/domain/dates';
import { kgToUnit, unitToKg } from '@/domain/units';
import type { MeasurementKind } from '@/domain/types';
import { t } from '@/i18n/es';
import { formatDateKey, formatDecimal } from '@/lib/format';
import { MEASUREMENT_LIMITS, measurementService } from '@/services/measurementService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Button, Card, CardHeader, Chip, EmptyState, Field, IconButton, PageHeader, PageSkeleton, SectionTitle, Select, Sheet, TextInput } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { SingleLineChart } from '@/features/progress/components/Charts';

const KINDS: MeasurementKind[] = ['weight', 'body_fat', 'chest', 'waist', 'hips', 'arm', 'thigh', 'custom'];

export default function MeasurementsPage() {
  const all = useLiveQuery(() => measurementRepository.listAll(), []);
  const prefs = usePreferences();
  const [kind, setKind] = useState<MeasurementKind>('weight');
  const [customLabel, setCustomLabel] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ date: todayKey(), value: '', label: '', notes: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const unit = prefs?.weightUnit ?? 'kg';
  const unitOf = (k: MeasurementKind) => (k === 'weight' ? unit : MEASUREMENT_LIMITS[k].unit);
  const display = (k: MeasurementKind, v: number) => (k === 'weight' ? kgToUnit(v, unit) : v);

  const customLabels = useMemo(() => [...new Set((all ?? []).filter((m) => m.kind === 'custom').map((m) => m.customLabel ?? ''))].filter(Boolean), [all]);
  const series = useMemo(() => (all ?? []).filter((m) => m.kind === kind && (kind !== 'custom' || !customLabel || m.customLabel === customLabel)), [all, kind, customLabel]);
  if (!all || !prefs) return <PageSkeleton />;

  const latest = series[series.length - 1];
  const first = series[0];
  const diff = latest && first && series.length > 1 ? display(kind, latest.value) - display(kind, first.value) : null;

  const save = async () => {
    const raw = Number(form.value.replace(',', '.'));
    const value = kind === 'weight' ? unitToKg(raw, unit) : raw;
    const res = await measurementService.add({ date: form.date, kind, value: Number.isFinite(raw) && form.value ? value : NaN, customLabel: kind === 'custom' ? form.label : undefined, notes: form.notes });
    if (!res.ok) return setErrors(res.errors);
    toast.success('Medida guardada');
    setAdding(false);
    setForm({ date: todayKey(), value: '', label: '', notes: '' });
    setErrors({});
  };

  return (
    <div>
      <PageHeader back title="Medidas corporales" subtitle="Registro manual. ATHÉRA no estima composición corporal." actions={<Button size="sm" variant="subtle" icon={<Plus className="size-4" />} onClick={() => setAdding(true)}>Añadir</Button>} />
      <div className="space-y-5 px-4 lg:max-w-2xl lg:px-0">
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4">
          {KINDS.map((k) => (
            <Chip key={k} selected={kind === k} onClick={() => { setKind(k); setCustomLabel(null); }}>
              {t.measurements[k]}
            </Chip>
          ))}
        </div>
        {kind === 'custom' && customLabels.length > 1 ? (
          <Select aria-label="Medida personalizada" value={customLabel ?? ''} onChange={(e) => setCustomLabel(e.target.value || null)}>
            <option value="">Todas</option>
            {customLabels.map((l) => <option key={l} value={l}>{l}</option>)}
          </Select>
        ) : null}

        {series.length === 0 ? (
          <Card>
            <EmptyState icon={<Ruler className="size-6" />} title={`Sin registros de ${t.measurements[kind].toLowerCase()}`} description="Añade tu primera medida para ver su evolución." actions={<Button onClick={() => setAdding(true)}>Añadir medida</Button>} />
          </Card>
        ) : (
          <>
            <Card className="p-4">
              <CardHeader
                title={`${formatDecimal(display(kind, latest!.value))} ${unitOf(kind)}`}
                subtitle={`Último registro: ${formatDateKey(latest!.date, "d 'de' MMMM yyyy")}${diff !== null ? ` · ${diff > 0 ? '+' : ''}${formatDecimal(diff)} ${unitOf(kind)} desde el primero` : ''}`}
              />
              {series.length > 1 ? (
                <div className="mt-4">
                  <SingleLineChart
                    ariaLabel={`Evolución de ${t.measurements[kind]}`}
                    data={series.map((m) => ({ date: m.date, value: Math.round(display(kind, m.value) * 10) / 10 }))}
                    xKey="date"
                    dataKey="value"
                    format={(v) => `${formatDecimal(v)} ${unitOf(kind)}`}
                    xFormat={(d) => formatDateKey(d, 'd MMM')}
                    labelFormat={(d) => formatDateKey(d, "d 'de' MMMM yyyy")}
                  />
                </div>
              ) : null}
              {kind === 'body_fat' ? <p className="mt-3 text-caption text-text-3">El porcentaje de grasa depende del método de medición; no es una medida clínica.</p> : null}
            </Card>
            <section>
              <SectionTitle>Registros</SectionTitle>
              <Card className="divide-y divide-border overflow-hidden">
                {[...series].reverse().map((m) => (
                  <div key={m.id} className="flex items-center gap-3 py-2 pr-2 pl-4">
                    <span className="w-24 shrink-0 text-caption text-text-2">{formatDateKey(m.date, 'd MMM yyyy')}</span>
                    <span className="tabular flex-1 font-semibold text-text">
                      {formatDecimal(display(kind, m.value))} {unitOf(kind)}
                      {m.customLabel ? <span className="ml-2 text-caption font-normal text-text-3">{m.customLabel}</span> : null}
                    </span>
                    <IconButton
                      label="Eliminar registro"
                      size="sm"
                      variant="danger"
                      onClick={async () => {
                        if (await confirmAction({ title: '¿Eliminar este registro?', confirmLabel: 'Eliminar', destructive: true })) await measurementService.delete(m.id);
                      }}
                    >
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                ))}
              </Card>
            </section>
          </>
        )}
      </div>

      <Sheet open={adding} onClose={() => setAdding(false)} title={`Añadir · ${t.measurements[kind]}`} footer={<Button block onClick={() => void save()}>Guardar</Button>}>
        <div className="space-y-4">
          <Field label="Tipo de medida" htmlFor="m-kind">
            <Select id="m-kind" value={kind} onChange={(e) => setKind(e.target.value as MeasurementKind)}>
              {KINDS.map((k) => <option key={k} value={k}>{t.measurements[k]}</option>)}
            </Select>
          </Field>
          {kind === 'custom' ? (
            <Field label="Qué mides" htmlFor="m-label" error={errors.customLabel}>
              <TextInput id="m-label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Ej. Gemelo, cuello" list="m-labels" />
              <datalist id="m-labels">{customLabels.map((l) => <option key={l} value={l} />)}</datalist>
            </Field>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Valor (${unitOf(kind) || 'unidad'})`} htmlFor="m-value" error={errors.value}>
              <TextInput id="m-value" inputMode="decimal" value={form.value} invalid={!!errors.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
            </Field>
            <Field label="Fecha" htmlFor="m-date" error={errors.date}>
              <TextInput id="m-date" type="date" max={todayKey()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
          </div>
          <Field label="Notas" htmlFor="m-notes">
            <TextInput id="m-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Opcional" />
          </Field>
        </div>
      </Sheet>
    </div>
  );
}
