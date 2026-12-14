import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Flame } from 'lucide-react';
import { haptic } from '@/lib/haptics';
import { Button } from '@/ui';

/** Semanas que se dibujan en la cadena de abajo (las últimas). */
const CHAIN = 7;
const EMBERS = Array.from({ length: 14 }, (_, i) => ({ x: ((i * 37) % 90) - 45, drift: ((i * 53) % 40) - 20, size: 3 + (i % 3) * 1.5, delay: (i * 0.23) % 2.2, duration: 1.8 + (i % 4) * 0.35 }));

const OUTER = 'M50 4 C58 26 84 40 84 72 C84 98 69 116 50 116 C31 116 16 98 16 72 C16 54 27 44 34 33 C36 47 42 54 48 56 C44 38 44 20 50 4 Z';
const INNER = 'M50 50 C57 65 69 74 69 90 C69 104 60 112 50 112 C40 112 31 104 31 90 C31 80 37 72 42 65 C44 73 47 78 50 79 C48 70 47 61 50 50 Z';

/** Llama de la racha: dos capas que titilan a destiempo, con su halo. */
function StreakFlame({ reduce }: { reduce: boolean | null }) {
  const flicker = (d: number) => (reduce ? undefined : { scaleY: [1, 1.07, 0.97, 1.05, 1], scaleX: [1, 0.97, 1.02, 0.98, 1], skewX: [0, -2, 1.5, -1, 0], transition: { duration: 1.6, delay: d, repeat: Infinity, ease: 'easeInOut' as const } });
  return (
    <svg viewBox="0 0 100 120" className="h-full w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="streak-outer" x1="0.5" y1="1" x2="0.5" y2="0">
          <stop offset="0" stopColor="#e8402a" />
          <stop offset="0.45" stopColor="#ff7a2e" />
          <stop offset="1" stopColor="#ffd166" />
        </linearGradient>
        <linearGradient id="streak-inner" x1="0.5" y1="1" x2="0.5" y2="0">
          <stop offset="0" stopColor="#ffb340" />
          <stop offset="1" stopColor="#fff6c8" />
        </linearGradient>
      </defs>
      <motion.path d={OUTER} fill="url(#streak-outer)" style={{ originX: '50%', originY: '100%', filter: 'drop-shadow(0 0 18px rgba(255,122,46,0.65))' }} animate={flicker(0)} />
      <motion.path d={INNER} fill="url(#streak-inner)" style={{ originX: '50%', originY: '100%' }} animate={flicker(0.35)} />
    </svg>
  );
}

/**
 * Celebración de racha al cumplir el objetivo de días de la semana: la pantalla se oscurece, prende
 * una llama con brasas que suben, el número de semanas pasa del anterior al nuevo y la cadena de
 * semanas suma un eslabón. Solo salta cuando la racha sube de verdad, con el entreno que la cumple.
 */
export function StreakCelebration({ weeks, target, onDone }: { weeks: number; target: number; onDone: () => void }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    const id = window.setTimeout(() => haptic('success'), reduce ? 0 : 900);
    return () => window.clearTimeout(id);
  }, [reduce]);

  const shown = Math.min(weeks, CHAIN);
  const title = weeks === 1 ? '¡Arranca tu racha!' : `¡${weeks} semanas seguidas!`;
  const delay = (d: number) => (reduce ? 0 : d);

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Racha de ${weeks} ${weeks === 1 ? 'semana' : 'semanas'}`}
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden bg-black px-6 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Calor de fondo que respira */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute size-[120vmin] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,122,46,0.32) 0%, rgba(232,64,42,0.12) 38%, transparent 68%)' }}
        initial={{ scale: 0.4, opacity: 0 }}
        animate={reduce ? { scale: 1, opacity: 1 } : { scale: [0.4, 1.15, 1, 1.06, 1], opacity: 1 }}
        transition={reduce ? { duration: 0 } : { duration: 3.2, times: [0, 0.25, 0.5, 0.75, 1], repeat: Infinity, repeatType: 'mirror' }}
      />

      <p className="relative mb-6 text-micro font-bold tracking-[0.3em] text-white/60 uppercase">Racha semanal</p>

      <div className="relative flex h-48 w-40 items-end justify-center">
        {!reduce
          ? EMBERS.map((e, i) => (
              <motion.span
                key={i}
                aria-hidden
                className="absolute bottom-10 rounded-full"
                style={{ left: `calc(50% + ${e.x}px)`, width: e.size, height: e.size, background: i % 2 ? '#ffd166' : '#ff7a2e', boxShadow: '0 0 6px #ff7a2e' }}
                initial={{ y: 0, opacity: 0 }}
                animate={{ y: [-10, -190], x: [0, e.drift], opacity: [0, 1, 0] }}
                transition={{ delay: 0.8 + e.delay, duration: e.duration, repeat: Infinity, ease: 'easeOut' }}
              />
            ))
          : null}
        {!reduce ? (
          <motion.span aria-hidden className="absolute bottom-6 size-40 rounded-full border-2 border-[#ff7a2e]" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: [0.3, 1.9], opacity: [0.9, 0] }} transition={{ delay: 0.75, duration: 1 }} />
        ) : null}
        <motion.div className="relative h-44 w-36" initial={reduce ? false : { scale: 0, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ delay: 0.25, type: 'spring', stiffness: 220, damping: 13 }}>
          <StreakFlame reduce={reduce} />
        </motion.div>
      </div>

      {/* El número pasa del anterior al nuevo */}
      <div className="relative mt-2 h-[5.5rem] overflow-hidden" aria-hidden>
        {!reduce ? (
          <motion.span className="block text-[5rem] leading-[5.5rem] font-bold tracking-[-0.05em] text-white/50 tabular" initial={{ y: 0 }} animate={{ y: '-100%', opacity: 0 }} transition={{ delay: 0.95, duration: 0.45, ease: [0.5, 0, 0.2, 1] }}>
            {weeks - 1}
          </motion.span>
        ) : null}
        <motion.span
          className="absolute inset-x-0 top-0 block text-[5rem] leading-[5.5rem] font-bold tracking-[-0.05em] text-white tabular"
          initial={reduce ? false : { y: '100%' }}
          animate={{ y: 0 }}
          transition={{ delay: 0.95, duration: 0.5, ease: [0.2, 0.9, 0.2, 1.15] }}
        >
          {weeks}
        </motion.span>
      </div>

      <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: delay(1.3), duration: 0.4 }}>
        <h2 className="text-[1.75rem] leading-tight font-bold tracking-[-0.03em] text-white">{title}</h2>
        <p className="mx-auto mt-1.5 max-w-xs text-body text-white/70">
          {target === 1 ? 'Has cumplido tu día de esta semana.' : `Has cumplido tus ${target} días esta semana.`} {weeks === 1 ? 'La próxima, a por la segunda.' : `La próxima, a por la ${weeks + 1}.`}
        </p>
      </motion.div>

      {/* Cadena de semanas: la última se enciende */}
      <div className="relative mt-6 flex items-center gap-2" aria-hidden>
        {weeks > CHAIN ? <span className="mr-1 text-caption font-semibold text-white/50">+{weeks - CHAIN}</span> : null}
        {Array.from({ length: shown }, (_, i) => {
          const last = i === shown - 1;
          return (
            <motion.span
              key={i}
              className="flex size-8 items-center justify-center rounded-full"
              style={{ background: last ? 'linear-gradient(145deg, #ffd166, #ff7a2e)' : 'rgba(255,122,46,0.18)', color: last ? '#3a1302' : '#ff9a52' }}
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              animate={{ scale: last && !reduce ? [0, 1.35, 1] : 1, opacity: 1 }}
              transition={{ delay: delay(last ? 1.55 : 1.35 + i * 0.04), duration: last ? 0.5 : 0.25 }}
            >
              <Flame className="size-4" strokeWidth={2.4} />
            </motion.span>
          );
        })}
      </div>

      <motion.div className="relative mt-8" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: delay(1.8) }}>
        <Button size="lg" className="min-w-48" onClick={onDone}>
          Seguir
        </Button>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
