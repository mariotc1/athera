import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Dumbbell, MoreHorizontal, Plus, Trash2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { workoutTotals } from '@/domain/workoutMetrics';
import type { Exercise } from '@/domain/types';
import { useNow } from '@/hooks/useNow';
import { formatClock, formatDateKey } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { workoutService, WorkoutInProgressError } from '@/services/workoutService';
import { gamificationService } from '@/services/gamificationService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Button, EmptyState, IconButton, ListRow, ProgressBar, Sheet, Skeleton } from '@/ui';
import { ExercisePicker } from '@/features/library/components/ExercisePicker';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useActiveWorkout } from './hooks/useWorkout';
import { ExerciseBlock } from './components/ExerciseBlock';
import { RestTimerBar } from './components/RestTimerBar';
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
  const [picking, setPicking] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const now = useNow(1000, !!bundle);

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
  const totals = workoutTotals(exercises, sets);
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
    try {
      await workoutService.finish(workout.id, feedback, notes, durationMin !== undefined ? durationMin * 60 : undefined);
      haptic('success');
      const unlocked = await gamificationService.evaluateAndPersist().catch(() => []);
      for (const a of unlocked) toast.success(`Logro desbloqueado: ${a.title}`);
      navigate(`/entrenamiento/resumen/${workout.id}`, { replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el entrenamiento');
      setSaving(false);
    }
  };

  const abandon = async () => {
    setMenuOpen(false);
    const ok = await confirmAction({
      title: '¿Abandonar el entrenamiento?',
      description:
        doneSets > 0
          ? 'Se guardará como abandonado (no contará en tu progreso). La sesión volverá a estar disponible en tu plan.'
          : 'No hay series registradas, así que se descartará. La sesión volverá a estar disponible en tu plan.',
      confirmLabel: 'Abandonar',
      destructive: true,
    });
    if (!ok) return;
    const result = await workoutService.abandon(workout.id);
    toast.info(result === 'abandoned' ? 'Entrenamiento abandonado' : 'Entrenamiento descartado');
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-30 border-b border-border/50 bg-bg/92 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-3 py-2.5">
          <IconButton label="Minimizar (el entrenamiento sigue en curso)" onClick={() => navigate('/')}>
            <ChevronDown className="size-6" />
          </IconButton>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.72rem] font-semibold tracking-[0.08em] text-text-3 uppercase">
              {workout.loggedAfter ? `Registro · ${formatDateKey(workout.date, "EEE d 'de' MMM")}` : 'Entrenamiento en curso'}
            </p>
            <p className="truncate text-body font-semibold text-text">{workout.name}</p>
          </div>
          <IconButton label="Más opciones" onClick={() => setMenuOpen(true)}>
            <MoreHorizontal className="size-5" />
          </IconButton>
          <Button size="sm" onClick={() => setFinishing(true)} className="px-4">
            Finalizar
          </Button>
        </div>
        <div className="mx-auto max-w-2xl px-4 pb-3">
          <ProgressBar value={progressValue} max={Math.max(1, progressMax)} tone={progressMax > 0 && progressValue === progressMax ? 'success' : 'accent'} label="Progreso del entrenamiento" />
          <div className="mt-2 flex items-center justify-between gap-3 text-[0.72rem] font-semibold text-text-3">
            <span className="tabular">{doneSets}/{totalSets} series completadas</span>
            <span className="flex items-center gap-1.5">
              {workout.loggedAfter ? (
                <span className="font-bold text-accent">{Math.round((workout.durationSec ?? 0) / 60)} min</span>
              ) : (
                <span className="tabular font-bold text-accent" aria-label={`Tiempo transcurrido ${formatClock(elapsed)}`}>
                  {formatClock(elapsed)}
                </span>
              )}
              <span aria-hidden>·</span>
              <span className="tabular">{totals.completedExercises}/{exercises.length} ejercicios</span>
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-3 px-3 pt-3 pb-[calc(11rem+env(safe-area-inset-bottom))]">
        {exercises.length === 0 ? (
          <EmptyState
            icon={<Plus className="size-6" />}
            title="Añade tu primer ejercicio"
            description="Busca en la biblioteca y añade los ejercicios a medida que entrenas."
            actions={<Button onClick={() => setPicking(true)}>Añadir ejercicio</Button>}
          />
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
          <RestTimerBar />
        </div>
      </div>

      <ExercisePicker open={picking} onClose={() => setPicking(false)} onConfirm={(l) => void addExercises(l)} />
      <FinishWorkoutSheet
        open={finishing}
        onClose={() => setFinishing(false)}
        pendingSets={totalSets - doneSets}
        hasActivity={doneSets > 0 || cardioDone > 0}
        saving={saving}
        durationMin={workout.loggedAfter ? Math.round((workout.durationSec ?? 3600) / 60) : undefined}
        onConfirm={(fb, notes, minutes) => void finish(fb, notes, minutes)}
      />
      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title="Entrenamiento">
        <div className="-mx-5 divide-y divide-border border-y border-border">
          <ListRow icon={<Plus className="size-4" />} title="Añadir ejercicio" chevron={false} onClick={() => { setMenuOpen(false); setPicking(true); }} />
          <ListRow icon={<Trash2 className="size-4 text-danger" />} title={<span className="text-danger">Abandonar entrenamiento</span>} chevron={false} onClick={() => void abandon()} />
        </div>
      </Sheet>
    </div>
  );
}
