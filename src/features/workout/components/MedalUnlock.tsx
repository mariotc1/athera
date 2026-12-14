import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { describeMedal, TIER_LABEL, type Tier } from '@/domain/achievements';
import { haptic } from '@/lib/haptics';
import { Button } from '@/ui';
import { Medal } from '@/ui/Medal';
import { Medal3D } from '@/ui/Medal3D';
import { formatDateKey } from '@/lib/format';
import { todayKey } from '@/domain/dates';
import { TIER_METAL } from '@/ui/medalStyle';

const CHARGE_MS = 1300;
const PARTICLES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const dist = 120 + (i % 4) * 26;
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, size: 4 + (i % 3) * 2, delay: (i % 5) * 0.02 };
});

/**
 * Celebración de medallas nuevas al terminar un entreno, una a una: primero la carga (la pantalla
 * se oscurece, crece un halo del color del nivel y la medalla gira en silueta: «se viene…») y
 * después la revelación (giro, onda, partículas y vibración) con el nivel y lo conseguido. Con
 * movimiento reducido se muestra directamente.
 */
export function MedalUnlock({ medals, onDone }: { medals: { id: string; evidence: string }[]; onDone: () => void }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(!!reduce);
  const current = medals[index];
  const medal = current ? describeMedal(current.id) : null;

  useEffect(() => {
    if (reduce || !medal) return;
    const id = window.setTimeout(() => {
      setRevealed(true);
      haptic('success');
    }, CHARGE_MS);
    return () => window.clearTimeout(id);
  }, [index, reduce, medal]);

  if (!current || !medal) return null;
  const tier: Tier = medal.tier;
  const metal = TIER_METAL[tier];
  const next = () => {
    if (index + 1 >= medals.length) return onDone();
    setRevealed(!!reduce);
    setIndex(index + 1);
  };

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Nueva medalla: ${medal.family.title}, ${TIER_LABEL[tier]}`}
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden bg-black px-6 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Rayos y halo del color del nivel */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute size-[150vmax]"
        style={{ background: `conic-gradient(from 0deg, transparent 0deg, ${metal.glow}33 12deg, transparent 24deg, transparent 45deg, ${metal.glow}22 57deg, transparent 69deg, transparent 90deg)`, maskImage: 'radial-gradient(circle, black 0%, transparent 45%)', WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 45%)' }}
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: revealed ? 18 : 6, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute size-72 rounded-full"
        style={{ background: `radial-gradient(circle, ${metal.glow}66 0%, transparent 70%)` }}
        animate={reduce ? undefined : revealed ? { scale: [1.4, 1.1], opacity: [1, 0.7] } : { scale: [0.6, 1.2], opacity: [0.3, 0.9] }}
        transition={revealed ? { duration: 0.8 } : { duration: CHARGE_MS / 1000, ease: 'easeIn' }}
      />

      <p className="relative mb-8 text-micro font-bold tracking-[0.3em] text-white/60 uppercase">
        {medals.length > 1 ? `Nueva medalla · ${index + 1} de ${medals.length}` : 'Nueva medalla'}
      </p>

      <div className="relative flex size-56 items-center justify-center" style={{ perspective: 800 }}>
        {revealed && !reduce ? (
          <>
            <motion.span aria-hidden className="absolute inset-0 rounded-full border-2" style={{ borderColor: metal.glow }} initial={{ scale: 0.6, opacity: 0.9 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ duration: 0.9, ease: 'easeOut' }} />
            {PARTICLES.map((p, i) => (
              <motion.span
                key={`${index}-${i}`}
                aria-hidden
                className="absolute rounded-full"
                style={{ width: p.size, height: p.size, background: i % 2 ? metal.light : metal.glow }}
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: p.x, y: p.y, opacity: 0 }}
                transition={{ duration: 1.1, delay: p.delay, ease: 'easeOut' }}
              />
            ))}
          </>
        ) : null}
        <motion.div
          key={index}
          initial={reduce ? false : { scale: 0.55, rotateY: 0, filter: 'brightness(0.15)' }}
          animate={
            reduce
              ? undefined
              : revealed
                ? { scale: [1.25, 1], rotateY: 720, filter: 'brightness(1)' }
                : { scale: 0.9, rotateY: 540, filter: 'brightness(0.2)' }
          }
          transition={revealed ? { duration: 0.7, ease: [0.2, 0.9, 0.2, 1.1] } : { duration: CHARGE_MS / 1000, ease: 'easeIn' }}
        >
          {revealed && !reduce ? (
            // Revelada, es la misma medalla en 3D de su ficha: se balancea sola y se puede girar.
            <Medal3D
              icon={medal.family.icon}
              tier={tier}
              size={200}
              label={`${medal.family.title}: ${TIER_LABEL[tier]}`}
              back={{ title: TIER_LABEL[tier], detail: formatDateKey(todayKey(), 'd MMM yyyy') }}
              introDelay={0.9}
              floor={false}
              className="-mb-6 py-0 text-white"
            />
          ) : (
            <Medal icon={medal.family.icon} tier={tier} size={200} />
          )}
        </motion.div>
      </div>

      <div className="relative mt-8 min-h-[9.5rem]">
        <AnimatePresence>
          {revealed ? (
            <motion.div initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.35, duration: 0.4 }}>
              <p className="text-caption font-bold tracking-[0.3em] uppercase" style={{ color: metal.glow }}>
                {TIER_LABEL[tier]}
              </p>
              <h2 className="mt-1 text-[2rem] leading-tight font-bold tracking-[-0.03em] text-white">{medal.family.title}</h2>
              <p className="mt-1 text-body text-white/70">{current.evidence}</p>
              <Button size="lg" className="mt-6 min-w-48" onClick={next}>
                {index + 1 < medals.length ? 'Siguiente' : 'Seguir'}
              </Button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>,
    document.body,
  );
}
