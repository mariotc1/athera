import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronDown, Dumbbell, Plus, X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { todayKey } from '@/domain/dates';
import { deloadTarget, loadIncrementKg, nextTargets, type NextTarget } from '@/domain/nextTargets';
import { isDeloadDay } from '@/domain/deload';
import { useLiveQuery } from 'dexie-react-hooks';
import { deloadService } from '@/services/deloadService';
import { MUSCULAR_GROUPS } from '@/domain/muscles';
import type { TrainingGroup } from '@/domain/types';
import type { Exercise } from '@/domain/types';
import { useNow } from '@/hooks/useNow';
import { formatClock, formatDateKey } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { workoutService, WorkoutInProgressError } from '@/services/workoutService';
import { gamificationService } from '@/services/gamificationService';
import { toast } from '@/stores/uiStore';
import { Button, EmptyState, IconButton, Skeleton } from '@/ui';
import { MascotBubble } from '@/ui/Mascot';
import { cn } from '@/lib/cn';
import { useTrainingData } from '@/features/coach/hooks/useCoach';
import { BodyReadiness } from '@/features/anatomy/components/RecoveryHints';
import { ExercisePicker } from '@/features/library/components/ExercisePicker';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useActiveWorkout } from './hooks/useWorkout';
import { ExerciseBlock } from './components/ExerciseBlock';
import { NotifyPrompt } from './components/NotifyPrompt';
import { RestTimerBar } from './components/RestTimerBar';
import { nextUp } from '@/domain/nextUp';
import { AbandonSheet } from './components/AbandonSheet';
import { ReorderSheet } from './components/ReorderSheet';
import { usePickerStore } from '@/stores/pickerStore';
import { FinishWorkoutSheet } from './components/FinishWorkoutSheet';

/** Arranca el entreno indicado en la URL (sesión planificada o libre) una sola vez. */
function useStartFromParams() {
  const [params, setParams] = useSearchParams();
  const sessionId = params.get('sesion');
  const free = params.get('libre') === '1';
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (started.current || (!sessionId && !free)) return;
    started.current = true;
    const run = sessionId ? workoutService.startFromSession(sessionId) : workoutService.startFree();
    run
      .catch((e: unknown) => {
        if (e instanceof WorkoutInProgressError) toast.info('Ya tenías un entrenamiento en curso. Continúa con él o finalízalo primero.');
        else setError(e instanceof Error ? e.message : 'No se pudo iniciar el entrenamiento');
      })
      .finally(() => setParams({}, { replace: true }));
  }, [sessionId, free, setParams]);

  return { starting: (!!sessionId || free) && !error, error };
}

export default function ActiveWorkoutPage() {
  const bundle = useActiveWorkout();
  const prefs = usePreferences();
  const navigate = useNavigate();
  const { starting, error } = useStartFromParams();
  // Desde «¿Qué entrenas hoy?» con un grupo elegido: el buscador se abre ya filtrado.
  const [params, setParams] = useSearchParams();
  const requested = params.get('anadir');
  // El buscador vive en `pickerStore`: si vas a la ficha completa de un ejercicio y vuelves, sigue igual.
  const picker = usePickerStore();
  const picking = picker.open;
  const setPicking = (open: boolean) => (open ? picker.openWith() : picker.reset());
  useEffect(() => {
    if (!requested) return;
    if ((MUSCULAR_GROUPS as string[]).includes(requested)) usePickerStore.getState().openWith(requested as TrainingGroup);
    setParams({}, { replace: true });
  }, [requested, setParams]);
  const [finishing, setFinishing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [abandoning, setAbandoning] = useState(false);
  const [reordering, setReordering] = useState(false);
  const now = useNow(1000, !!bundle);
  const history = useTrainingData();
  const deloads = useLiveQuery(() => deloadService.history(), []);
  // Objetivo de hoy por ejercicio: la misma doble progresión que propone el coach.
  const targets = useMemo(() => {
    if (!history || !prefs) return new Map<string, NextTarget>();
    const list = nextTargets(history, {
      today: todayKey(),
      limit: 200,
      increment: (we, w) => loadIncrementKg(we.snapshot, w, prefs.weightUnit),
    });
    // En una semana de descarga, el objetivo es mantener: mismo peso, sin buscar más.
    const deload = isDeloadDay(deloads, todayKey());
    return new Map(list.map((tg) => [tg.exerciseId, deload ? deloadTarget(tg) : tg]));
  }, [history, prefs, deloads]);

  if (bundle === undefined || (bundle === null && starting)) {
    return (
      <div className="mx-auto max-w-2xl space-y-3 px-4 pt-[calc(env(safe-area-inset-top)+1rem)]" aria-busy="true">
        <Skeleton className="h-14" />
        <Skeleton className="h-48 rounded-[24px]" />
        <Skeleton className="h-20 rounded-[24px]" />
      </div>
    );
  }

  if (bundle === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <EmptyState
          icon={<Dumbbell className="size-6" />}
          title={error ?? 'No hay ningún entrenamiento en curso'}
          description="Empieza una sesión de tu plan o un entrenamiento libre."
          actions={
            <>
              <Button onClick={() => void workoutService.startFree().catch(() => undefined)}>Entrenamiento libre</Button>
              <Button variant="secondary" onClick={() => navigate('/plan')}>
                Ir al plan
              </Button>
              <Button variant="ghost" onClick={() => navigate('/')}>
                Volver al inicio
              </Button>
            </>
          }
        />
      </div>
    );
  }

  const { workout, exercises, sets } = bundle;
  const unit = prefs?.weightUnit ?? 'kg';
  const elapsed = Math.floor((now - Date.parse(workout.startedAt)) / 1000);
  const totalSets = sets.length;
  const doneSets = sets.filter((s) => s.completed).length;
  const cardioDone = exercises.filter((e) => e.snapshot.type === 'cardio' && ((e.cardio?.durationSec ?? 0) > 0 || (e.cardio?.distanceKm ?? 0) > 0)).length;
  const cardioCount = exercises.filter((e) => e.snapshot.type === 'cardio').length;
  const progressValue = doneSets + cardioDone;
  const progressMax = totalSets + cardioCount;
  const currentId = workout.currentWorkoutExerciseId ?? exercises[0]?.id;

  const focus = (id: string | undefined) => {
    void workoutService.setCurrentExercise(workout.id, id);
    if (id) window.setTimeout(() => document.getElementById(`we-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 260);
  };

  const goNext = (fromIndex: number) => {
    const next = exercises.slice(fromIndex + 1).find((e) => {
      const s = sets.filter((x) => x.workoutExerciseId === e.id);
      return e.snapshot.type === 'cardio' ? !(e.cardio?.durationSec ?? 0) : s.some((x) => !x.completed);
    });
    if (next) focus(next.id);
  };

  const addExercises = async (list: Exercise[]) => {
    setPicking(false);
    const created = await workoutService.addExercises(workout.id, list);
    if (created[0]) focus(created[0].id);
  };

  const finish = async (feedback: Parameters<typeof workoutService.finish>[1], notes: string, durationMin?: number) => {
    setSaving(true);
    usePickerStore.getState().reset();
    try {
      const before = await gamificationService.currentStreak().catch(() => null);
      await workoutService.finish(workout.id, feedback, notes, durationMin !== undefined ? durationMin * 60 : undefined);
      haptic('success');
      // En el resumen se celebra primero la racha (si este entreno cumple la semana) y luego las medallas nuevas.
      const after = await gamificationService.currentStreak().catch(() => null);
      const streak = before && after && after.weeks > before.weeks ? after : undefined;
      const medals = await gamificationService.evaluateAndPersist().catch(() => []);
      navigate(`/entrenamiento/resumen/${workout.id}`, { replace: true, state: medals.length || streak ? { medals, streak } : undefined });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el entrenamiento');
      setSaving(false);
    }
  };

  const abandon = async () => {
    setAbandoning(false);
    usePickerStore.getState().reset();
    const result = await workoutService.abandon(workout.id);
    toast.info(result === 'abandoned' ? 'Entrenamiento abandonado' : 'Entrenamiento descartado');
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-dvh bg-bg">
      {/* Cabecera sólida, con aire bajo la isla: nombre y tiempo, y a la derecha salir y finalizar. */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-bg pt-[calc(env(safe-area-inset-top)+0.625rem)]">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-3 pt-1 pb-2.5">
          <IconButton label="Minimizar (el entrenamiento sigue en curso)" onClick={() => navigate('/')}>
            <ChevronDown className="size-6" />
          </IconButton>
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-semibold text-text">{workout.name}</p>
            <p className="flex items-center gap-1.5 text-caption text-text-3">
              {workout.loggedAfter ? (
                <span className="truncate">Registro · {formatDateKey(workout.date, "EEE d 'de' MMM")}</span>
              ) : (
                <>
                  <span className="size-1.5 animate-pulse rounded-full bg-accent" aria-hidden />
                  <span className="font-bold text-accent tabular" aria-label={`Tiempo transcurrido ${formatClock(elapsed)}`}>
                    {formatClock(elapsed)}
                  </span>
                </>
              )}
              {totalSets ? (
                <>
                  <span aria-hidden>·</span>
                  <span className="tabular">{doneSets}/{totalSets} series</span>
                </>
              ) : null}
            </p>
          </div>
          <IconButton label="Abandonar el entrenamiento" onClick={() => setAbandoning(true)} className="text-text-3">
            <X className="size-5" />
          </IconButton>
          <Button size="sm" onClick={() => setFinishing(true)} className="px-4">
            Finalizar
          </Button>
        </div>
        {/* Un segmento por ejercicio: de un vistazo, cuánto llevas y dónde estás. */}
        <div className="mx-auto flex max-w-2xl gap-1 px-4 pb-3" role="progressbar" aria-label="Progreso del entrenamiento" aria-valuemin={0} aria-valuemax={Math.max(1, progressMax)} aria-valuenow={progressValue}>
          {exercises.length ? (
            exercises.map((e) => {
              const own = sets.filter((x) => x.workoutExerciseId === e.id);
              const pct = e.snapshot.type === 'cardio' ? ((e.cardio?.durationSec ?? 0) > 0 ? 1 : 0) : own.length ? own.filter((x) => x.completed).length / own.length : 0;
              return (
                <span key={e.id} className={cn('h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3', e.id === currentId && 'ring-1 ring-accent/50')}>
                  <span className={cn('block h-full rounded-full transition-[width] duration-500', pct === 1 ? 'bg-success' : 'bg-accent')} style={{ width: `${pct * 100}%` }} />
                </span>
              );
            })
          ) : (
            <span className="h-1.5 flex-1 rounded-full bg-surface-3" />
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-3 px-3 pt-3 pb-[calc(11rem+env(safe-area-inset-bottom))]">
        {exercises.length === 0 ? (
          <motion.div className="space-y-4 pt-4" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}>
            <MascotBubble mood="happy">{workout.loggedAfter ? '¿Qué hiciste? Añade los ejercicios y apunta tus series.' : '¿Qué toca hoy? Mira qué tienes listo y añade el primer ejercicio.'}</MascotBubble>
            {!workout.loggedAfter ? <BodyReadiness /> : null}
            <Button size="lg" block icon={<Plus className="size-5" />} onClick={() => setPicking(true)}>
              Añadir ejercicio
            </Button>
          </motion.div>
        ) : (
          exercises.map((we, i) => (
            <ExerciseBlock
              key={we.id}
              we={we}
              sets={sets.filter((s) => s.workoutExerciseId === we.id)}
              expanded={we.id === currentId}
              onToggleExpand={() => focus(we.id === currentId ? undefined : we.id)}
              unit={unit}
              index={i}
              count={exercises.length}
              onNext={() => goNext(i)}
              autoRest={!workout.loggedAfter}
              target={targets.get(we.exerciseId)}
              onReorder={() => setReordering(true)}
            />
          ))
        )}
        {exercises.length > 0 ? (
          <Button variant="outline" block size="lg" icon={<Plus className="size-5" />} onClick={() => setPicking(true)}>
            Añadir ejercicio
          </Button>
        ) : null}
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-2xl">
          <NotifyPrompt />
          <RestTimerBar next={nextUp(exercises, sets)} target={(id) => targets.get(id)?.next ?? null} unit={prefs?.weightUnit ?? 'kg'} />
        </div>
      </div>

      <ExercisePicker persist open={picking} onClose={() => setPicking(false)} onConfirm={(l) => void addExercises(l)} />
      <FinishWorkoutSheet
        open={finishing}
        onClose={() => setFinishing(false)}
        pendingSets={totalSets - doneSets}
        hasActivity={doneSets > 0 || cardioDone > 0}
        saving={saving}
        durationMin={workout.loggedAfter ? Math.round((workout.durationSec ?? 3600) / 60) : undefined}
        recap={{
          elapsedSec: workout.loggedAfter ? undefined : elapsed,
          exercises: exercises.filter((e) => sets.some((x) => x.workoutExerciseId === e.id && x.completed) || (e.cardio?.durationSec ?? 0) > 0).length,
          sets: doneSets,
        }}
        onConfirm={(fb, notes, minutes) => void finish(fb, notes, minutes)}
      />
      <ReorderSheet open={reordering} onClose={() => setReordering(false)} exercises={exercises} />
      <AbandonSheet
        open={abandoning}
        onClose={() => setAbandoning(false)}
        doneSets={doneSets}
        exercises={exercises.filter((e) => sets.some((x) => x.workoutExerciseId === e.id && x.completed)).length}
        onSaveInstead={() => {
          setAbandoning(false);
          setFinishing(true);
        }}
        onAbandon={() => void abandon()}
      />
    </div>
  );
}
