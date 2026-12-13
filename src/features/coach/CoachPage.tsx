import { useMemo, useState } from 'react';
import { Activity, CalendarCheck, ChevronRight, PersonStanding, Scale, Target, TrendingUp } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { coachHeadline } from '@/domain/atlasBrief';
import { readyWhen, recoveringMuscles } from '@/domain/bodyStatus';
import { todayKey, weekStartOf } from '@/domain/dates';
import { loadIncrementKg, nextTargets, TARGET_HINT } from '@/domain/nextTargets';
import { formatWeight } from '@/lib/format';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useWeekSessions } from '@/features/planner/hooks/usePlanner';
import { useWeeklyReviewEntry } from './hooks/useWeeklyReview';
import type { InsightCategory } from '@/domain/coach';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { Button, HeroGlow, InfoTip, PageHeader, PageSkeleton } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { useBodyStatus } from '@/features/anatomy/hooks/useBodyStatus';
import { useCoachInsights, useTrainingData } from './hooks/useCoach';
import { InsightCard } from './InsightCard';

type Filter = 'all' | 'warning' | InsightCategory;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Todo' },
  { key: 'warning', label: 'Avisos' },
  { key: 'progression', label: 'Progresión' },
  { key: 'recovery', label: 'Recuperación' },
  { key: 'balance', label: 'Equilibrio' },
  { key: 'frequency', label: 'Frecuencia' },
  { key: 'consistency', label: 'Constancia' },
];

/** Lo que analizará el coach, para quien aún no tiene datos. */
const TOPICS = [
  { icon: TrendingUp, title: 'Progresión', body: 'Si subes peso o repeticiones en lo comparable.' },
  { icon: Activity, title: 'Recuperación', body: 'Cuánto descansa cada músculo entre sesiones.' },
  { icon: Scale, title: 'Equilibrio', body: 'Grupos olvidados o con exceso de volumen.' },
  { icon: CalendarCheck, title: 'Constancia', body: 'Tu frecuencia frente a tu objetivo semanal.' },
];

export default function CoachPage() {
  const insights = useCoachInsights();
  const data = useTrainingData();
  const navigate = useNavigate();
  const reviewEntry = useWeeklyReviewEntry();
  const fresh = !!reviewEntry && reviewEntry.state !== 'hidden';
  const [filter, setFilter] = useState<Filter>('all');

  if (!insights || !data) return <PageSkeleton />;
  const hasData = data.workouts.some((w) => w.status === 'completed');
  const headline = coachHeadline(insights, hasData);
  const counts = (f: Filter) => (f === 'all' ? insights.length : f === 'warning' ? insights.filter((i) => i.severity === 'warning').length : insights.filter((i) => i.category === f).length);
  const visible = insights.filter((i) => (filter === 'all' ? true : filter === 'warning' ? i.severity === 'warning' : i.category === filter));

  return (
    <div className="relative">
      <HeroGlow height={400} />
      <div className="relative">
        <PageHeader
          title="Coach"
          actions={
            <InfoTip title="Cómo funciona el coach">
              <p>{MASCOT_NAME} aplica reglas explícitas sobre tus entrenamientos guardados: frecuencia, volumen, proximidad al fallo, energía registrada, récords y sesiones saltadas.</p>
              <p>No usa servicios externos ni inteligencia artificial, y cada observación muestra los datos en los que se basa.</p>
              <p>Las estimaciones de recuperación son orientativas: ATHÉRA no puede saber si un músculo está fisiológicamente recuperado.</p>
            </InfoTip>
          }
        />
        <div className="space-y-6 px-5 lg:px-0">
          <section aria-label={`Resumen de ${MASCOT_NAME}`} className="flex items-center gap-4">
            <Mascot mood={headline.mood} className="size-20" />
            <div className="min-w-0">
              <p className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{MASCOT_NAME} · analizado en tu móvil</p>
              <h2 className="mt-1 text-[1.5rem] leading-[1.1] font-bold tracking-[-0.03em] text-balance text-text">{headline.title}</h2>
              <p className="mt-1 text-caption text-text-2">{headline.body}</p>
            </div>
          </section>

          {hasData ? (
            <Link
              to={fresh ? `/semana?semana=${reviewEntry!.weekStart}` : '/semana'}
              className={cn('flex min-h-14 items-center gap-3 rounded-[20px] border px-4 active:bg-surface-2', fresh ? 'border-accent/35 bg-accent-soft' : 'border-border bg-surface/70')}
            >
              <CalendarCheck className="size-5 shrink-0 text-accent" aria-hidden />
              <span className="min-w-0 flex-1 font-semibold text-text">Tu resumen semanal</span>
              {fresh ? (
                <span className="rounded-full bg-accent px-2 py-0.5 text-micro font-bold text-accent-text">{reviewEntry!.state === 'updated' ? 'Actualizado' : 'Nuevo'}</span>
              ) : null}
              <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
            </Link>
          ) : null}

          {!hasData ? (
            <>
              <ul className="grid grid-cols-2 gap-3">
                {TOPICS.map((topic) => (
                  <li key={topic.title} className="rounded-[24px] border border-border bg-surface/70 p-4">
                    <topic.icon className="size-5 text-accent" aria-hidden />
                    <p className="mt-3 font-semibold text-text">{topic.title}</p>
                    <p className="mt-0.5 text-caption text-text-2">{topic.body}</p>
                  </li>
                ))}
              </ul>
              <Button size="lg" block onClick={() => navigate('/plan')}>
                Ir a mi plan
              </Button>
            </>
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
              <div className="space-y-4">
                {insights.length ? <h2 className="px-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Observaciones</h2> : null}
                {insights.length ? (
                  <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0" role="tablist" aria-label="Filtrar observaciones">
                    {FILTERS.filter((f) => f.key === 'all' || counts(f.key) > 0).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        role="tab"
                        aria-selected={filter === f.key}
                        onClick={() => setFilter(f.key)}
                        className={cn(
                          'flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-caption font-semibold transition-colors',
                          filter === f.key ? 'bg-text text-bg' : 'border border-border bg-surface/70 text-text-2',
                        )}
                      >
                        {f.label}
                        <span className="tabular opacity-60">{counts(f.key)}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
                <div className="space-y-2.5">
                  {visible.map((i) => (
                    <InsightCard key={i.id} insight={i} />
                  ))}
                </div>
                <NextTargetsCard />
              </div>

              <aside className="order-first lg:sticky lg:top-8 lg:order-none">
                <BodyTodayCard />
              </aside>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Resumen del cuerpo: quién se recupera y cuándo estará listo; el detalle vive en Progreso. */
function BodyTodayCard() {
  const status = useBodyStatus();
  if (!status) return null;
  const recovering = recoveringMuscles(status);
  const now = new Date();
  return (
    <Link to="/progreso" className="block rounded-[24px] border border-border bg-surface/70 p-4 active:bg-surface-2">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <PersonStanding className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Tu cuerpo hoy</span>
          <span className="block font-semibold text-text">{recovering.length ? `${recovering.length} ${recovering.length === 1 ? 'músculo se recupera' : 'músculos se recuperan'}` : 'Todo listo para entrenar'}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
      </div>
      {recovering.length ? (
        <ul className="mt-3 space-y-1.5 text-caption">
          {recovering.slice(0, 3).map((r) => (
            <li key={r.muscle} className="flex justify-between gap-3">
              <span className="truncate text-text">{t.muscles[r.muscle]}</span>
              <span className="shrink-0 text-text-2">listo {readyWhen(r.readyAt!, now)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </Link>
  );
}

/**
 * Qué intentar la próxima vez en cada ejercicio reciente (doble progresión). Primero los de tu
 * próxima sesión planificada. Complementa a Progreso, que muestra lo ya conseguido.
 */
function NextTargetsCard() {
  const data = useTrainingData();
  const prefs = usePreferences();
  const today = todayKey();
  const sessions = useWeekSessions(weekStartOf(today));
  const targets = useMemo(() => {
    if (!data || !prefs) return undefined;
    const next = sessions?.filter((s) => s.status === 'planned' && s.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
    return nextTargets(data, {
      today,
      priority: next?.exercises.map((e) => e.exerciseId),
      limit: 4,
      increment: (we, w) => loadIncrementKg(we.snapshot, w, prefs.weightUnit),
    });
  }, [data, prefs, sessions, today]);
  if (!targets?.length || !prefs) return null;
  const unit = prefs.weightUnit;
  const show = (v: { weightKg: number | null; reps: number }) => (v.weightKg !== null ? `${formatWeight(v.weightKg, unit)} × ${v.reps}` : `${v.reps} reps`);
  return (
    <section aria-label="Tu próximo objetivo" className="rounded-[24px] border border-border bg-surface/70">
      <div className="flex items-center gap-3 px-4 pt-4 pb-2">
        <span className="flex size-10 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Target className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Tu próximo objetivo</span>
          <span className="block font-semibold text-text">Lo que toca superar</span>
        </span>
        <InfoTip title="Cómo se calcula">
          <p>Doble progresión: primero sumas repeticiones con el mismo peso; cuando llegas al techo de tu rango (o a 12 si no hay rango), subes la carga y vuelves al principio del rango.</p>
          <p>Sale de tu mejor serie del último entreno de cada ejercicio. Es una referencia: si no te sale con buena técnica, repite el peso.</p>
        </InfoTip>
      </div>
      <ul className="divide-y divide-border/70 pb-1">
        {targets.map((tg) => (
          <li key={tg.exerciseId}>
            <Link to={`/progreso/ejercicio/${tg.exerciseId}`} className="flex items-center gap-3 px-4 py-2.5 active:bg-surface-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-text">{tg.name}</span>
                <span className="block truncate text-caption text-text-3 tabular">
                  Última {show(tg.last)}
                  {tg.flatSessions >= 2 ? ` · ${tg.flatSessions + 1} sesiones igual` : ''}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-bold text-accent tabular">{show(tg.next)}</span>
                <span className="block text-micro text-text-3">{TARGET_HINT[tg.reason]}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
