import { useMemo, useState } from 'react';
import { ChevronRight, Flame, History } from 'lucide-react';
import { Link } from 'react-router-dom';
import { inRange } from '@/domain/analytics';
import { addDaysKey, todayKey, weekStartOf } from '@/domain/dates';
import { workoutTotals } from '@/domain/workoutMetrics';
import type { HomeWidget, ScheduledSession } from '@/domain/types';
import { capitalize, formatDateKey, formatInt, formatVolume } from '@/lib/format';
import { HeroGlow, Metric, PageSkeleton, SectionTitle } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useActivePlan, useWeekFreeWorkouts, useWeekSessions } from '@/features/planner/hooks/usePlanner';
import { sessionMeta } from '@/features/planner/planText';
import { useInProgressWorkout } from '@/features/workout/hooks/useWorkout';
import { StartWorkoutSheet } from '@/features/workout/components/StartWorkoutSheet';
import { LogPastWorkoutSheet } from '@/features/workout/components/LogPastWorkoutSheet';
import { AddSessionSheet } from '@/features/planner/components/AddSessionSheet';
import { useStreak, useTrainingData } from '@/features/coach/hooks/useCoach';
import { AtlasCard } from './components/AtlasCard';
import { TodayPanel } from './components/TodayPanel';
import { WeeklyReviewEntry } from './components/WeeklyReviewEntry';
import { AchievementsStrip } from './components/AchievementsStrip';
import { WeekDots } from './components/WeekDots';
import { WeekRings, WeekRingsInfo } from './components/WeekRings';
import { useAtlasBrief, useWeekRings } from './hooks/useHome';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return 'Buenas noches';
  if (h < 14) return 'Buenos días';
  if (h < 21) return 'Buenas tardes';
  return 'Buenas noches';
}

export default function HomePage() {
  const prefs = usePreferences();
  const today = todayKey();
  const weekStart = weekStartOf(today);
  const sessions = useWeekSessions(weekStart);
  const freeWorkouts = useWeekFreeWorkouts(weekStart);
  const nextWeek = useWeekSessions(addDaysKey(weekStart, 7));
  const active = useActivePlan();
  const inProgress = useInProgressWorkout();
  const streak = useStreak();
  const [startOpen, setStartOpen] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);
  const [planToday, setPlanToday] = useState(false);

  const todaySessions = useMemo(() => sessions?.filter((s) => s.date === today), [sessions, today]);
  const upcoming = useMemo(
    () => [...(sessions ?? []), ...(nextWeek ?? [])].filter((s) => s.date > today && s.status === 'planned').sort((a, b) => a.date.localeCompare(b.date)),
    [sessions, nextWeek, today],
  );
  const rings = useWeekRings(prefs, weekStart, sessions);
  const brief = useAtlasBrief(prefs, todaySessions, upcoming[0]);

  if (!prefs || !sessions || !todaySessions || !active || inProgress === undefined) return <PageSkeleton />;

  const firstName = prefs.displayName.trim().split(/\s+/)[0];
  const weekStrip = (
    <div className="mt-4">
      <WeekDots weekStart={weekStart} sessions={sessions} freeWorkouts={freeWorkouts ?? []} />
    </div>
  );

  const render = (w: HomeWidget) => {
    switch (w) {
      case 'streak':
        return rings ? (
          <section aria-label="Esta semana">
            <div className="mb-3 flex items-center gap-2">
              <WeekRingsInfo rings={rings} />
              <h2 className="flex-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Tus objetivos esta semana</h2>
              <Link to="/plan" className="-mr-1 inline-flex min-h-9 items-center gap-0.5 px-1 text-caption font-semibold text-accent">
                Plan <ChevronRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            <WeekRings rings={rings} />
            {/* La semana va pegada a sus anillos: es la misma información, día a día. */}
            {weekStrip}
            <div className="mt-4">
              <AchievementsStrip />
            </div>
          </section>
        ) : null;
      case 'today':
        return (
          <div data-tour="today">
            <TodayPanel sessions={todaySessions} hasPlan={!!active.plan} inProgress={inProgress} onStartFree={() => setStartOpen(true)} onPlanToday={() => setPlanToday(true)} />
          </div>
        );
      case 'coach':
        return brief ? <AtlasCard brief={brief} /> : null;
      case 'week':
        // Con los anillos visibles la semana ya aparece bajo ellos.
        if (prefs.homeWidgets.includes('streak')) return null;
        return (
          <section aria-label="Tu semana">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Tu semana</h2>
              <Link to="/plan" className="-mr-1 inline-flex min-h-10 items-center gap-0.5 px-1 text-caption font-semibold text-accent">
                Plan <ChevronRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            {weekStrip}
          </section>
        );
      case 'upcoming':
        return <UpcomingList sessions={upcoming.slice(0, 3)} />;
      case 'summary':
        return <LastSevenDays />;
    }
  };

  return (
    <div className="relative">
      <HeroGlow />
      <div className="relative">
        <header className="flex items-start justify-between gap-3 px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-5 lg:px-0 lg:pt-10">
          <div className="min-w-0">
            <p className="text-micro font-semibold tracking-[0.16em] text-text-2 uppercase">{capitalize(formatDateKey(today))}</p>
            <h1 className="mt-1.5 text-[2.125rem] leading-[1.02] font-bold tracking-[-0.045em] text-text">
              {firstName ? `Hola, ${firstName}` : greeting()}
            </h1>
          </div>
          {streak && streak.current > 0 ? (
            <Link
              to="/perfil/logros"
              aria-label={`Racha de ${streak.current} ${streak.current === 1 ? 'semana' : 'semanas'} cumpliendo tu objetivo`}
              className="mt-1 flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface/80 px-3 text-caption font-bold text-text tabular backdrop-blur"
            >
              <Flame className="size-4 text-warning" aria-hidden />
              {streak.current} sem
            </Link>
          ) : null}
        </header>

        <div className="space-y-5 px-5 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0 lg:px-0">
          {/* Domingo y lunes, si esa semana entrenaste: una fila hacia «Tu semana con Atlas». */}
          <WeeklyReviewEntry className="lg:col-span-2" />
          {prefs.homeWidgets.map((w) => {
            const node = render(w);
            return node ? (
              <div key={w} className={w === 'today' || w === 'streak' ? 'lg:col-span-1' : undefined}>
                {node}
              </div>
            ) : null;
          })}
          <button
            type="button"
            onClick={() => setPastOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-caption font-semibold text-text-2 active:bg-surface-2 lg:col-span-2"
          >
            <History className="size-4" aria-hidden />
            ¿Entrenaste sin el móvil? Regístralo
          </button>
        </div>
      </div>
      <StartWorkoutSheet open={startOpen} onClose={() => setStartOpen(false)} />
      <AddSessionSheet date={planToday ? todayKey() : null} onClose={() => setPlanToday(false)} />
      <LogPastWorkoutSheet key={String(pastOpen)} open={pastOpen} onClose={() => setPastOpen(false)} />
    </div>
  );
}

function UpcomingList({ sessions }: { sessions: ScheduledSession[] }) {
  return (
    <section aria-label="Próximas sesiones">
      <SectionTitle>Próximas</SectionTitle>
      {sessions.length ? (
        <ul className="divide-y divide-border/70 rounded-[24px] border border-border bg-surface/70">
          {sessions.map((s) => (
            <li key={s.id}>
              <Link to={`/plan/sesion/${s.id}`} className="flex items-center gap-3 px-4 py-3">
                <span className="w-10 shrink-0 text-center">
                  <span className="block text-micro font-semibold text-text-3 uppercase">{formatDateKey(s.date, 'EEE')}</span>
                  <span className="block text-headline font-bold text-text tabular">{formatDateKey(s.date, 'd')}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-text">{s.name}</span>
                  <span className="block truncate text-caption text-text-2">{sessionMeta(s)}</span>
                </span>
                <ChevronRight className="size-4 text-text-3" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-1 text-caption text-text-3">No hay más sesiones planificadas en los próximos días.</p>
      )}
    </section>
  );
}

function LastSevenDays() {
  const data = useTrainingData();
  const prefs = usePreferences();
  const today = todayKey();
  const summary = useMemo(() => {
    if (!data) return undefined;
    const scoped = inRange(data, { from: addDaysKey(today, -6), to: today });
    return { sessions: scoped.workouts.length, ...workoutTotals(scoped.exercises, scoped.sets) };
  }, [data, today]);
  if (!summary || !prefs) return null;
  return (
    <section aria-label="Últimos 7 días">
      <SectionTitle>Últimos 7 días</SectionTitle>
      <div className="grid grid-cols-3 gap-3 rounded-[24px] border border-border bg-surface/70 p-4">
        <Metric size="sm" label="Sesiones" value={summary.sessions} />
        <Metric size="sm" label="Series" value={formatInt(summary.workingSets)} />
        <Metric size="sm" label="Volumen" value={summary.volumeKg ? formatVolume(summary.volumeKg, prefs.weightUnit) : '—'} />
      </div>
    </section>
  );
}
