import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, History, Minus, Plus, Timer } from 'lucide-react';
import type { WeightUnit } from '@/domain/types';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';
import { Badge } from '@/ui';

const REST_SEC = 90;

function Stepper({ label, value, onChange, step, unit }: { label: string; value: number; onChange: (v: number) => void; step: number; unit: string }) {
  return (
    <div className="flex-1">
      <p className="mb-1.5 text-center text-micro font-semibold tracking-[0.1em] text-text-3 uppercase">{unit}</p>
      <div className="flex h-14 items-center justify-between rounded-2xl bg-surface-2 px-1">
        <button
          type="button"
          aria-label={`Restar ${label}`}
          onClick={() => onChange(Math.max(0, value - step))}
          className="flex size-11 items-center justify-center rounded-xl text-text-2 active:bg-surface-3"
        >
          <Minus className="size-4.5" />
        </button>
        <span className="text-[1.375rem] font-bold tracking-[-0.02em] text-text tabular" aria-label={label}>
          {value.toLocaleString('es-ES')}
        </span>
        <button
          type="button"
          aria-label={`Sumar ${label}`}
          onClick={() => onChange(value + step)}
          className="flex size-11 items-center justify-center rounded-xl text-text-2 active:bg-surface-3"
        >
          <Plus className="size-4.5" />
        </button>
      </div>
    </div>
  );
}

/**
 * Simulación interactiva de registrar una serie. No escribe nada en la base de
 * datos: solo enseña el gesto principal de la app antes de empezar.
 */
export function TrySetDemo({ unit, done, onDone }: { unit: WeightUnit; done: boolean; onDone: () => void }) {
  const base = unit === 'kg' ? 60 : 135;
  const step = unit === 'kg' ? 2.5 : 5;
  const [weight, setWeight] = useState(base + step);
  const [reps, setReps] = useState(8);
  const [rest, setRest] = useState(REST_SEC);

  useEffect(() => {
    if (!done) return;
    const startedAt = Date.now();
    const id = window.setInterval(() => {
      setRest(Math.max(0, REST_SEC - Math.floor((Date.now() - startedAt) / 1000)));
    }, 250);
    return () => window.clearInterval(id);
  }, [done]);

  const complete = () => {
    if (done) return;
    haptic('success');
    onDone();
  };

  return (
    <div className="rounded-[28px] border border-border bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="text-headline font-bold text-text">Press de banca</p>
        <Badge>Ejemplo</Badge>
      </div>
      <p className="mt-2 flex items-center gap-2 text-caption text-text-2">
        <History className="size-4 shrink-0 text-accent" aria-hidden />
        Última vez: {base.toLocaleString('es-ES')} {unit} × 8
      </p>

      <div className={cn('mt-4 rounded-[22px] p-3 transition-colors duration-300', done ? 'bg-success-soft' : 'bg-transparent')}>
        <div className={cn('flex gap-2.5 transition-opacity', done && 'pointer-events-none opacity-70')}>
          <Stepper label="peso" unit={unit} value={weight} step={step} onChange={setWeight} />
          <Stepper label="repeticiones" unit="reps" value={reps} step={1} onChange={setReps} />
        </div>
        <motion.button
          type="button"
          onClick={complete}
          aria-label="Completar serie"
          whileTap={{ scale: 0.96 }}
          className={cn(
            'relative mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-headline font-bold transition-colors',
            done ? 'bg-success text-white' : 'bg-accent text-accent-text',
          )}
        >
          {!done ? <span className="absolute -inset-1 animate-pulse rounded-[20px] border-2 border-accent/50" aria-hidden /> : null}
          <Check className="size-5" strokeWidth={3} aria-hidden />
          {done ? 'Serie guardada' : 'Completar serie'}
        </motion.button>
      </div>

      <AnimatePresence>
        {done ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3" role="status">
              <Timer className="size-5 text-accent" aria-hidden />
              <span className="flex-1 text-caption font-semibold text-text-2">Descanso en marcha</span>
              <span className="text-headline font-bold text-text tabular">
                {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, '0')}
              </span>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
