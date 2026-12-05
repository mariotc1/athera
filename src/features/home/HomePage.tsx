import { useMemo, useState } from 'react';
import { CalendarPlus, CheckCircle2, ChevronRight, Clock, Dumbbell, Flame, Moon, Play, Target, WandSparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { inRange } from '@/domain/analytics';
import { addDaysKey, todayKey, weekStartOf } from '@/domain/dates';
import { workoutTotals } from '@/domain/workoutMetrics';
import type { HomeWidget, ScheduledSession } from '@/domain/types';
import { t } from '@/i18n/es';
import { capitalize, formatDateKey, formatInt, formatVolume } from '@/lib/format';
import { Badge, Button, Card, CardHeader, Metric, PageSkeleton, ProgressBar, ProgressRing, SectionTitle } from '@/ui';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useActivePlan, useWeekSessions } from '@/features/planner/hooks/usePlanner';
import { WeekStrip } from '@/features/planner/components/WeekHeader';
import { sessionMeta } from '@/features/planner/planText';
import { useInProgressWorkout } from '@/features/workout/hooks/useWorkout';
import { StartWorkoutSheet } from '@/features/workout/components/StartWorkoutSheet';
import { useCoachInsights, useGoalProgress, useStreak, useTrainingData } from '@/features/coach/hooks/useCoach';
import { InsightCard } from '@/features/coach/InsightCard';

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
  const nextWeek = useWeekSessions(addDaysKey(weekStart, 7));
  const active = useActivePlan();
  const inProgress = useInProgressWorkout();
  const [startOpen, setStartOpen] = useState(false);

  if (!prefs || !sessions || !active || inProgress === undefined) return <PageSkeleton />;

  const name = prefs.displayName ? `, ${prefs.displayName}` : '';
  const widgets: HomeWidget[] = prefs.homeWidgets;

  const render = (w: HomeWidget) => {
    switch (w) {
      case 'today':
        return <TodayCard key={w} sessions={sessions.filter((s) => s.date === today)} hasPlan={!!active.plan} inProgressName={inProgress?.name} onStart={() => setStartOpen(true)} />;
      case 'week':
        return <WeekCard key={w} weekStart={weekStart} sessions={sessions} />;
      case 'streak':
        return <StreakCard key={w} />;
      case 'upcoming':
        return <UpcomingCard key={w} sessions={[...sessions, ...(nextWeek ?? [])].filter((s) => s.date > today && s.status === 'planned').slice(0, 3)} />;
      case 'summary':
        return <SummaryCard key={w} />;
      case 'coach':
        return <CoachCard key={w} />;
    }
  };

  return (
    <div>
      <header className="px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6 lg:px-0 lg:pt-10 lg:pb-8">
        <p className="text-[0.72rem] font-semibold tracking-[0.12em] text-text-3 uppercase">{capitalize(formatDateKey(today))}</p>
        <h1 className="mt-2 text-[2rem] leading-[1.05] font-bold tracking-[-0.04em] text-text lg:text-[2.5rem]">
          {greeting()}
          <span className="text-text-2">{name}</span>
        </h1>
        <p className="mt-2 text-body text-text-2">Enfócate en la sesión de hoy. El resto ya está organizado.</p>
      </header>
      <div className="grid gap-4 px-4 lg:grid-cols-2 lg:items-start lg:px-0">
        {widgets.map((w) => (
          <div key={w} className={w === 'today' ? 'lg:col-span-2' : undefined}>
            {render(w)}
          </div>
        ))}
      </div>
      <StartWorkoutSheet open={startOpen} onClose={() => setStartOpen(false)} />
    </div>
  );
}

function TodayCard({ sessions, hasPlan, inProgressName, onStart }: { sessions: ScheduledSession[]; hasPlan: boolean; inProgressName?: string; onStart: () => void }) {
  const navigate = useNavigate();
  if (inProgressName) {
    return (
      <Card className="relative overflow-hidden border-accent/30 bg-surface p-5 lg:p-7">
        <div aria-hidden className="pointer-events-none absolute -top-20 right-0 size-72 rounded-full bg-[radial-gradient(circle_at_center,var(--accent-glow),transparent_68%)]" />
        <div className="relative">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-[0.72rem] font-bold tracking-[0.08em] text-accent uppercase">
              <span className="size-1.5 animate-pulse rounded-full bg-accent" />
              En curso
            </span>
          </div>
          <p className="mt-5 text-[0.72rem] font-semibold tracking-[0.12em] text-text-3 uppercase">Tu sesión</p>
          <h2 className="mt-2 text-[2rem] leading-[1.05] font-bold tracking-[-0.035em] text-text lg:text-[2.4rem]">{inProgressName}</h2>
          <p className="mt-3 max-w-md text-body text-text-2">Tus series están guardadas. Vuelve donde lo dejaste.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button size="lg" className="sm:min-w-[240px]" icon={<Play className="size-5 fill-current" />} onClick={() => navigate('/entrenamiento')}>
              Reanudar entrenamiento
            </Button>
            <p className="text-caption text-text-3">Sin perder nada.</p>
          </div>
        </div>
      </Card>
    );
  }

  const pending = sessions.filter((s) => s.status === 'planned');
  const done = sessions.filter((s) => s.status === 'completed');
  const main = pending[0];

  if (main) {
    return (
      <Card className="relative overflow-hidden border-accent/20 p-5 lg:p-7">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-[radial-gradient(circle_at_center,var(--accent-glow),transparent_68%)]" />
        <div aria-hidden className="pointer-events-none absolute right-6 bottom-0 hidden text-[10rem] leading-none font-black tracking-[-0.06em] text-text/[0.03] select-none lg:block">
          GO
        </div>
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">Hoy</Badge>
            {main.isDemo ? <Badge tone="outline">Ejemplo</Badge> : null}
            {pending.length > 1 ? <Badge>+{pending.length - 1} más</Badge> : null}
          </div>
          <p className="mt-5 text-[0.72rem] font-semibold tracking-[0.12em] text-text-3 uppercase">Sesión lista</p>
          <h2 className="mt-2 max-w-2xl text-[2rem] leading-[1.04] font-bold tracking-[-0.04em] text-text lg:text-[2.8rem]">{main.name}</h2>
          {main.groups.length ? <p className="mt-3 text-body text-text-2">{main.groups.map((g) => t.groups[g]).join(' · ')}</p> : null}
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-caption text-text-2">
            <span className="flex items-center gap-2">
              <Dumbbell className="size-4 text-accent" aria-hidden />
              {main.exercises.length ? `${main.exercises.length} ejercicios` : t.sessionKinds[main.kind]}
            </span>
            {main.estimatedMin ? (
              <span className="flex items-center gap-2">
                <Clock className="size-4 text-accent" aria-hidden />~{main.estimatedMin} min
              </span>
            ) : null}
          </div>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button size="lg" className="sm:min-w-[240px]" icon={<Play className="size-5 fill-current" />} onClick={() => navigate(`/entrenamiento?sesion=${main.id}`)}>
              Empezar entrenamiento
            </Button>
            <Button size="lg" variant="ghost" icon={<ChevronRight className="size-5" />} onClick={() => navigate(`/plan/sesion/${main.id}`)}>
              Ver sesión
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  if (done.length) {
    return (
      <Card className="p-5 lg:p-7">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-success-soft text-success ring-1 ring-success/15">
            <CheckCircle2 className="size-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[0.72rem] font-semibold tracking-[0.12em] text-text-3 uppercase">Hecho por hoy</p>
            <h2 className="mt-2 text-title font-bold tracking-[-0.02em] text-text">Entrenamiento completado</h2>
            <p className="mt-1 truncate text-body text-text-2">{done.map((s) => s.name).join(', ')}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {done[0]?.workoutId ? (
            <Button variant="secondary" onClick={() => navigate(`/historial/${done[0]!.workoutId}`)}>
              Ver resumen
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onStart}>
            Entrenar algo más
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="relative overflow-hidden p-5 lg:p-7">
      <div aria-hidden className="pointer-events-none absolute top-0 right-0 size-64 rounded-full bg-[radial-gradient(circle_at_center,var(--accent-glow),transparent_70%)]" />
      <div className="relative">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-surface-2 text-text-2 ring-1 ring-border/60">
            <Moon className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[0.72rem] font-semibold tracking-[0.12em] text-text-3 uppercase">{hasPlan ? 'Recuperación' : 'Sin plan'}</p>
            <h2 className="mt-1 text-title font-bold tracking-[-0.02em] text-text">{hasPlan ? 'Hoy toca descansar' : 'No hay nada planificado'}</h2>
          </div>
        </div>
        <p className="mt-4 max-w-lg text-body text-text-2">
          {hasPlan
            ? 'Descansar también suma. Si tienes energía, puedes hacer una sesión libre sin romper tu plan.'
            : 'Crea una sesión rápida o deja que el asistente te monte la semana.'}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button size="lg" variant={hasPlan ? 'secondary' : 'primary'} icon={<Play className="size-4" />} onClick={onStart}>
            Entrenamiento libre
          </Button>
          {!hasPlan ? (
            <Button size="lg" variant="secondary" icon={<WandSparkles className="size-4" />} onClick={() => navigate('/plan/asistente')}>
              Planificar mi semana
            </Button>
          ) : (
            <button type="button" onClick={() => navigate('/plan')} className="inline-flex items-center gap-1.5 px-1 text-caption font-semibold text-text-2 hover:text-text">
              Ver mi semana <ChevronRight className="size-4" />
            </button>
          )}
        </div>
        {!hasPlan ? (
          <button type="button" onClick={() => navigate(`/plan/editor?date=${todayKey()}`)} className="mt-4 inline-flex items-center gap-1.5 px-1 text-caption font-semibold text-text-3 hover:text-text-2">
            <CalendarPlus className="size-4" /> Crear sesión para hoy
          </button>
        ) : null}
      </div>
    </Card>
  );
}

function WeekCard({ weekStart, sessions }: { weekStart: string; sessions: ScheduledSession[] }) {
  const navigate = useNavigate();
  const active = sessions.filter((s) => ['planned', 'in_progress', 'completed'].includes(s.status));
  const done = active.filter((s) => s.status === 'completed').length;
  return (
    <Card className="p-4 lg:p-5">
      <CardHeader
        title="Tu semana"
        subtitle={active.length ? `${done} de ${active.length} sesiones completadas` : 'Sin sesiones planificadas'}
        action={
          <Link to="/plan" className="-mx-1 inline-flex min-h-10 items-center rounded-lg px-1 text-caption font-semibold text-accent">
            Ver plan
          </Link>
        }
      />
      {active.length ? <ProgressBar className="mt-4" value={done} max={active.length} tone={done === active.length ? 'success' : 'accent'} label="Sesiones completadas esta semana" /> : null}
      <div className="mt-4">
        <WeekStrip weekStart={weekStart} sessions={sessions} onSelect={() => navigate('/plan')} />
      </div>
    </Card>
  );
}

function StreakCard() {
  const streak = useStreak();
  const goals = useGoalProgress();
  if (!streak || !goals) return null;
  return (
    <Card className="p-4 lg:p-5">
      <div className="flex items-center gap-4">
        <ProgressRing value={streak.thisWeekActiveDays} max={streak.target} size={72} tone={streak.thisWeekActiveDays >= streak.target ? 'success' : 'accent'} label="Días activos esta semana">
          <span className="tabular text-headline font-bold text-text">
            {streak.thisWeekActiveDays}/{streak.target}
          </span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-caption font-semibold text-text-2">
            <Flame className="size-4 text-warning" aria-hidden /> Constancia semanal
          </p>
          <p className="tabular text-title font-bold text-text">
            {streak.current} {streak.current === 1 ? 'semana' : 'semanas'}
          </p>
          <p className="mt-0.5 text-caption text-text-3">Objetivo: {streak.target} días activos. Mejor racha: {streak.best}.</p>
        </div>
      </div>
      {goals.progress.length ? (
        <ul className="mt-4 space-y-3 border-t border-border/70 pt-4">
          {goals.progress.map((g) => (
            <li key={g.goal.id}>
              <div className="flex items-center justify-between text-caption">
                <span className="flex items-center gap-1.5 font-medium text-text">
                  <Target className="size-3.5 text-accent" aria-hidden /> {g.label}
                </span>
                <span className="tabular font-semibold text-text-2">
                  {g.current}/{g.target}
                </span>
              </div>
              <ProgressBar className="mt-1.5" value={g.current} max={g.target} tone={g.met ? 'success' : 'accent'} label={g.label} />
            </li>
          ))}
        </ul>
      ) : (
        <Link to="/perfil/objetivos" className="mt-2 inline-flex min-h-10 items-center text-caption font-semibold text-accent">
          Define objetivos semanales →
        </Link>
      )}
    </Card>
  );
}

function UpcomingCard({ sessions }: { sessions: ScheduledSession[] }) {
  return (
    <Card className="p-4 lg:p-5">
      <CardHeader title="Próximas sesiones" />
      {sessions.length ? (
        <ul className="mt-3 divide-y divide-border/70">
          {sessions.map((s) => (
            <li key={s.id}>
              <Link to={`/plan/sesion/${s.id}`} className="flex items-center gap-3 py-3 transition-colors hover:text-text">
                <span className="w-12 shrink-0 text-center">
                  <span className="block text-micro font-semibold text-text-3 uppercase">{formatDateKey(s.date, 'EEE')}</span>
                  <span className="tabular block text-headline font-bold text-text">{formatDateKey(s.date, 'd')}</span>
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
        <p className="mt-3 text-caption text-text-3">No hay más sesiones planificadas en los próximos días.</p>
      )}
    </Card>
  );
}

function SummaryCard() {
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
    <Card className="p-4 lg:p-5">
      <CardHeader
        title="Últimos 7 días"
        action={
          <Link to="/progreso" className="-mx-1 inline-flex min-h-10 items-center rounded-lg px-1 text-caption font-semibold text-accent">
            Ver progreso
          </Link>
        }
      />
      {summary.sessions === 0 ? (
        <p className="mt-3 text-caption text-text-3">Aún no hay entrenamientos registrados en los últimos 7 días.</p>
      ) : (
        <div className="mt-4 grid grid-cols-3 gap-3">
          <Metric size="sm" label="Sesiones" value={summary.sessions} />
          <Metric size="sm" label="Series" value={formatInt(summary.workingSets)} />
          <Metric size="sm" label="Volumen" value={summary.volumeKg ? formatVolume(summary.volumeKg, prefs.weightUnit) : '—'} />
        </div>
      )}
    </Card>
  );
}

function CoachCard() {
  const insights = useCoachInsights();
  if (!insights || insights.length === 0) return null;
  return (
    <section>
      <SectionTitle
        action={
          <Link to="/coach" className="-mx-1 inline-flex min-h-10 items-center rounded-lg px-1 text-caption font-semibold text-accent">
            Ver todo
          </Link>
        }
      >
        Coach
      </SectionTitle>
      <div className="space-y-2.5">
        {insights.slice(0, 2).map((i) => (
          <InsightCard key={i.id} insight={i} compact />
        ))}
      </div>
    </section>
  );
}
