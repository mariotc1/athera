import { useMemo, useState } from 'react';
import { Activity, ChevronRight, History, PersonStanding, Ruler, Trophy } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { buildDailyActivity } from '@/domain/activity';
import { exerciseProgress, groupStats, inRange, muscleStats, overview, periodRange, weeklyBuckets, weeklyStreak, type Period } from '@/domain/analytics';
import { todayKey, weekStartOf } from '@/domain/dates';
import { t } from '@/i18n/es';
import { formatDateKey, formatDecimal, formatDuration, formatInt, formatVolume, formatWeight } from '@/lib/format';
import { Button, Card, CardHeader, Chip, EmptyState, Field, InfoTip, Metric, PageHeader, PageSkeleton, SectionTitle, Segmented, TextInput } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { RecordList } from '@/features/workout/components/RecordList';
import { useAnalyticsData, useEffortSettings } from './hooks/useAnalytics';
import { HorizontalBars, SingleBarChart } from './components/Charts';
import { ActivityHeatmap } from './components/ActivityHeatmap';

const PERIODS = [
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
  { value: '3m', label: '3 m' },
  { value: '6m', label: '6 m' },
  { value: 'year', label: 'Año' },
] as const;

export default function ProgressPage() {
  const data = useAnalyticsData();
  const prefs = usePreferences();
  const effort = useEffortSettings();
  const navigate = useNavigate();
  const today = todayKey();
  const [period, setPeriod] = useState<Period>('month');
  const [custom, setCustom] = useState({ from: weekStartOf(today), to: today });
  const range = periodRange(period, today, custom);

  const computed = useMemo(() => {
    if (!data || !prefs || !effort) return undefined;
    const scoped = inRange(data, range);
    const ov = overview(data, data.records, range, prefs.weeklyActiveTarget, today);
    const weeks = weeklyBuckets(data, range);
    const groups = groupStats(muscleStats(scoped, effort)).sort((a, b) => b.effectiveSets - a.effectiveSets);
    const activity = buildDailyActivity(data.workouts, data.exercises, data.sets, data.sessions, today);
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
      .slice(0, 6)
      .map(([id, c]) => {
        const pts = exerciseProgress(id, data);
        const last = pts[pts.length - 1];
        return { id, ...c, last };
      });
    return { ov, weeks, groups, activity, streak, topExercises, hasAny: data.workouts.some((w) => w.status === 'completed') };
  }, [data, prefs, effort, range.from, range.to, today]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!computed || !prefs) return <PageSkeleton />;
  const unit = prefs.weightUnit;
  const { ov, weeks, groups, activity, streak, topExercises } = computed;
  const weekLabel = (w: string) => formatDateKey(w, 'd MMM');

  return (
    <div>
      <PageHeader
        title="Progreso"
        actions={
          <Link to="/historial" aria-label="Historial" className="flex size-11 items-center justify-center rounded-[13px] text-text-2 hover:bg-surface-2">
            <History className="size-5" />
          </Link>
        }
      />
      {!computed.hasAny ? (
        <div className="px-4 lg:px-0">
          <Card>
            <EmptyState
              icon={<Activity className="size-6" />}
              title="Aún no hay datos de progreso"
              description="Completa tu primer entrenamiento. Todas las cifras de esta pantalla se calculan solo a partir de lo que registres."
              actions={
                <>
                  <Button onClick={() => navigate('/plan')}>Ver mi plan</Button>
                  <Button variant="secondary" onClick={() => navigate('/entrenamiento?libre=1')}>
                    Entrenamiento libre
                  </Button>
                </>
              }
            />
          </Card>
          <QuickLinks />
        </div>
      ) : (
        <div className="space-y-5 px-4 lg:px-0">
          <div className="space-y-3">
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

          <Card className="grid grid-cols-2 gap-x-4 gap-y-5 p-4 sm:grid-cols-4">
            <Metric label="Sesiones" value={ov.sessions} hint={`${ov.activeDays} días activos`} />
            <Metric label="Series de trabajo" value={formatInt(ov.workingSets)} />
            <Metric label="Volumen" value={ov.volumeKg ? formatVolume(ov.volumeKg, unit) : '—'} />
            <Metric label="Tiempo" value={ov.durationSec ? formatDuration(ov.durationSec) : '—'} />
            <Metric
              label="Consistencia"
              value={ov.consistency.total ? `${ov.consistency.met}/${ov.consistency.total}` : '—'}
              hint={`semanas con ≥${prefs.weeklyActiveTarget} días`}
            />
            <Metric label="Racha" value={streak.current} unit={streak.current === 1 ? 'semana' : 'semanas'} hint={`Mejor: ${streak.best}`} />
            <Metric label="Récords" value={ov.records} hint="en el periodo" />
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-4">
              <CardHeader title="Volumen semanal" subtitle="Peso × repeticiones en series de trabajo." />
              <div className="mt-3">
                <SingleBarChart ariaLabel="Volumen por semana" data={weeks} xKey="weekStart" dataKey="volumeKg" xFormat={weekLabel} labelFormat={(l) => `Semana del ${weekLabel(l)}`} format={(v) => formatVolume(v, unit)} />
              </div>
            </Card>
            <Card className="p-4">
              <CardHeader title="Sesiones por semana" subtitle={`Objetivo: ${prefs.weeklyActiveTarget} días activos.`} />
              <div className="mt-3">
                <SingleBarChart ariaLabel="Sesiones por semana" data={weeks} xKey="weekStart" dataKey="sessions" xFormat={weekLabel} labelFormat={(l) => `Semana del ${weekLabel(l)}`} format={(v) => formatInt(v)} />
              </div>
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-4">
              <CardHeader
                title="Series efectivas por grupo"
                subtitle="En el periodo seleccionado."
                action={
                  <InfoTip title="Series efectivas">
                    <p>Cuentan las series completadas que no son de calentamiento y quedaron a {prefs.effectiveRirThreshold} repeticiones o menos del fallo (RIR ≤ {prefs.effectiveRirThreshold}), o marcadas «al fallo».</p>
                    <p>
                      Las series sin RIR registrado {prefs.countUnknownEffortAsEffective ? 'se cuentan como efectivas' : 'no se cuentan'} (puedes cambiarlo en Perfil). Los músculos secundarios aportan {formatDecimal(prefs.secondaryMuscleWeight)} serie por serie.
                    </p>
                    <p>Registrar una serie no la convierte automáticamente en un estímulo efectivo: es una aproximación basada en tus datos.</p>
                  </InfoTip>
                }
              />
              <div className="mt-4">
                <HorizontalBars rows={groups.map((g) => ({ key: g.group, label: t.groups[g.group], value: g.effectiveSets, hint: `${formatDecimal(g.workingSets)} series de trabajo · ${g.sessions} sesiones` }))} format={(v) => formatDecimal(v)} />
              </div>
              <Link to="/progreso/anatomia" className="mt-4 flex items-center justify-between rounded-xl bg-surface-2 px-3.5 py-2.5 text-caption font-semibold text-text">
                <span className="flex items-center gap-2">
                  <PersonStanding className="size-4 text-accent" aria-hidden /> Ver mapa anatómico
                </span>
                <ChevronRight className="size-4 text-text-3" aria-hidden />
              </Link>
            </Card>
            <Card className="p-4">
              <CardHeader title="Actividad" subtitle="Últimas 26 semanas. Toca un día para verlo en el historial." />
              <div className="mt-4">
                <ActivityHeatmap activity={activity} today={today} />
              </div>
            </Card>
          </div>

          {topExercises.length ? (
            <section>
              <SectionTitle>Ejercicios del periodo</SectionTitle>
              <Card className="divide-y divide-border overflow-hidden">
                {topExercises.map((e) => (
                  <Link key={e.id} to={`/progreso/ejercicio/${e.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-surface-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-text">{e.name}</span>
                      <span className="block text-caption text-text-2">
                        {e.sessions} {e.sessions === 1 ? 'sesión' : 'sesiones'}
                        {e.last?.topWeightKg ? ` · última: ${formatWeight(e.last.topWeightKg, unit)} × ${e.last.topWeightReps}` : e.last?.maxReps ? ` · última: ${e.last.maxReps} reps` : ''}
                      </span>
                    </span>
                    <ChevronRight className="size-4 text-text-3" aria-hidden />
                  </Link>
                ))}
              </Card>
            </section>
          ) : null}

          {data && data.records.length ? (
            <section>
              <SectionTitle action={<Link to="/perfil/logros" className="text-caption font-semibold text-accent">Logros</Link>}>Récords recientes</SectionTitle>
              <Card className="p-4">
                <RecordList records={data.records.slice(0, 5)} unit={unit} />
              </Card>
            </section>
          ) : null}

          <QuickLinks />
        </div>
      )}
    </div>
  );
}

function QuickLinks() {
  const links = [
    { to: '/historial', icon: History, label: 'Historial' },
    { to: '/progreso/anatomia', icon: PersonStanding, label: 'Anatomía' },
    { to: '/perfil/medidas', icon: Ruler, label: 'Medidas' },
    { to: '/perfil/logros', icon: Trophy, label: 'Logros' },
  ];
  return (
    <div className="mt-5 grid grid-cols-4 gap-2">
      {links.map((l) => (
        <Link key={l.to} to={l.to} className="flex flex-col items-center gap-1.5 rounded-[18px] border border-border bg-surface py-3.5 text-caption font-semibold text-text active:bg-surface-2">
          <l.icon className="size-5 text-accent" aria-hidden />
          {l.label}
        </Link>
      ))}
    </div>
  );
}
