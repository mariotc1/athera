import { useMemo, useState } from 'react';
import { ChevronRight, History, PersonStanding, Ruler, Trophy } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { buildDailyActivity } from '@/domain/activity';
import { exerciseProgress, groupStats, inRange, muscleStats, overview, percentChange, periodRange, previousRange, weeklyBuckets, weeklyStreak, type Period } from '@/domain/analytics';
import { todayKey, weekStartOf } from '@/domain/dates';
import { t } from '@/i18n/es';
import { formatDateKey, formatDecimal, formatWeight } from '@/lib/format';
import { Button, Chip, Field, HeroGlow, InfoTip, PageHeader, PageSkeleton, SectionTitle, Segmented, TextInput } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { RecordList } from '@/features/workout/components/RecordList';
import { useAnalyticsData, useEffortSettings } from './hooks/useAnalytics';
import { HorizontalBars } from './components/Charts';
import { ProgressHero } from './components/ProgressHero';
import { TrendCard } from './components/TrendCard';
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
    const previous = previousRange(range);
    const prevOv = overview(data, data.records, previous, prefs.weeklyActiveTarget, today);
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
    return { ov, previous, volumeDelta: percentChange(ov.volumeKg, prevOv.volumeKg), weeks, groups, activity, streak, topExercises, hasAny: data.workouts.some((w) => w.status === 'completed') };
  }, [data, prefs, effort, range.from, range.to, today]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!computed || !prefs) return <PageSkeleton />;
  const unit = prefs.weightUnit;
  const { ov, previous, volumeDelta, weeks, groups, activity, streak, topExercises } = computed;

  return (
    <div className="relative">
      <HeroGlow height={380} />
      <div className="relative">
        <PageHeader
          title="Progreso"
          actions={
            <Link to="/historial" aria-label="Historial" className="flex size-11 items-center justify-center rounded-[13px] text-text-2 hover:bg-surface-2">
              <History className="size-5" />
            </Link>
          }
        />
        {!computed.hasAny ? (
          <div className="space-y-5 px-5 lg:px-0">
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
            <QuickLinks />
          </div>
        ) : (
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

            <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
              <ProgressHero ov={ov} volumeDelta={volumeDelta} previous={previous} unit={unit} streak={streak.current} />
              <TrendCard weeks={weeks} unit={unit} />
            </div>

            <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
              <section aria-label="Series efectivas por grupo" className="rounded-[24px] border border-border bg-surface/70 p-4">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Series efectivas por grupo</h2>
                  <InfoTip title="Series efectivas">
                    <p>Cuentan las series completadas que no son de calentamiento y quedaron a {prefs.effectiveRirThreshold} repeticiones o menos del fallo (RIR ≤ {prefs.effectiveRirThreshold}), o marcadas «al fallo».</p>
                    <p>
                      Las series sin RIR registrado {prefs.countUnknownEffortAsEffective ? 'se cuentan como efectivas' : 'no se cuentan'} (puedes cambiarlo en Perfil). Los músculos secundarios aportan {formatDecimal(prefs.secondaryMuscleWeight)} serie por serie.
                    </p>
                    <p>Registrar una serie no la convierte automáticamente en un estímulo efectivo: es una aproximación basada en tus datos.</p>
                  </InfoTip>
                </div>
                <HorizontalBars rows={groups.slice(0, 6).map((g) => ({ key: g.group, label: t.groups[g.group], value: g.effectiveSets, hint: `${formatDecimal(g.workingSets)} series de trabajo · ${g.sessions} sesiones` }))} format={(v) => formatDecimal(v)} />
                <Link to="/progreso/anatomia" className="mt-4 flex items-center justify-between rounded-2xl bg-surface-2 px-3.5 py-3 text-caption font-semibold text-text">
                  <span className="flex items-center gap-2">
                    <PersonStanding className="size-4 text-accent" aria-hidden /> {groups.length > 6 ? `Ver los ${groups.length} grupos en el mapa` : 'Ver en el mapa anatómico'}
                  </span>
                  <ChevronRight className="size-4 text-text-3" aria-hidden />
                </Link>
              </section>
              <section aria-label="Actividad" className="rounded-[24px] border border-border bg-surface/70 p-4">
                <h2 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Actividad · 26 semanas</h2>
                <p className="mt-1 mb-4 text-caption text-text-3">Toca un día para verlo en el historial.</p>
                <ActivityHeatmap activity={activity} today={today} />
              </section>
            </div>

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

            {data && data.records.length ? (
              <section>
                <SectionTitle action={<Link to="/perfil/logros" className="text-caption font-semibold text-accent">Logros</Link>}>Récords recientes</SectionTitle>
                <div className="rounded-[24px] border border-border bg-surface/70 p-4">
                  <RecordList records={data.records.slice(0, 5)} unit={unit} />
                </div>
              </section>
            ) : null}

            <QuickLinks />
          </div>
        )}
      </div>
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
    <div className="grid grid-cols-4 gap-2 pb-2">
      {links.map((l) => (
        <Link key={l.to} to={l.to} className="flex flex-col items-center gap-1.5 rounded-[20px] border border-border bg-surface/70 py-3.5 text-caption font-semibold text-text active:bg-surface-2">
          <l.icon className="size-5 text-accent" aria-hidden />
          {l.label}
        </Link>
      ))}
    </div>
  );
}
