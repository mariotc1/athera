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
import { LogoMark } from '@/ui/Logo';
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
      <header className="flex items-end justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-5 lg:px-0 lg:pt-8">
        <div className="min-w-0">
          <p className="text-caption font-semibold text-text-2">{capitalize(formatDateKey(today))}</p>
          <h1 className="mt-1 truncate text-display font-bold text-text">
            {greeting()}
            {name}
          </h1>
        </div>
        <LogoMark className="mb-1 size-9 lg:hidden" />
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
      <Card className="overflow-hidden border-accent/40 p-5">
        <Badge tone="accent" icon={<Play className="size-3 fill-current" />}>
          En curso
        </Badge>
        <h2 className="mt-3 text-title font-bold text-text">{inProgressName}</h2>
        <p className="mt-1 text-caption text-text-2">Tus series están guardadas. Continúa donde lo dejaste.</p>
        <Button size="lg" block className="mt-5" icon={<Play className="size-5 fill-current" />} onClick={() => navigate('/entrenamiento')}>
          Reanudar entrenamiento
        </Button>
      </Card>
    );
  }

  const pending = sessions.filter((s) => s.status === 'planned');
  const done = sessions.filter((s) => s.status === 'completed');
  const main = pending[0];

  if (main) {
    return (
      <Card className="relative overflow-hidden p-5">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-20 size-56 rounded-full bg-accent/10 blur-2xl" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">Hoy</Badge>
            {main.isDemo ? <Badge tone="outline">Ejemplo</Badge> : null}
            {pending.length > 1 ? <Badge>+{pending.length - 1} más</Badge> : null}
          </div>
          <h2 className="mt-3 text-[1.75rem] leading-tight font-bold tracking-[-0.03em] text-text">{main.name}</h2>
          {main.groups.length ? <p className="mt-1 text-body text-text-2">{main.groups.map((g) => t.groups[g]).join(' · ')}</p> : null}
          <div className="mt-4 flex gap-5 text-caption text-text-2">
            <span className="flex items-center gap-1.5">
              <Dumbbell className="size-4" aria-hidden />
              {main.exercises.length ? `${main.exercises.length} ejercicios` : t.sessionKinds[main.kind]}
            </span>
            {main.estimatedMin ? (
              <span className="flex items-center gap-1.5">
                <Clock className="size-4" aria-hidden />~{main.estimatedMin} min
              </span>
            ) : null}
          </div>
          <div className="mt-5 flex gap-2">
            <Button size="lg" className="flex-1 px-4 whitespace-nowrap" icon={<Play className="size-5 fill-current" />} onClick={() => navigate(`/entrenamiento?sesion=${main.id}`)}>
              Comenzar entrenamiento
            </Button>
            <Button size="lg" variant="secondary" className="w-14 px-0" aria-label="Ver sesión" onClick={() => navigate(`/plan/sesion/${main.id}`)}>
              <ChevronRight className="size-5" />
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  if (done.length) {
    return (
      <Card className="p-5">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="size-8 shrink-0 text-success" aria-hidden />
          <div className="min-w-0">
            <h2 className="text-headline font-bold text-text">Entrenamiento de hoy completado</h2>
            <p className="truncate text-caption text-text-2">{done.map((s) => s.name).join(', ')}</p>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          {done[0]?.workoutId ? (
            <Button variant="secondary" className="flex-1" onClick={() => navigate(`/historial/${done[0]!.workoutId}`)}>
              Ver resumen
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onStart}>
            Entrenar más
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-surface-2 text-text-2">
          <Moon className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className="text-headline font-bold text-text">{hasPlan ? 'Hoy es día de descanso' : 'Nada planificado para hoy'}</h2>
          <p className="text-caption text-text-2">{hasPlan ? 'Descansar también es parte del plan.' : 'Organiza tu semana o entrena libremente.'}</p>
        </div>
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-3">
        <Button variant={hasPlan ? 'secondary' : 'primary'} icon={<Play className="size-4" />} onClick={onStart}>
          Entrenamiento libre
        </Button>
        <Button variant="secondary" icon={<CalendarPlus className="size-4" />} onClick={() => navigate(`/plan/editor?date=${todayKey()}`)}>
          Crear sesión hoy
        </Button>
        <Button variant="secondary" icon={<WandSparkles className="size-4" />} onClick={() => navigate(hasPlan ? '/plan' : '/plan/asistente')}>
          {hasPlan ? 'Ver la semana' : 'Planificar la semana'}
        </Button>
      </div>
    </Card>
  );
}

function WeekCard({ weekStart, sessions }: { weekStart: string; sessions: ScheduledSession[] }) {
  const navigate = useNavigate();
  const active = sessions.filter((s) => ['planned', 'in_progress', 'completed'].includes(s.status));
  const done = active.filter((s) => s.status === 'completed').length;
  return (
    <Card className="p-4">
      <CardHeader
        title="Tu semana"
        subtitle={active.length ? `${done} de ${active.length} sesiones completadas` : 'Sin sesiones planificadas'}
        action={
          <Link to="/plan" className="text-caption font-semibold text-accent">
            Plan
          </Link>
        }
      />
      {active.length ? <ProgressBar className="mt-3" value={done} max={active.length} tone={done === active.length ? 'success' : 'accent'} label="Sesiones completadas esta semana" /> : null}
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
    <Card className="p-4">
      <div className="flex items-center gap-4">
        <ProgressRing value={streak.thisWeekActiveDays} max={streak.target} size={68} tone={streak.thisWeekActiveDays >= streak.target ? 'success' : 'accent'} label="Días activos esta semana">
          <span className="tabular text-headline font-bold text-text">
            {streak.thisWeekActiveDays}/{streak.target}
          </span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-caption font-semibold text-text-2">
            <Flame className="size-4 text-warning" aria-hidden /> Racha semanal
          </p>
          <p className="tabular text-title font-bold text-text">
            {streak.current} {streak.current === 1 ? 'semana' : 'semanas'}
          </p>
          <p className="text-caption text-text-3">Semanas seguidas con al menos {streak.target} días activos. Mejor: {streak.best}.</p>
        </div>
      </div>
      {goals.progress.length ? (
        <ul className="mt-4 space-y-2.5 border-t border-border pt-4">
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
        <Link to="/perfil/objetivos" className="mt-3 block text-caption font-semibold text-accent">
          Define objetivos semanales →
        </Link>
      )}
    </Card>
  );
}

function UpcomingCard({ sessions }: { sessions: ScheduledSession[] }) {
  return (
    <Card className="p-4">
      <CardHeader title="Próximas sesiones" />
      {sessions.length ? (
        <ul className="mt-3 divide-y divide-border">
          {sessions.map((s) => (
            <li key={s.id}>
              <Link to={`/plan/sesion/${s.id}`} className="flex items-center gap-3 py-2.5">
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
        <p className="mt-2 text-caption text-text-3">No hay más sesiones planificadas en los próximos días.</p>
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
    <Card className="p-4">
      <CardHeader
        title="Últimos 7 días"
        action={
          <Link to="/progreso" className="text-caption font-semibold text-accent">
            Progreso
          </Link>
        }
      />
      {summary.sessions === 0 ? (
        <p className="mt-2 text-caption text-text-3">Sin entrenamientos registrados en los últimos 7 días.</p>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-3">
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
          <Link to="/coach" className="text-caption font-semibold text-accent">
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
