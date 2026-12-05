import { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { exerciseProgress } from '@/domain/analytics';
import { kgToUnit } from '@/domain/units';
import { capitalize, formatDateKey, formatDecimal, formatVolume, formatWeight } from '@/lib/format';
import { Badge, Card, CardHeader, EmptyState, Metric, PageHeader, PageSkeleton, SectionTitle, Segmented } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useExercise } from '@/features/library/hooks/useExercises';
import { RecordList } from '@/features/workout/components/RecordList';
import { useAnalyticsData } from './hooks/useAnalytics';
import { SingleLineChart } from './components/Charts';

type MetricKey = 'load' | 'reps' | 'e1rm' | 'volume';

export default function ExerciseProgressPage() {
  const { id = '' } = useParams();
  const data = useAnalyticsData();
  const prefs = usePreferences();
  const exercise = useExercise(id);
  const [metric, setMetric] = useState<MetricKey>('load');
  const points = useMemo(() => (data ? exerciseProgress(id, data) : undefined), [data, id]);

  if (!points || !prefs || exercise === undefined) return <PageSkeleton />;
  const unit = prefs.weightUnit;
  const snapshotName = data?.exercises.find((e) => e.exerciseId === id)?.snapshot.nameEs;
  const name = exercise?.nameEs ?? snapshotName ?? 'Ejercicio';
  const weighted = points.some((p) => p.topWeightKg !== null);
  const records = data?.records.filter((r) => r.exerciseId === id) ?? [];

  const options = weighted
    ? ([
        { value: 'load', label: 'Carga' },
        { value: 'reps', label: 'Reps' },
        { value: 'e1rm', label: '1RM est.' },
        { value: 'volume', label: 'Volumen' },
      ] as const)
    : ([{ value: 'reps', label: 'Repeticiones' }] as const);
  const active: MetricKey = weighted ? metric : 'reps';

  const chartData = points.map((p) => ({
    date: p.date,
    load: p.topWeightKg !== null ? kgToUnit(p.topWeightKg, unit) : null,
    reps: p.maxReps,
    e1rm: p.bestE1rm !== null ? kgToUnit(p.bestE1rm, unit) : null,
    volume: kgToUnit(p.volumeKg, unit),
  }));
  const fmt = (v: number) => (active === 'reps' ? `${formatDecimal(v)}` : active === 'volume' ? `${Math.round(v)}` : formatDecimal(v));
  const best = (key: 'topWeightKg' | 'bestE1rm') => points.reduce<number | null>((m, p) => (p[key] !== null && (m === null || p[key]! > m) ? p[key] : m), null);
  const bestLoad = best('topWeightKg');
  const bestE1rm = best('bestE1rm');
  const last = points[points.length - 1];

  return (
    <div>
      <PageHeader back title={name} eyebrow="Progresión" />
      <div className="space-y-5 px-4 lg:px-0">
        {points.length === 0 ? (
          <Card>
            <EmptyState title="Sin registros todavía" description="Cuando completes series de este ejercicio verás aquí su evolución." />
          </Card>
        ) : (
          <>
            <Card className="grid grid-cols-3 gap-3 p-4">
              <Metric size="sm" label="Sesiones" value={points.length} />
              {weighted ? (
                <>
                  <Metric size="sm" label="Carga máxima" value={bestLoad !== null ? formatWeight(bestLoad, unit) : '—'} hint="registrada" />
                  <Metric size="sm" label="1RM estimado" value={bestE1rm !== null ? formatWeight(bestE1rm, unit) : '—'} hint="no medido" />
                </>
              ) : (
                <Metric size="sm" label="Máx. reps" value={Math.max(...points.map((p) => p.maxReps))} />
              )}
            </Card>

            <Card className="p-4">
              <CardHeader title="Evolución" subtitle={last ? `Última sesión: ${formatDateKey(last.date, "d 'de' MMMM")}` : undefined} />
              {options.length > 1 ? (
                <Segmented options={options} value={active} onChange={setMetric} size="sm" className="mt-3" ariaLabel="Métrica" />
              ) : null}
              <div className="mt-4">
                {points.length < 2 ? (
                  <p className="py-8 text-center text-caption text-text-3">Necesitas al menos dos sesiones para ver una tendencia.</p>
                ) : (
                  <SingleLineChart
                    ariaLabel={`Evolución de ${name}`}
                    data={chartData}
                    xKey="date"
                    dataKey={active}
                    dashed={active === 'e1rm'}
                    format={fmt}
                    xFormat={(d) => formatDateKey(d, 'd MMM')}
                    labelFormat={(d) => capitalize(formatDateKey(d, "EEEE d 'de' MMMM"))}
                  />
                )}
              </div>
              <p className="mt-3 flex gap-2 text-caption text-text-3">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                {active === 'e1rm'
                  ? 'El 1RM estimado (fórmula de Epley, series de 1 a 12 reps) es una aproximación, no un máximo real probado.'
                  : active === 'load'
                    ? `Carga más alta registrada en una serie de trabajo de cada sesión (${unit}).`
                    : active === 'volume'
                      ? `Suma de peso × repeticiones de las series de trabajo (${unit}).`
                      : 'Máximo de repeticiones en una serie de trabajo de cada sesión.'}
              </p>
            </Card>

            {records.length ? (
              <section>
                <SectionTitle>Récords</SectionTitle>
                <Card className="p-4">
                  <RecordList records={records} unit={unit} />
                </Card>
              </section>
            ) : null}

            <section>
              <SectionTitle>Sesiones</SectionTitle>
              <Card className="divide-y divide-border overflow-hidden">
                {[...points].reverse().map((p) => (
                  <Link key={p.workoutId} to={`/historial/${p.workoutId}`} className="tabular flex items-center gap-3 px-4 py-3 text-caption active:bg-surface-2">
                    <span className="w-16 shrink-0 font-semibold text-text-2">{formatDateKey(p.date, 'd MMM yy')}</span>
                    <span className="flex-1 font-semibold text-text">
                      {p.topWeightKg !== null ? `${formatWeight(p.topWeightKg, unit)} × ${p.topWeightReps}` : `${p.maxReps} reps`}
                    </span>
                    <span className="text-text-2">{p.workingSets} series</span>
                    {p.volumeKg ? <Badge>{formatVolume(p.volumeKg, unit)}</Badge> : null}
                  </Link>
                ))}
              </Card>
            </section>
          </>
        )}
        {exercise ? (
          <Link to={`/ejercicios/${id}`} className="inline-flex min-h-10 w-full items-center justify-center text-caption font-semibold text-accent">
            Ver técnica del ejercicio
          </Link>
        ) : null}
      </div>
    </div>
  );
}
