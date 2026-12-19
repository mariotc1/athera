import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight, Minus, Share, Target } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { todayKey } from '@/domain/dates';
import { loadIncrementKg, nextTargets } from '@/domain/nextTargets';
import { groupsFromSnapshots } from '@/domain/planning';
import type { PersonalRecord, WeightUnit } from '@/domain/types';
import { workoutTotals } from '@/domain/workoutMetrics';
import { summaryVerdict, type SummaryVerdict } from '@/domain/workoutSummary';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { capitalize, formatDateKey, formatDurationShort, formatInt, formatVolume, formatWeight } from '@/lib/format';
import { workoutService } from '@/services/workoutService';
import { Button, EmptyState, HeroGlow, IconButton, PageSkeleton } from '@/ui';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useTrainingData } from '@/features/coach/hooks/useCoach';
import { useWorkoutBundle, useWorkoutRecords } from './hooks/useWorkout';
import { RecordList } from './components/RecordList';
import { PlanChangesPrompt } from './components/PlanChangesPrompt';
import { StreakCelebration } from './components/StreakCelebration';
import { MedalUnlock } from './components/MedalUnlock';
import { recordValue } from './recordText';
import { ShareSheet } from '@/features/share/ShareSheet';
import { workoutCard, workoutPhotoGym } from '@/features/share/cards';
import { useShareRings, useShareStats } from '@/features/share/useShareStats';
import { weekStartOf } from '@/domain/dates';

const SURFACE = 'rounded-[24px] border border-border bg-surface/70';

/** Lo que dice Atlas, en una frase y sin culpabilizar. */
function verdictText(v: SummaryVerdict, records: PersonalRecord[], unit: WeightUnit): { title: string; body: string } {
  switch (v.kind) {
    case 'records': {
      const r = records[0]!;
      return { title: v.count === 1 ? '¡Nuevo récord!' : `¡${v.count} récords nuevos!`, body: `${r.exerciseName}: ${recordValue(r, unit)}. Lo has superado con datos, no con sensaciones.` };
    }
    case 'more':
      return { title: `Un ${v.pct} % más que la última vez`, body: 'Has movido más carga que en tu sesión anterior equivalente. Así se progresa.' };
    case 'less':
      return { title: 'Sesión hecha', body: `Hoy un ${v.pct} % menos de volumen que la última vez. Los días flojos también suman: lo importante es venir.` };
    case 'same':
      return { title: 'Al mismo nivel', body: 'Igual que tu sesión anterior. Consolidar también es progresar; la próxima, a por una repetición más.' };
    case 'first':
      return { title: 'Primera referencia', body: 'Es la primera vez con esta sesión: ya tienes tus números para superarlos la próxima.' };
    case 'done':
      return { title: 'Entreno completado', body: 'Queda guardado en tu historial y cuenta para tu semana.' };
  }
}

export default function WorkoutSummaryPage() {
  const { id } = useParams();
  const bundle = useWorkoutBundle(id);
  const records = useWorkoutRecords(id);
  const prefs = usePreferences();
  const data = useTrainingData();
  const previous = useLiveQuery(() => (id ? workoutService.findPreviousComparable(id) : null), [id]);
  const navigate = useNavigate();
  const location = useLocation();
  const reduce = useReducedMotion();
  const [shareOpen, setShareOpen] = useState(false);
  const shareData = useShareStats(id ? { workoutId: id } : null);
  const shareRings = useShareRings(bundle ? weekStartOf(bundle.workout.date) : null);
  // Medallas ganadas con este entreno: se celebran al entrar y se quitan del historial al cerrar.
  const state = location.state as { medals?: { id: string; evidence: string }[]; streak?: { weeks: number; target: number } } | null;
  const medals = state?.medals ?? [];
  const streak = state?.streak;
  // Lo ya celebrado se quita del historial, para que al volver no se repita.
  const consume = (rest: object | null) => navigate(location.pathname, { replace: true, state: rest });

  const targets = useMemo(() => {
    if (!bundle || !data || !prefs) return [];
    const ids = bundle.exercises.map((e) => e.exerciseId);
    return nextTargets(data, {
      today: todayKey(),
      priority: ids,
      limit: 20,
      increment: (we, w) => loadIncrementKg(we.snapshot, w, prefs.weightUnit),
    })
      .filter((tg) => ids.includes(tg.exerciseId))
      .slice(0, 3);
  }, [bundle, data, prefs]);

  if (bundle === undefined || records === undefined || previous === undefined) return <PageSkeleton />;
  if (!bundle || bundle.workout.status !== 'completed') {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <EmptyState title="Resumen no disponible" actions={<Button onClick={() => navigate('/')}>Ir al inicio</Button>} />
      </div>
    );
  }

  const unit = prefs?.weightUnit ?? 'kg';
  const { workout, exercises, sets } = bundle;
  const totals = workoutTotals(exercises, sets);
  const groups = groupsFromSnapshots(exercises.map((e) => e.snapshot));
  const prevTotals = previous ? workoutTotals(previous.exercises, previous.sets) : null;
  const partial = workout.plannedExercises !== undefined && totals.completedExercises < workout.plannedExercises;
  const verdict = summaryVerdict({ records: records.length, volumeKg: totals.volumeKg, previousVolumeKg: prevTotals ? prevTotals.volumeKg : null });
  const text = verdictText(verdict, records, unit);
  const celebrate = verdict.kind === 'records' || verdict.kind === 'more';
  const stats = [
    { label: 'Tiempo', value: formatDurationShort(workout.durationSec ?? 0) },
    { label: 'Series', value: formatInt(totals.workingSets) },
    { label: 'Reps', value: formatInt(totals.totalReps) },
    { label: 'Volumen', value: totals.volumeKg ? formatVolume(totals.volumeKg, unit) : '—' },
  ];
  const show = (v: { weightKg: number | null; reps: number }) => (v.weightKg !== null ? `${formatWeight(v.weightKg, unit)} × ${v.reps}` : `${v.reps} reps`);

  return (
    <div className="relative min-h-dvh">
      {streak ? (
        <StreakCelebration weeks={streak.weeks} target={streak.target} onDone={() => consume(medals.length ? { medals } : null)} />
      ) : medals.length ? (
        <MedalUnlock medals={medals} onDone={() => consume(null)} />
      ) : null}
      <HeroGlow height={520} />
      {/* Compartir, arriba a la derecha: a la altura donde otras pantallas tienen «Volver». */}
      <div className="absolute top-[calc(env(safe-area-inset-top)+0.75rem)] right-3 z-10 lg:right-0">
        <IconButton label="Compartir mi entreno" onClick={() => setShareOpen(true)}>
          <Share className="size-5" />
        </IconButton>
      </div>
      <div className="relative mx-auto max-w-2xl px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <header className="flex flex-col items-center text-center">
          <div className="relative">
            {celebrate && !reduce
              ? [0, 1].map((i) => (
                  <motion.span
                    key={i}
                    aria-hidden
                    className="absolute inset-0 rounded-full border-2 border-accent"
                    initial={{ scale: 0.6, opacity: 0.7 }}
                    animate={{ scale: 2.1, opacity: 0 }}
                    transition={{ duration: 1.4, delay: 0.3 + i * 0.35, ease: 'easeOut' }}
                  />
                ))
              : null}
            <motion.div
              initial={reduce ? false : { scale: 0.4, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.05 }}
            >
              <Mascot mood={celebrate ? 'cheer' : 'happy'} className="size-24" />
            </motion.div>
          </div>
          <p className="mt-4 text-micro font-semibold tracking-[0.16em] text-text-3 uppercase">
            {capitalize(formatDateKey(workout.date))} · {partial ? `${totals.completedExercises}/${workout.plannedExercises} ejercicios` : 'Completado'}
          </p>
          <h1 className="mt-1.5 text-[2rem] leading-[1.05] font-bold tracking-[-0.04em] text-balance text-text">{workout.name}</h1>
          {groups.length ? <p className="mt-1 text-caption text-text-2">{groups.map((g) => t.groups[g]).join(' · ')}</p> : null}
        </header>

        <motion.section
          aria-label={`${MASCOT_NAME} dice`}
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
          className="relative mt-6 rounded-[24px] border border-accent/25 bg-surface/80 px-5 py-4 text-center"
        >
          <span aria-hidden className="absolute -top-2 left-1/2 size-4 -translate-x-1/2 rotate-45 border-t border-l border-accent/25 bg-surface" />
          <p className="text-micro font-semibold tracking-[0.14em] text-accent uppercase">{MASCOT_NAME}</p>
          <p className="mt-1 text-title font-bold text-text">{text.title}</p>
          <p className="mt-1 text-caption text-text-2">{text.body}</p>
        </motion.section>

        <dl className={cn(SURFACE, 'mt-4 grid grid-cols-4 divide-x divide-border py-4')}>
          {stats.map((m) => (
            <div key={m.label} className="min-w-0 px-2 text-center">
              <dt className="text-micro font-semibold tracking-[0.08em] text-text-3 uppercase">{m.label}</dt>
              <dd className="mt-1 truncate text-[1.0625rem] leading-none font-bold tracking-[-0.02em] text-text tabular">{m.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 space-y-4">
          <PlanChangesPrompt workout={workout} exercises={exercises} sets={sets} />
          {records.length ? (
            <section aria-label="Récords" className={cn(SURFACE, 'border-accent/25 p-4')}>
              <RecordList records={records} unit={unit} />
            </section>
          ) : null}

          {previous && prevTotals && totals.volumeKg ? (
            <section aria-label="Frente a la vez anterior" className={cn(SURFACE, 'p-4')}>
              <h2 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Frente al {formatDateKey(previous.workout.date, "d 'de' MMM")}</h2>
              <dl className="mt-3 grid grid-cols-3 gap-3">
                {[
                  { label: 'Volumen', cur: totals.volumeKg, prev: prevTotals.volumeKg, fmt: (n: number) => formatVolume(n, unit) },
                  { label: 'Series', cur: totals.workingSets, prev: prevTotals.workingSets, fmt: (n: number) => formatInt(n) },
                  { label: 'Reps', cur: totals.totalReps, prev: prevTotals.totalReps, fmt: (n: number) => formatInt(n) },
                ].map((row) => (
                  <div key={row.label}>
                    <dt className="text-caption text-text-2">{row.label}</dt>
                    <dd className="mt-0.5">
                      <Delta current={row.cur} previous={row.prev} format={row.fmt} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {targets.length ? (
            <section aria-label="La próxima vez" className={cn(SURFACE, 'p-4')}>
              <h2 className="flex items-center gap-2 text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">
                <Target className="size-4 text-accent" aria-hidden /> La próxima vez
              </h2>
              <ul className="mt-2 divide-y divide-border/70">
                {targets.map((tg) => (
                  <li key={tg.exerciseId} className="flex items-center gap-3 py-2.5 last:pb-0">
                    <span className="min-w-0 flex-1 truncate font-semibold text-text">{tg.name}</span>
                    <span className="shrink-0 text-caption text-text-3 tabular">{show(tg.last)} →</span>
                    <span className="shrink-0 font-bold text-accent tabular">{show(tg.next)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div className="mt-6 flex flex-col gap-1">
          <Button size="lg" block onClick={() => navigate('/', { replace: true })}>
            Hecho
          </Button>
          <Link to={`/historial/${workout.id}`} replace className="flex min-h-11 items-center justify-center text-caption font-semibold text-text-2" aria-label="Ver detalle del entrenamiento">
            Ver todas las series
          </Link>
        </div>
      </div>
      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Compartir tu entreno"
        fileName={`athera-${workout.date}.png`}
        text={`Hoy he entrenado ${workout.name} con ATHÉRA. Pruébala:`}
        build={() => (shareData ? workoutCard(workout, shareData, { figure: prefs?.bodyFigure ?? 'male' }) : null)}
        photo={() => (shareData ? workoutPhotoGym(workout, shareData, shareRings ?? [], prefs?.bodyFigure ?? 'male') : null)}
      />
    </div>
  );
}

function Delta({ current, previous, format }: { current: number; previous: number; format: (n: number) => string }) {
  const diff = current - previous;
  const Icon = diff > 0 ? ArrowUpRight : diff < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn('inline-flex items-center gap-0.5 font-bold tabular', diff > 0 ? 'text-success' : diff < 0 ? 'text-warning' : 'text-text-3')}>
      <Icon className="size-4" aria-hidden />
      {diff === 0 ? 'igual' : `${diff > 0 ? '+' : '−'}${format(Math.abs(diff))}`}
    </span>
  );
}
