import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';
import type { PlanProposal } from '@/domain/planner/engine';
import type { PlanningProfile, Weekday } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';
import { placeOf } from '@/domain/planner/assistantProfile';

const DAY_MS = 230;
const HOLD_MS = 650;

/**
 * Atlas monta la semana. El plan ya está calculado: la animación lo revela día a día y enumera
 * los pasos reales que ha dado el motor con sus cifras. Dura unos dos segundos, se puede saltar
 * y desaparece con movimiento reducido.
 */
export function BuildingPlan({ proposal, profile, onDone }: { proposal: PlanProposal; profile: PlanningProfile; onDone: () => void }) {
  const reduce = useReducedMotion();
  const [revealed, setRevealed] = useState(reduce ? 7 : 0);
  const done = revealed >= 7;

  useEffect(() => {
    if (reduce) {
      const id = window.setTimeout(onDone, 0);
      return () => window.clearTimeout(id);
    }
    const id = window.setInterval(() => setRevealed((r) => Math.min(7, r + 1)), DAY_MS);
    return () => window.clearInterval(id);
  }, [reduce, onDone]);

  useEffect(() => {
    if (!done || reduce) return;
    const id = window.setTimeout(onDone, HOLD_MS);
    return () => window.clearTimeout(id);
  }, [done, reduce, onDone]);

  const byDay = new Map(proposal.sessions.map((s) => [s.weekday, s]));
  const exercises = proposal.sessions.reduce((n, s) => n + s.exercises.length, 0);
  const minutes = Math.round(proposal.sessions.reduce((n, s) => n + s.estimatedMin, 0) / Math.max(1, proposal.sessions.length));
  const rest = 7 - byDay.size;
  const steps = [
    `Repartiendo ${proposal.sessions.length} ${proposal.sessions.length === 1 ? 'día' : 'días'} de entreno`,
    placeOf(profile.equipment) !== 'gym' ? `Eligiendo ${exercises} ejercicios con tu material` : `Eligiendo ${exercises} ejercicios para ti`,
    `Ajustando cada sesión a unos ${minutes} min`,
    `Dejando ${rest} ${rest === 1 ? 'día' : 'días'} para recuperar`,
  ];
  const stepsDone = Math.floor((revealed / 7) * steps.length);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 pb-[env(safe-area-inset-bottom)] text-center" role="status" aria-live="polite">
      <div className="relative">
        {!done ? (
          <motion.span aria-hidden className="absolute inset-[-14px] rounded-full border-2 border-accent/40" animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.15, 0.6] }} transition={{ duration: 1.1, repeat: Infinity }} />
        ) : null}
        <motion.div animate={done ? { scale: [1, 1.12, 1] } : { rotate: [0, -4, 4, 0] }} transition={done ? { duration: 0.4 } : { duration: 0.9, repeat: Infinity }}>
          <Mascot mood={done ? 'cheer' : 'thinking'} className="size-24" float={false} />
        </motion.div>
      </div>
      <h1 className="mt-6 text-[1.5rem] font-bold tracking-[-0.03em] text-text">{done ? '¡Tu semana está lista!' : `${MASCOT_NAME} está montando tu semana`}</h1>

      <div className="mt-6 grid w-full max-w-sm grid-cols-7 gap-1.5" aria-hidden>
        {([0, 1, 2, 3, 4, 5, 6] as Weekday[]).map((d, i) => {
          const s = byDay.get(d);
          const shown = i < revealed;
          return (
            <div key={d} className="flex flex-col items-center gap-1.5">
              <span className="text-micro font-semibold text-text-3">{t.weekdaysInitial[d]}</span>
              <div className="relative h-16 w-full overflow-hidden rounded-[12px] bg-surface-2">
                <AnimatePresence>
                  {shown ? (
                    <motion.div
                      initial={{ scaleY: 0, opacity: 0 }}
                      animate={{ scaleY: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                      className={cn('absolute inset-0 origin-bottom', s ? (s.kind === 'cardio' ? 'bg-[var(--ring-sets)]' : 'bg-accent') : 'bg-surface-3')}
                    />
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>

      <ul className="mt-6 w-full max-w-sm space-y-2 text-left">
        {steps.map((label, i) => {
          const ok = i < stepsDone || done;
          return (
            <li key={label} className={cn('flex items-center gap-2.5 text-caption transition-colors', ok ? 'text-text' : 'text-text-3')}>
              <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full transition-colors', ok ? 'bg-accent text-accent-text' : 'border border-border')}>
                {ok ? <Check className="size-3" strokeWidth={3} aria-hidden /> : null}
              </span>
              {label}
            </li>
          );
        })}
      </ul>

      {!done ? (
        <button type="button" onClick={onDone} className="mt-8 min-h-10 text-caption font-semibold text-text-3">
          Saltar
        </button>
      ) : null}
    </div>
  );
}
