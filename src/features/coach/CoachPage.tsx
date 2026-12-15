import { useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CalendarCheck, ChevronRight, CircleCheck, Dumbbell, PersonStanding, SearchCheck, ShieldCheck, Sun, Target, TrendingUp, Wrench } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { IMPROVE_MIN_WORKOUTS, improveAnswer, progressAnswer, topicOf, type AtlasTopic, type TopicAnswer } from '@/domain/atlasBrief';
import { readyWhen, recoveringMuscles } from '@/domain/bodyStatus';
import { addDaysKey, todayKey, weekStartOf } from '@/domain/dates';
import { loadIncrementKg, nextTargets, TARGET_HINT } from '@/domain/nextTargets';
import type { Insight } from '@/domain/coach';
import type { ScheduledSession } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDateKey, formatWeight } from '@/lib/format';
import { Button, HeroGlow, InfoTip, PageHeader, PageSkeleton } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useActivePlan, useWeekSessions } from '@/features/planner/hooks/usePlanner';
import { StartWorkoutSheet } from '@/features/workout/components/StartWorkoutSheet';
import { useBodyStatus } from '@/features/anatomy/hooks/useBodyStatus';
import { useAtlasBrief } from '@/features/home/hooks/useHome';
import { useWeeklyReviewEntry } from './hooks/useWeeklyReview';
import { useCoachInsights, useTrainingData } from './hooks/useCoach';
import { InsightRow } from './InsightRow';

const SURFACE = 'overflow-hidden rounded-[24px] border border-border bg-surface/70';
/** Observaciones visibles antes de «Ver más»: lo importante primero, sin listas largas. */
const ROWS_PREVIEW = 4;

/** `label`, corto para que las tres tarjetas midan lo mismo; `question`, la pregunta completa. */
const TOPICS: { key: AtlasTopic; label: string; question: string; icon: typeof Sun; hint: string }[] = [
  { key: 'today', label: 'Hoy', question: '¿Qué hago hoy?', icon: Sun, hint: 'Qué toca, qué superar y qué músculo sigue cargado.' },
  { key: 'progress', label: 'Cómo voy', question: '¿Cómo voy?', icon: TrendingUp, hint: 'Si subes peso o repeticiones en lo comparable.' },
  { key: 'improve', label: 'Qué mejoro', question: '¿Qué mejoro?', icon: Wrench, hint: 'Grupos olvidados, exceso de volumen o constancia.' },
];

/**
 * Atlas: tres preguntas y una respuesta cada vez, en lugar de una lista de observaciones. La
 * respuesta sale en su bocadillo y, debajo, solo lo que la respalda; cada observación se
 * despliega para ver los datos. Todo sale de reglas sobre tus entrenos guardados.
 */
export default function CoachPage() {
  const insights = useCoachInsights();
  const data = useTrainingData();
  const prefs = usePreferences();
  const navigate = useNavigate();
  const reviewEntry = useWeeklyReviewEntry();
  const reduce = useReducedMotion();
  const today = todayKey();
  const weekStart = weekStartOf(today);
  const sessions = useWeekSessions(weekStart);
  const nextWeek = useWeekSessions(addDaysKey(weekStart, 7));
  const todaySessions = useMemo(() => sessions?.filter((s) => s.date === today), [sessions, today]);
  const upcoming = useMemo(
    () => [...(sessions ?? []), ...(nextWeek ?? [])].filter((s) => s.date > today && s.status === 'planned').sort((a, b) => a.date.localeCompare(b.date)),
    [sessions, nextWeek, today],
  );
  const brief = useAtlasBrief(prefs, todaySessions, upcoming[0]);
  const [topic, setTopic] = useState<AtlasTopic>('today');
  const [startOpen, setStartOpen] = useState(false);
  const plan = useActivePlan();

  if (!insights || !data || !prefs || !brief) return <PageSkeleton />;
  const completedCount = data.workouts.filter((w) => w.status === 'completed').length;
  const hasData = completedCount > 0;
  const hasPlan = !!plan?.plan && plan.templates.length > 0;
  const fresh = !!reviewEntry && reviewEntry.state !== 'hidden';
  const days = new Set(data.workouts.filter((w) => w.status === 'completed' && w.date >= weekStart && w.date <= today).map((w) => w.date)).size;
  const byTopic = (k: AtlasTopic) => insights.filter((i) => topicOf(i) === k);
  const answers: Record<AtlasTopic, TopicAnswer> = {
    today: { mood: brief.mood, title: brief.text, body: '' },
    progress: progressAnswer(insights, { days, target: prefs.weeklyActiveTarget }),
    improve: improveAnswer(insights, completedCount),
  };
  const answer: TopicAnswer = hasData ? answers[topic] : { mood: 'idle', title: 'Aún no te conozco', body: 'Registra tu primer entreno y te responderé a estas tres preguntas con tus datos.' };
  const todaySession = todaySessions?.find((s) => s.status === 'planned');
  const nextSession = todaySession ?? upcoming[0];
  const upCount = byTopic('progress').filter((i) => i.severity === 'positive').length;
  const improveCount = byTopic('improve').length;
  const subs: Record<AtlasTopic, string> = {
    today: todaySession ? todaySession.name : data.workouts.some((w) => w.status === 'completed' && w.date === today) ? 'Hecho' : 'Descanso',
    progress: upCount ? `${upCount} a más` : byTopic('progress').length ? 'Estable' : 'Pronto',
    improve: improveCount ? `${improveCount} ${improveCount === 1 ? 'ajuste' : 'ajustes'}` : completedCount < IMPROVE_MIN_WORKOUTS ? 'Pronto' : 'Todo en orden',
  };

  // La llamada a entrenar: con plan, empezar un entreno; sin plan, crearlo.
  const goTrain = (variant: 'primary' | 'secondary') =>
    hasPlan ? (
      <Button block variant={variant} onClick={() => setStartOpen(true)}>
        Entrenar ahora
      </Button>
    ) : (
      <Button block variant={variant} onClick={() => navigate('/plan')}>
        Crear mi plan semanal
      </Button>
    );

  return (
    <div className="relative">
      <HeroGlow height={320} />
      <div className="relative pb-6">
        <PageHeader
          title={MASCOT_NAME}
          actions={
            // Bajadas a la altura de las letras del título (la línea de «Atlas» es más alta que su texto).
            <div className="flex translate-y-1 items-center gap-3">
              {hasData ? (
                <Link
                  to={fresh ? `/semana?semana=${reviewEntry!.weekStart}` : '/semana'}
                  className={cn('relative flex h-9 items-center gap-1.5 rounded-full px-3.5 text-caption font-semibold active:opacity-80', fresh ? 'bg-accent text-accent-text' : 'border border-border bg-surface-2 text-text')}
                >
                  <CalendarCheck className={cn('size-4', !fresh && 'text-accent')} aria-hidden />
                  Tu resumen semanal
                  {fresh ? <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-text ring-2 ring-bg" aria-label="nuevo" /> : null}
                </Link>
              ) : null}
              <InfoTip title={`Cómo piensa ${MASCOT_NAME}`} label={`Cómo piensa ${MASCOT_NAME}`}>
                <HowAtlasThinks />
              </InfoTip>
            </div>
          }
        />
        <div className="space-y-4 px-5 lg:max-w-2xl lg:px-0">
          {hasData ? (
            <div role="tablist" aria-label={`Pregúntale a ${MASCOT_NAME}`} className="grid grid-cols-3 gap-2">
              {TOPICS.map((tp) => {
                const active = tp.key === topic;
                const alert = tp.key === 'improve' && improveCount > 0;
                return (
                  <button
                    key={tp.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`${tp.question} ${subs[tp.key]}`}
                    onClick={() => setTopic(tp.key)}
                    className={cn('relative rounded-[18px] px-3 py-2.5 text-left transition-colors active:scale-[0.98]', active ? 'text-accent-text' : 'border border-border bg-surface/70 text-text')}
                  >
                    {active ? <motion.span layoutId="atlas-topic" className="absolute inset-0 rounded-[18px] bg-accent shadow-[0_8px_24px_-10px_var(--accent-glow)]" transition={{ type: 'spring', stiffness: 520, damping: 40 }} /> : null}
                    <span className="relative block truncate text-[0.875rem] leading-tight font-bold">{tp.label}</span>
                    <span className={cn('relative mt-1 flex items-center gap-1 text-micro font-semibold', active ? 'opacity-75' : alert ? 'text-warning' : 'text-text-3')}>
                      <tp.icon className={cn('size-3.5 shrink-0', !active && !alert && 'text-accent')} aria-hidden />
                      <span className="truncate">{subs[tp.key]}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* La respuesta de Atlas, en su bocadillo */}
          <section aria-label={`Respuesta de ${MASCOT_NAME}`} className="flex items-end gap-3">
            <Mascot mood={answer.mood} className="size-16" />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={hasData ? topic : 'empty'}
                initial={reduce ? false : { opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                aria-live="polite"
                className="min-w-0 flex-1 origin-bottom-left rounded-[22px] rounded-bl-[6px] bg-surface-2 px-4 py-3"
              >
                <h2 className={cn('leading-[1.2] font-bold tracking-[-0.02em] text-balance text-text', answer.title.length > 60 ? 'text-body' : 'text-[1.25rem]')}>{answer.title}</h2>
                {answer.body ? <p className="mt-1 text-caption text-text-2">{answer.body}</p> : null}
              </motion.div>
            </AnimatePresence>
          </section>

          {!hasData ? (
            <>
              <ul className={cn(SURFACE, 'divide-y divide-border/70')}>
                {TOPICS.map((tp) => (
                  <li key={tp.key} className="flex items-center gap-3 px-4 py-3">
                    <tp.icon className="size-5 shrink-0 text-accent" aria-hidden />
                    <span className="min-w-0">
                      <span className="block font-semibold text-text">{tp.question}</span>
                      <span className="block text-caption text-text-2">{tp.hint}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <Button size="lg" block onClick={() => navigate('/plan')}>
                Ir a mi plan
              </Button>
            </>
          ) : (
            <motion.div key={topic} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2, delay: 0.05 }} className="space-y-4">
              {topic === 'today' ? (
                <>
                  <InsightList insights={byTopic('today')} />
                  <TargetsCard session={nextSession} today={today} />
                  <BodyCard />
                  {!todaySession && subs.today !== 'Hecho' ? goTrain('secondary') : null}
                </>
              ) : topic === 'progress' ? (
                <>
                  <InsightList insights={byTopic('progress')} />
                  {/* Para comparar hace falta repetir ejercicios: la llamada es entrenar, sin cuenta atrás que no sería exacta. */}
                  {!byTopic('progress').length ? goTrain('primary') : null}
                  <Link to="/progreso/ejercicios" className="flex min-h-11 items-center justify-center gap-1 text-caption font-semibold text-accent">
                    Ver todos tus ejercicios <ChevronRight className="size-3.5" aria-hidden />
                  </Link>
                </>
              ) : byTopic('improve').length ? (
                <InsightList insights={byTopic('improve')} />
              ) : completedCount >= IMPROVE_MIN_WORKOUTS ? (
                <Checked />
              ) : (
                <EarlyCard done={completedCount} goal={IMPROVE_MIN_WORKOUTS} what="para revisar tu equilibrio" action={goTrain('primary')} />
              )}
            </motion.div>
          )}
        </div>
      </div>
      <StartWorkoutSheet open={startOpen} onClose={() => setStartOpen(false)} />
    </div>
  );
}

/** Observaciones en una lista que se despliega de una en una; si son muchas, «Ver más». */
function InsightList({ insights }: { insights: Insight[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  if (!insights.length) return null;
  const shown = all ? insights : insights.slice(0, ROWS_PREVIEW);
  return (
    <div className={cn(SURFACE, 'divide-y divide-border/70')}>
      {shown.map((i) => (
        <InsightRow key={i.id} insight={i} open={open === i.id} onToggle={() => setOpen(open === i.id ? null : i.id)} />
      ))}
      {insights.length > ROWS_PREVIEW ? (
        <button type="button" onClick={() => setAll(!all)} className="min-h-11 w-full px-4 text-left text-caption font-semibold text-accent">
          {all ? 'Ver menos' : `Ver ${insights.length - ROWS_PREVIEW} más`}
        </button>
      ) : null}
    </div>
  );
}

/** Pocos datos aún: cuántos entrenos faltan para que Atlas opine, en una barra por tramos, y a entrenar. */
function EarlyCard({ done, goal, what, action }: { done: number; goal: number; what: string; action: ReactNode }) {
  const left = Math.max(0, goal - done);
  return (
    <section aria-label="Lo que falta" className={cn(SURFACE, 'space-y-3 p-4')}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold text-text">
          {left === 1 ? 'Te falta 1 entreno' : `Te faltan ${left} entrenos`} <span className="font-normal text-text-2">{what}</span>
        </p>
        <span className="shrink-0 text-caption font-bold text-accent tabular">
          {Math.min(done, goal)}/{goal}
        </span>
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {Array.from({ length: goal }, (_, i) => (
          <span key={i} className={cn('h-1.5 flex-1 rounded-full', i < done ? 'bg-accent' : 'bg-surface-2')} />
        ))}
      </div>
      {action}
    </section>
  );
}

/** Cuando no hay nada que mejorar: lo que se ha revisado, para que «nada» también informe. */
function Checked() {
  return (
    <ul className="flex flex-wrap justify-center gap-2" aria-label="Revisado">
      {['Frecuencia', 'Recuperación', 'Equilibrio', 'Constancia'].map((x) => (
        <li key={x} className="flex h-8 items-center gap-1.5 rounded-full bg-success-soft px-3 text-caption font-semibold text-success">
          <CircleCheck className="size-3.5" aria-hidden />
          {x}
        </li>
      ))}
    </ul>
  );
}

/**
 * Qué superar en la próxima sesión (doble progresión), con lo que hiciste la última vez. Si esa
 * sesión aún no tiene historial, lo que toca en tus ejercicios recientes.
 */
function TargetsCard({ session, today }: { session: ScheduledSession | undefined; today: string }) {
  const data = useTrainingData();
  const prefs = usePreferences();
  const targets = useMemo(() => {
    if (!data || !prefs) return undefined;
    const all = nextTargets(data, { today, priority: session?.exercises.map((e) => e.exerciseId), limit: 12, increment: (we, w) => loadIncrementKg(we.snapshot, w, prefs.weightUnit) });
    const ids = new Set(session?.exercises.map((e) => e.exerciseId));
    const forSession = all.filter((x) => ids.has(x.exerciseId));
    return { list: (forSession.length ? forSession : all).slice(0, 3), forSession: forSession.length > 0 };
  }, [data, prefs, session, today]);
  if (!targets?.list.length || !prefs) return null;
  const unit = prefs.weightUnit;
  const show = (v: { weightKg: number | null; reps: number }) => (v.weightKg !== null ? `${formatWeight(v.weightKg, unit)} × ${v.reps}` : `${v.reps} reps`);
  const when = session && targets.forSession ? (session.date === today ? 'hoy' : formatDateKey(session.date, 'EEEE')) : null;
  return (
    <section aria-label="Lo que toca superar" className={SURFACE}>
      <div className="flex items-center gap-2 px-4 pt-3.5 pb-1">
        <Target className="size-4 text-accent" aria-hidden />
        <h3 className="min-w-0 flex-1 truncate text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{when ? `${session!.name} · ${when}` : 'Lo que toca superar'}</h3>
        <InfoTip title="Cómo se calcula">
          <p>Doble progresión: primero sumas repeticiones con el mismo peso; cuando llegas al techo de tu rango (o a 12 si no hay rango), subes la carga y vuelves al principio del rango.</p>
          <p>Sale de tu mejor serie del último entreno de cada ejercicio. Es una referencia: si no te sale con buena técnica, repite el peso.</p>
        </InfoTip>
      </div>
      <ul className="divide-y divide-border/70">
        {targets.list.map((tg) => (
          <li key={tg.exerciseId}>
            <Link to={`/progreso/ejercicio/${tg.exerciseId}`} className="flex items-center gap-3 px-4 py-2.5 active:bg-surface-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-text">{tg.name}</span>
                <span className="block truncate text-caption text-text-3 tabular">Última {show(tg.last)}</span>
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

/** Cada músculo que se recupera: cuándo estará listo y una barra con lo que ya ha recuperado. */
function BodyCard() {
  const status = useBodyStatus();
  if (!status) return null;
  const recovering = recoveringMuscles(status);
  const now = new Date();
  return (
    <Link to="/progreso" aria-label="Tu cuerpo: ver el mapa" className={cn(SURFACE, 'block active:bg-surface-2')}>
      <span className="flex items-center gap-2 px-4 pt-3.5 pb-1">
        <PersonStanding className="size-4 text-accent" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">
          Tu cuerpo{recovering.length ? ` · ${recovering.length} ${recovering.length === 1 ? 'se recupera' : 'se recuperan'}` : ''}
        </span>
        <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
      </span>
      {recovering.length ? (
        <span className="block divide-y divide-border/70">
          {recovering.slice(0, 3).map((r) => {
            const done = r.windowHours ? Math.min(1, Math.max(0.04, (r.hoursSince ?? 0) / r.windowHours)) : 0;
            return (
              <span key={r.muscle} className="block px-4 py-2.5">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-semibold text-text">{t.muscles[r.muscle]}</span>
                  <span className="shrink-0 text-caption text-text-2">listo {readyWhen(r.readyAt!, now)}</span>
                </span>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round(done * 100)}%` }} />
                </span>
              </span>
            );
          })}
        </span>
      ) : (
        <span className="block px-4 pb-3.5 font-semibold text-text">Todo listo para entrenar</span>
      )}
    </Link>
  );
}

/** Qué hay detrás de Atlas, en cercano: de dónde salen sus respuestas y por qué fiarse de ellas. */
function HowAtlasThinks() {
  const points = [
    { icon: Dumbbell, title: 'Habla con tus datos', body: 'Cada serie, peso y repetición que apuntas. Te compara contigo, nunca con una media.' },
    { icon: Target, title: 'Con criterios de entrenador', body: 'Doble progresión para saber qué superar, descanso según el tamaño del músculo y lo duro que entrenaste, y equilibrio entre grupos semana a semana.' },
    { icon: SearchCheck, title: 'Siempre con pruebas', body: 'Toca cualquier observación y verás los números exactos en los que se basa.' },
    { icon: ShieldCheck, title: 'Se queda en tu móvil', body: 'Todo se calcula aquí. Tus entrenos no se envían a ningún sitio.' },
  ];
  return (
    <>
      <ul className="space-y-4">
        {points.map((p) => (
          <li key={p.title} className="flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <p.icon className="size-4.5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold text-text">{p.title}</span>
              <span className="block text-caption text-text-2">{p.body}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-caption text-text-3">Cuanto más entrenas, más afina. La recuperación es una estimación: si tu cuerpo te dice otra cosa, hazle caso.</p>
    </>
  );
}
