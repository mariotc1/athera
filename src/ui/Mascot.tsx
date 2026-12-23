import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type MascotMood = 'idle' | 'happy' | 'thinking' | 'cheer';

/** Nombre del coach de ATHÉRA. */
export const MASCOT_NAME = 'Atlas';

// Colores de la paleta elegida (index.css / palettes.ts); el visor siempre oscuro.
const VOLT = 'var(--mascot)';
const VOLT_DEEP = 'var(--mascot-deep)';
const VISOR = '#0E120F';

function Eyes({ mood }: { mood: MascotMood }) {
  if (mood === 'happy' || mood === 'cheer') {
    return (
      <g stroke={VOLT} strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M40 61 Q46 51 52 61" />
        <path d="M68 61 Q74 51 80 61" />
      </g>
    );
  }
  const dx = mood === 'thinking' ? 4 : 0;
  const dy = mood === 'thinking' ? -4 : 0;
  return (
    <motion.g
      style={{ transformOrigin: '60px 57px' }}
      animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
      transition={{ duration: 4.2, times: [0, 0.9, 0.94, 0.98, 1], repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect x={41 + dx} y={48 + dy} width="11" height="17" rx="5.5" fill={VOLT} />
      <rect x={68 + dx} y={48 + dy} width="11" height="17" rx="5.5" fill={VOLT} />
    </motion.g>
  );
}

function Mouth({ mood }: { mood: MascotMood }) {
  if (mood === 'thinking') return <path d="M54 73 H66" stroke={VOLT} strokeWidth="3.5" strokeLinecap="round" />;
  if (mood === 'cheer') return <path d="M50 70 Q60 80 70 70 Z" fill={VOLT} stroke={VOLT} strokeWidth="2.5" strokeLinejoin="round" />;
  return <path d="M53 71 Q60 77 67 71" stroke={VOLT} strokeWidth="3.5" strokeLinecap="round" fill="none" />;
}

/**
 * Atlas, el coach de ATHÉRA. Ilustración vectorial propia: cuerpo del color de la paleta con
 * visor oscuro (guiño al modo oscuro de la app) y expresiones simples. Sus tonos son los mismos
 * en claro y oscuro para que el personaje sea reconocible en ambos temas.
 */
export function Mascot({ mood = 'idle', className, float = true }: { mood?: MascotMood; className?: string; float?: boolean }) {
  return (
    <motion.svg
      viewBox="0 0 120 124"
      className={cn('shrink-0', className ?? 'size-16')}
      role="img"
      aria-label={`${MASCOT_NAME}, tu coach`}
      animate={float ? { y: [0, -3, 0] } : undefined}
      transition={float ? { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } : undefined}
    >
      <defs>
        <linearGradient id="atlas-body" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="var(--mascot-light)" />
          <stop offset="0.45" stopColor={VOLT} />
          <stop offset="1" stopColor={VOLT_DEEP} />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="118" rx="30" ry="4" fill="currentColor" opacity="0.12" />
      {/* Antena */}
      <path d="M60 20 V9" stroke={VOLT_DEEP} strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="8" r="5.5" fill={VOLT} />
      {/* Cuerpo */}
      <rect x="12" y="18" width="96" height="92" rx="38" fill="url(#atlas-body)" />
      <ellipse cx="38" cy="32" rx="16" ry="7" fill="#fff" opacity="0.32" transform="rotate(-18 38 32)" />
      {/* Visor */}
      <rect x="25" y="38" width="70" height="46" rx="23" fill={VISOR} />
      <Eyes mood={mood} />
      <Mouth mood={mood} />
      {mood === 'cheer' ? (
        <g fill={VOLT}>
          <path d="M8 30 l3 -7 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 z" opacity="0.9" />
          <path d="M104 14 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 z" opacity="0.8" />
        </g>
      ) : null}
    </motion.svg>
  );
}

/** Mensaje del coach con su avatar: patrón conversacional usado en onboarding y recorridos. */
export function MascotBubble({ mood, children, className }: { mood?: MascotMood; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-end gap-2.5', className)}>
      <Mascot mood={mood} className="size-11" float={false} />
      <div className="relative min-w-0 rounded-[20px] rounded-bl-[6px] bg-surface-2 px-4 py-3 text-body font-medium text-text">
        {children}
      </div>
    </div>
  );
}
