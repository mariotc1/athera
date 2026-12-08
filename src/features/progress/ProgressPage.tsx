import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { exerciseProgress, inRange, overview, periodRange, previousRange, weeklyBuckets, weeklyStreak, type Period } from '@/domain/analytics';
import { todayKey, weekStartOf } from '@/domain/dates';
import { formatDateKey, formatWeight } from '@/lib/format';
import { Button, Chip, Field, PageSkeleton, SectionTitle, Segmented, TextInput } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { RecordList } from '@/features/workout/components/RecordList';
import { useAnalyticsData } from './hooks/useAnalytics';
import { ProgressHero } from './components/ProgressHero';
import { ProgressShell } from './components/ProgressShell';

const PERIODS = [
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
  { value: '3m', label: '3 m' },
  { value: '6m', label: '6 m' },
  { value: 'year', label: 'Año' },
] as const;

const TOP_EXERCISES = 5;
const RECENT_RECORDS = 3;

export default function ProgressPage() {
  const data = useAnalyticsData();
  const prefs = usePreferences();
  const navigate = useNavigate();
  const today = todayKey();
  const [period, setPeriod] = useState<Period>('month');
  const [custom, setCustom] = useState({ from: weekStartOf(today), to: today });
  const range = periodRange(period, today, custom);

  const computed = useMemo(() => {
    if (!data || !prefs) return undefined;
    const scoped = inRange(data, range);
    const previous = previousRange(range);
    const ov = overview(data, data.records, range, prefs.weeklyActiveTarget, today);
    const prev = overview(data, data.records, previous, prefs.weeklyActiveTarget, today);
    const weeks = weeklyBuckets(data, range);
    const streak = weeklyStreak(
      data.workouts.filter((w) => w.status === 'completed').map((w) => w.date),
      prefs.weeklyActiveTarget,
      today,
    );
    const counts = new Map<string, { name: string; sessions: number }>();
    for (const e of scoped.exercises) {
      const c = counts.get(e.exerciseId) ?? { name: e.snapshot.nameEs, sessions: 0 };
      c.sessions += 1;
      counts.set(e.exerciseId, c);
    }
    const topExercises = [...counts]
      .sort((a, b) => b[1].sessions - a[1].sessions)
      .slice(0, TOP_EXERCISES)
      .map(([id, c]) => ({ id, ...c, last: exerciseProgress(id, data).at(-1) }));
    return { ov, prev, previous, weeks, streak, topExercises, hasAny: data.workouts.some((w) => w.status === 'completed') };
  }, [data, prefs, range.from, range.to, today]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!computed || !prefs || !data) return <PageSkeleton />;
  const unit = prefs.weightUnit;
  const { ov, prev, previous, weeks, streak, topExercises } = computed;

  if (!computed.hasAny) {
    return (
      <ProgressShell view="summary">
        <div className="px-5 lg:px-0">
          <section className="flex flex-col items-center rounded-[28px] border border-border bg-surface/70 px-6 py-8 text-center">
            <Mascot mood="thinking" className="size-20" />
            <h2 className="mt-4 text-title font-bold text-text">Aquí verás cómo avanzas</h2>
            <p className="mt-2 max-w-xs text-body text-text-2">
              Volumen, récords y constancia, calculados solo con lo que registres. {MASCOT_NAME} empezará a analizar desde tu primer entreno.
            </p>
            <div className="mt-6 flex w-full max-w-xs flex-col gap-2">
              <Button size="lg" onClick={() => navigate('/plan')}>
                Ver mi plan
              </Button>
              <Button variant="ghost" onClick={() => navigate('/entrenamiento?libre=1')}>
                O empieza un entreno libre
              </Button>
            </div>
          </section>
        </div>
      </ProgressShell>
    );
  }

  return (
    <ProgressShell view="summary">
      <div className="space-y-6 px-5 lg:px-0">
        <div className="space-y-2">
          <div className="flex gap-2">
            <Segmented options={PERIODS} value={period === 'custom' ? ('' as Period) : period} onChange={setPeriod} size="sm" ariaLabel="Periodo" />
            <Chip selected={period === 'custom'} onClick={() => setPeriod('custom')}>
              Fechas
            </Chip>
          </div>
          {period === 'custom' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Desde" htmlFor="p-from">
                <TextInput id="p-from" type="date" max={custom.to} value={custom.from} onChange={(e) => e.target.value && setCustom({ ...custom, from: e.target.value })} />
              </Field>
              <Field label="Hasta" htmlFor="p-to">
                <TextInput id="p-to" type="date" min={custom.from} max={today} value={custom.to} onChange={(e) => e.target.value && setCustom({ ...custom, to: e.target.value })} />
              </Field>
            </div>
          ) : (
            <p className="px-1 text-caption text-text-3">
              {formatDateKey(range.from, "d 'de' MMM yyyy")} – {formatDateKey(range.to, "d 'de' MMM yyyy")}
            </p>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start">
          <ProgressHero ov={ov} prev={prev} previous={previous} weeks={weeks} unit={unit} streak={streak.current} />

          <div className="space-y-6">
            {topExercises.length ? (
              <section>
                <SectionTitle>Tus ejercicios</SectionTitle>
                <ul className="divide-y divide-border/70 overflow-hidden rounded-[24px] border border-border bg-surface/70">
                  {topExercises.map((e) => (
                    <li key={e.id}>
                      <Link to={`/progreso/ejercicio/${e.id}`} className="flex items-center gap-3 px-4 py-3.5 active:bg-surface-2">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-text">{e.name}</span>
                          <span className="block text-caption text-text-2">
                            {e.sessions} {e.sessions === 1 ? 'sesión' : 'sesiones'}
                          </span>
                        </span>
                        {e.last?.topWeightKg ? (
                          <span className="shrink-0 text-right">
                            <span className="block text-body font-bold text-text tabular">{formatWeight(e.last.topWeightKg, unit)}</span>
                            <span className="block text-micro text-text-3 tabular">× {e.last.topWeightReps} · última</span>
                          </span>
                        ) : e.last?.maxReps ? (
                          <span className="shrink-0 text-body font-bold text-text tabular">{e.last.maxReps} reps</span>
                        ) : null}
                        <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {data.records.length ? (
              <section>
                <SectionTitle action={<Link to="/perfil/logros" className="text-caption font-semibold text-accent">Logros</Link>}>Récords recientes</SectionTitle>
                <div className="rounded-[24px] border border-border bg-surface/70 p-4">
                  <RecordList records={data.records.slice(0, RECENT_RECORDS)} unit={unit} />
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </ProgressShell>
  );
}
