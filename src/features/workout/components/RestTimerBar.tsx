import { AnimatePresence, motion } from 'motion/react';
import { BellRing, Pause, Play, RotateCcw, X } from 'lucide-react';
import type { NextUp } from '@/domain/nextUp';
import { illustrationFrames } from '@/domain/illustration';
import type { WeightUnit } from '@/domain/types';
import { formatClock, formatWeight } from '@/lib/format';
import { useExercise } from '@/features/library/hooks/useExercises';
import { ExerciseIllustration } from '@/features/library/components/ExerciseIllustration';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { restTimerService } from '@/services/restTimerService';
import { useRestTimer } from '../hooks/useRestTimer';

/**
 * Barra flotante del temporizador de descanso. Encima, lo que viene: el siguiente ejercicio en
 * movimiento, la serie que toca y su peso, para llegar a la máquina sabiendo qué hacer.
 */
export function RestTimerBar({
  next,
  target,
  unit,
}: {
  next?: NextUp | null;
  /** Objetivo de hoy de un ejercicio (doble progresión), si la serie aún no tiene valores. */
  target?: (exerciseId: string) => { weightKg: number | null; reps: number } | null;
  unit: WeightUnit;
}) {
  const { state, remainingSec, running, finished, progress } = useRestTimer();
  const visible = !!state;
  const paused = !!state && state.pausedRemainingMs !== null;

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
          className="pointer-events-auto relative overflow-hidden rounded-[24px] border border-border bg-bg-elevated/95 shadow-raised backdrop-blur-xl"
          role="timer"
          aria-live={finished ? 'assertive' : 'off'}
        >
          {next ? <NextUpRow next={next} goal={target?.(next.workoutExercise.exerciseId) ?? null} unit={unit} /> : null}
          <div className="relative flex items-center gap-2 p-2.5 pl-3">
            {finished ? (
              <>
                <span className="flex size-10 items-center justify-center rounded-xl bg-success-soft text-success ring-1 ring-success/15">
                  <BellRing className="size-5 shrink-0" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.68rem] font-bold tracking-[0.1em] text-success uppercase">Listo</p>
                  <p className="font-semibold text-text">Te toca la siguiente serie</p>
                </div>
              </>
            ) : (
              <>
                <CountdownRing progress={progress} paused={paused} />
                <div className="min-w-0 flex-1">
                  <p className="text-[0.68rem] font-bold tracking-[0.1em] text-text-3 uppercase">{paused ? 'Pausa' : 'Descanso'}</p>
                  <p className="tabular text-[1.75rem] leading-none font-bold tracking-tight text-text">{formatClock(remainingSec)}</p>
                </div>
              </>
            )}
            {!finished ? (
              <>
                <button type="button" onClick={() => void restTimerService.adjust(-15)} className="tabular h-11 rounded-xl px-2.5 text-caption font-bold text-text-2 hover:bg-surface-2 active:bg-surface-2" aria-label="Restar 15 segundos">
                  −15
                </button>
                <button type="button" onClick={() => void restTimerService.adjust(15)} className="tabular h-11 rounded-xl px-2.5 text-caption font-bold text-text-2 hover:bg-surface-2 active:bg-surface-2" aria-label="Sumar 15 segundos">
                  +15
                </button>
                <button
                  type="button"
                  onClick={() => void (running ? restTimerService.pause() : restTimerService.resume())}
                  className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-text shadow-[0_8px_20px_-10px_var(--accent-glow)] active:scale-95"
                  aria-label={running ? 'Pausar' : 'Reanudar'}
                >
                  {running ? <Pause className="size-5 fill-current" /> : <Play className="size-5 fill-current" />}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => void restTimerService.reset()} className="flex size-11 items-center justify-center rounded-xl text-text-2 hover:bg-surface-2 active:bg-surface-2" aria-label="Repetir descanso">
                <RotateCcw className="size-5" />
              </button>
            )}
            <button type="button" onClick={() => void restTimerService.stop()} className="flex size-11 items-center justify-center rounded-xl text-text-2 hover:bg-surface-2 active:bg-surface-2" aria-label={finished ? 'Cerrar' : 'Saltar descanso'}>
              <X className="size-5" />
            </button>
          </div>
          {paused ? (
            <button type="button" onClick={() => void restTimerService.reset()} className="relative w-full border-t border-border py-2 text-caption font-semibold text-text-2">
              Reiniciar a {state.durationSec} s
            </button>
          ) : null}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function NextUpRow({ next, goal, unit }: { next: NextUp; goal: { weightKg: number | null; reps: number } | null; unit: WeightUnit }) {
  const we = next.workoutExercise;
  const exercise = useExercise(we.exerciseId);
  // Lo que ya está escrito en la serie manda; si no, el objetivo de hoy.
  const weightKg = next.weightKg ?? goal?.weightKg ?? null;
  const reps = next.reps ?? goal?.reps ?? null;
  const target = weightKg !== null && reps !== null ? `${formatWeight(weightKg, unit)} × ${reps}` : reps !== null ? `${reps} reps` : null;
  return (
    <div className="flex items-center gap-3 border-b border-border px-3 py-2.5">
      {exercise && illustrationFrames(exercise.imageRef) ? (
        <span className="size-16 shrink-0 rounded-2xl bg-surface-2 p-1.5 text-text">
          <ExerciseIllustration imageRef={exercise.imageRef} />
        </span>
      ) : (
        <ExerciseVisual exercise={exercise ?? we.snapshot} size="lg" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[0.68rem] font-bold tracking-[0.1em] text-accent uppercase">{next.newExercise ? 'Siguiente ejercicio' : 'A continuación'}</p>
        <p className="truncate font-semibold text-text">{exercise?.nameEs ?? we.snapshot.nameEs}</p>
        <p className="truncate text-caption text-text-2 tabular">
          Serie {next.setNumber} de {next.setCount}
          {target ? <span className="font-semibold text-text"> · {target}</span> : null}
        </p>
      </div>
    </div>
  );
}

/** Anillo que se vacía con el descanso: se lee de reojo, sin mirar los números. */
function CountdownRing({ progress, paused }: { progress: number; paused: boolean }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  const left = Math.max(0, 1 - Math.min(1, progress));
  return (
    <svg viewBox="0 0 48 48" className="size-12 shrink-0 -rotate-90" aria-hidden>
      <circle cx="24" cy="24" r={r} fill="none" stroke="var(--surface-3)" strokeWidth="5" />
      <circle
        cx="24"
        cy="24"
        r={r}
        fill="none"
        stroke={paused ? 'var(--text-3)' : 'var(--accent)'}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${c * left} ${c}`}
        className="transition-[stroke-dasharray] duration-300"
      />
    </svg>
  );
}
