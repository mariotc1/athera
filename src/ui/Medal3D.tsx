import { useEffect, useRef, useState } from 'react';
import { animate, AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import type { AchievementIcon, Tier } from '@/domain/achievements';
import { cn } from '@/lib/cn';
import { Medal } from './Medal';
import { TIER_METAL } from './medalStyle';

/** Inclinación máxima al arrastrar, en grados. */
const MAX_TILT = 28;
/** Desplazamiento por debajo del cual se cuenta como toque (gira la medalla entera). */
const TAP_PX = 6;
/** Capas del canto: dan grosor de moneda al inclinarla. */
const EDGE_LAYERS = 7;

/**
 * Medalla en 3D para su ficha: se inclina siguiendo el dedo con un brillo metálico que la recorre
 * según el ángulo, el icono flota sobre la cara y un toque la hace girar para ver el reverso
 * (nivel y fecha grabados). Sin desbloquear no brilla. Con movimiento reducido, quieta.
 *
 * Al aparecer se mueve sola un momento (como si alguien la girase) y enseña «Gírala con el
 * dedo», para que se sepa que se puede tocar; el aviso se va al tocarla o a los pocos segundos.
 */
export function Medal3D({
  icon,
  tier,
  size = 168,
  label,
  back,
  introDelay = 0.4,
  floor = true,
  className,
}: {
  icon: AchievementIcon;
  tier: Tier | null;
  size?: number;
  label: string;
  back: { title: string; detail: string };
  /** Segundos antes del movimiento de presentación. */
  introDelay?: number;
  /** Sombra en el suelo (sobre fondo negro no se ve). */
  floor?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const spin = useMotionValue(0);
  const springX = useSpring(tiltX, { stiffness: 170, damping: 16 });
  const springY = useSpring(tiltY, { stiffness: 170, damping: 16 });
  const rotateY = useTransform(() => springY.get() + spin.get());
  const sheenPos = useTransform(() => `${50 + (springY.get() / MAX_TILT) * 45}% ${50 - (springX.get() / MAX_TILT) * 45}%`);
  const shadowX = useTransform(springY, (v) => -v * 0.5);
  const sheenOpacity = useTransform(() => 0.35 + (Math.abs(springX.get()) + Math.abs(springY.get())) / (MAX_TILT * 2.2));
  const sheen = useMotionTemplate`linear-gradient(115deg, transparent 32%, rgba(255,255,255,0.5) 48%, rgba(255,255,255,0.1) 56%, transparent 68%) ${sheenPos} / 260% 260% no-repeat`;
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const metal = TIER_METAL[tier ?? 'locked'];
  const locked = !tier;

  const [hint, setHint] = useState(true);
  const intro = useRef<{ stop: () => void }[]>([]);

  // Presentación: se balancea sola y se asoma el brillo, para invitar a tocarla.
  useEffect(() => {
    if (reduce) return;
    const opts = { duration: 1.8, delay: introDelay, ease: 'easeInOut' } as const;
    intro.current = [animate(tiltY, [0, 24, -20, 12, 0], opts), animate(tiltX, [0, -8, 10, -4, 0], opts)];
    const id = window.setTimeout(() => setHint(false), (introDelay + 4.5) * 1000);
    return () => {
      intro.current.forEach((a) => a.stop());
      window.clearTimeout(id);
    };
  }, [reduce, introDelay, tiltX, tiltY]);

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    intro.current.forEach((a) => a.stop());
    setHint(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > TAP_PX) start.current.moved = true;
    const box = e.currentTarget.getBoundingClientRect();
    const px = Math.max(-1, Math.min(1, (e.clientX - box.left - box.width / 2) / (box.width / 2)));
    const py = Math.max(-1, Math.min(1, (e.clientY - box.top - box.height / 2) / (box.height / 2)));
    tiltY.set(px * MAX_TILT);
    tiltX.set(-py * MAX_TILT);
  };
  const onUp = () => {
    const tap = start.current && !start.current.moved;
    start.current = null;
    tiltX.set(0);
    tiltY.set(0);
    if (tap) void animate(spin, spin.get() + 360, { duration: 1.4, ease: [0.22, 0.9, 0.24, 1] });
  };

  if (reduce) {
    return (
      <div className={cn('flex justify-center py-2', className)}>
        <Medal icon={icon} tier={tier} size={size} label={label} />
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col items-center py-2', className)} style={{ perspective: 700 }}>
      <motion.div
        role="img"
        aria-label={`${label}. Arrástrala para inclinarla o tócala para girarla.`}
        className="relative cursor-grab touch-none select-none active:cursor-grabbing"
        style={{ width: size, height: size, rotateX: springX, rotateY, transformStyle: 'preserve-3d' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {/* Canto */}
        {Array.from({ length: EDGE_LAYERS }, (_, i) => (
          <div
            key={i}
            aria-hidden
            className="absolute rounded-full"
            style={{ inset: size * 0.04, background: i % 2 ? metal.dark : metal.mid, transform: `translateZ(${-(i + 1) * (size * 0.012)}px)` }}
          />
        ))}
        {/* Anverso */}
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', transformStyle: 'preserve-3d' }}>
          <Medal icon={icon} tier={tier} size={size} relief={size * 0.09} />
          {!locked ? (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute rounded-full mix-blend-screen"
              style={{ inset: size * 0.04, background: sheen, opacity: sheenOpacity, transform: `translateZ(${size * 0.02}px)` }}
            />
          ) : null}
        </div>
        {/* Reverso: nivel y fecha grabados */}
        <div
          aria-hidden
          className="absolute flex flex-col items-center justify-center rounded-full px-6 text-center"
          style={{
            inset: size * 0.04,
            backfaceVisibility: 'hidden',
            transform: `translateZ(${-(EDGE_LAYERS + 1) * (size * 0.012)}px) rotateY(180deg)`,
            background: `radial-gradient(circle at 65% 30%, ${metal.light} 0%, ${metal.mid} 50%, ${metal.dark} 100%)`,
            boxShadow: `inset 0 0 0 ${size * 0.035}px ${metal.dark}, inset 0 0 0 ${size * 0.05}px ${metal.mid}`,
            color: metal.ink,
          }}
        >
          <span className="text-micro font-bold tracking-[0.16em] uppercase opacity-80">{back.title}</span>
          <span className="mt-1 text-caption leading-tight font-semibold">{back.detail}</span>
        </div>
      </motion.div>
      {/* Sombra en el suelo, que se mueve con la inclinación */}
      {floor ? <motion.div aria-hidden className="mt-3 h-3 rounded-[50%] bg-black/25 blur-md dark:bg-black/50" style={{ width: size * 0.62, x: shadowX }} /> : null}
      <div className="mt-2 h-4">
        <AnimatePresence>
          {hint ? (
            <motion.p
              aria-hidden
              className="text-micro font-semibold tracking-[0.08em] uppercase opacity-50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              transition={{ delay: introDelay }}
            >
              Gírala con el dedo
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
