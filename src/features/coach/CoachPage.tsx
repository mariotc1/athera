import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CalendarCheck, ChevronRight, CircleCheck, Sun, Target, TrendingUp, Wrench } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { improveAnswer, progressAnswer, topicOf, type AtlasTopic, type TopicAnswer } from '@/domain/atlasBrief';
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
import { useWeekSessions } from '@/features/planner/hooks/usePlanner';
import { useBodyStatus } from '@/features/anatomy/hooks/useBodyStatus';
import { useAtlasBrief } from '@/features/home/hooks/useHome';
import { useWeeklyReviewEntry } from './hooks/useWeeklyReview';
import { useCoachInsights, useTrainingData } from './hooks/useCoach';
import { InsightRow } from './InsightRow';

const SURFACE = 'overflow-hidden rounded-[24px] border border-border bg-surface/70';
/** Observaciones visibles antes de «Ver más»: lo importante primero, sin listas largas. */
const ROWS_PREVIEW = 4;

const TOPICS: { key: AtlasTopic; label: string; icon: typeof Sun; hint: string }[] = [
  { key: 'today', label: '¿Qué hago hoy?', icon: Sun, hint: 'Qué toca, qué superar y qué músculo sigue cargado.' },
  { key: 'progress', label: '¿Cómo voy?', icon: TrendingUp, hint: 'Si subes peso o repeticiones en lo comparable.' },
  { key: 'improve', label: '¿Qué mejoro?', icon: Wrench, hint: 'Grupos olvidados, exceso de volumen o constancia.' },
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

  if (!insights || !data || !prefs || !brief) return <PageSkeleton />;
  const hasData = data.workouts.some((w) => w.status === 'completed');
  const fresh = !!reviewEntry && reviewEntry.state !== 'hidden';
  const days = new Set(data.workouts.filter((w) => w.status === 'completed' && w.date >= weekStart && w.date <= today).map((w) => w.date)).size;
  const byTopic = (k: AtlasTopic) => insights.filter((i) => topicOf(i) === k);
  const answers: Record<AtlasTopic, TopicAnswer> = {
    today: { mood: brief.mood, title: brief.text, body: '' },
    progress: progressAnswer(insights, { days, target: prefs.weeklyActiveTarget }),
    improve: improveAnswer(insights),
  };
  const answer: TopicAnswer = hasData ? answers[topic] : { mood: 'idle', title: 'Aún no te conozco', body: 'Registra tu primer entreno y te responderé a estas tres preguntas con tus datos.' };
  const nextSession = todaySessions?.find((s) => s.status === 'planned') ?? upcoming[0];

  return (
    <div className="relative">
      <HeroGlow height={320} />
      <div className="relative pb-6">
        <PageHeader
          title={MASCOT_NAME}
          actions={
            <div className="flex items-center gap-3">
              {hasData ? (
                <Link
                  to={fresh ? `/semana?semana=${reviewEntry!.weekStart}` : '/semana'}
                  aria-label="Tu resumen semanal"
                  className={cn('relative flex h-9 items-center gap-1.5 rounded-full px-3 text-caption font-semibold active:opacity-80', fresh ? 'bg-accent text-accent-text' : 'border border-border bg-surface/70 text-text')}
                >
                  <CalendarCheck className={cn('size-4', !fresh && 'text-accent')} aria-hidden />
                  Tu semana
                  {fresh ? <span className="text-micro font-bold opacity-80">· {reviewEntry!.state === 'updated' ? 'nuevo dato' : 'nuevo'}</span> : null}
                </Link>
              ) : null}
              <InfoTip title={`Cómo funciona ${MASCOT_NAME}`}>
                <p>{MASCOT_NAME} aplica reglas explícitas sobre tus entrenamientos guardados: frecuencia, volumen, proximidad al fallo, energía registrada, récords y sesiones saltadas.</p>
                <p>No usa servicios externos ni inteligencia artificial, y cada observación muestra los datos en los que se basa.</p>
                <p>Las estimaciones de recuperación son orientativas: ATHÉRA no puede saber si un músculo está fisiológicamente recuperado.</p>
              </InfoTip>
            </div>
          }
        />
        <div className="space-y-4 px-5 lg:max-w-2xl lg:px-0">
          {hasData ? (
            <div role="tablist" aria-label={`Pregúntale a ${MASCOT_NAME}`} className="grid grid-cols-3 gap-1 rounded-full border border-border bg-surface/70 p-1">
              {TOPICS.map((tp) => {
                const active = tp.key === topic;
                const flag = tp.key === 'improve' && byTopic('improve').some((i) => i.severity === 'warning');
                return (
                  <button
                    key={tp.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTopic(tp.key)}
                    className={cn('relative h-10 rounded-full px-1 text-caption font-semibold transition-colors', active ? 'text-accent-text' : 'text-text-2')}
                  >
                    {active ? <motion.span layoutId="atlas-topic" className="absolute inset-0 rounded-full bg-accent" transition={{ type: 'spring', stiffness: 520, damping: 40 }} /> : null}
                    <span className="relative">{tp.label}</span>
                    {flag ? <span className={cn('absolute top-1.5 right-2 size-1.5 rounded-full', active ? 'bg-accent-text' : 'bg-warning')} aria-label="Con avisos" /> : null}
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
                      <span className="block font-semibold text-text">{tp.label}</span>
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
                </>
              ) : topic === 'progress' ? (
                <>
                  <InsightList insights={byTopic('progress')} />
                  <Link to="/progreso/ejercicios" className="flex min-h-11 items-center justify-center gap-1 text-caption font-semibold text-accent">
                    Ver todos tus ejercicios <ChevronRight className="size-3.5" aria-hidden />
                  </Link>
                </>
              ) : byTopic('improve').length ? (
                <InsightList insights={byTopic('improve')} />
              ) : (
                <Checked />
              )}
            </motion.div>
          )}
        </div>
      </div>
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

/** Tu cuerpo en una línea: qué se recupera y cuándo estará listo; el mapa completo vive en Progreso. */
function BodyCard() {
  const status = useBodyStatus();
  if (!status) return null;
  const recovering = recoveringMuscles(status);
  const now = new Date();
  return (
    <Link to="/progreso" className={cn(SURFACE, 'block px-4 py-3.5 active:bg-surface-2')}>
      <span className="flex items-center gap-2">
        <span className="min-w-0 flex-1 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Tu cuerpo</span>
        <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
      </span>
      {recovering.length ? (
        <span className="mt-2 flex flex-wrap gap-1.5">
          {recovering.slice(0, 4).map((r) => (
            <span key={r.muscle} className="flex h-7 items-center rounded-full bg-warning-soft px-2.5 text-caption text-text">
              {t.muscles[r.muscle]}
              <span className="ml-1 text-text-2">· {readyWhen(r.readyAt!, now)}</span>
            </span>
          ))}
          {recovering.length > 4 ? <span className="flex h-7 items-center px-1 text-caption text-text-3">+{recovering.length - 4}</span> : null}
        </span>
      ) : (
        <span className="mt-1 block font-semibold text-text">Todo listo para entrenar</span>
      )}
    </Link>
  );
}
