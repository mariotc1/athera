import { AnimatePresence, motion } from 'motion/react';
import { BellRing, Pause, Play, RotateCcw, X } from 'lucide-react';
import { formatClock } from '@/lib/format';
import { restTimerService } from '@/services/restTimerService';
import { useRestTimer } from '../hooks/useRestTimer';

/** Barra flotante del temporizador de descanso. */
export function RestTimerBar() {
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
