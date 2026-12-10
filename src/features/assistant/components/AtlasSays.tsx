import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/cn';
import { Mascot, MASCOT_NAME, type MascotMood } from '@/ui/Mascot';

/** Tres puntos que laten mientras Atlas «escribe». */
function Typing() {
  return (
    <span className="flex h-5 items-center gap-1" aria-label={`${MASCOT_NAME} está escribiendo`}>
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="size-1.5 rounded-full bg-text-3" animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
      ))}
    </span>
  );
}

/**
 * Atlas pregunta: avatar y globo de conversación. La primera vez escribe un instante antes de
 * hablar (como en un chat); con movimiento reducido el texto aparece directamente.
 */
export function AtlasAsks({ children, mood = 'happy' }: { children: string; mood?: MascotMood }) {
  const reduce = useReducedMotion();
  const [typing, setTyping] = useState(!reduce);
  useEffect(() => {
    if (reduce) return;
    const id = window.setTimeout(() => setTyping(false), 520);
    return () => window.clearTimeout(id);
  }, [reduce]);
  return (
    <div className="flex items-end gap-3">
      <motion.div initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}>
        <Mascot mood={typing ? 'thinking' : mood} className="size-14" />
      </motion.div>
      <motion.div
        layout
        initial={reduce ? false : { opacity: 0, y: 8, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
        className="min-w-0 origin-bottom-left rounded-[22px] rounded-bl-[6px] bg-surface-2 px-4 py-3"
      >
        {typing ? <Typing /> : <h1 className="text-[1.375rem] leading-[1.15] font-bold tracking-[-0.03em] text-balance text-text">{children}</h1>}
      </motion.div>
    </div>
  );
}

/**
 * Reacción de Atlas a la respuesta actual: explica qué hará con ella. Va debajo de las
 * opciones como un globo pequeño con su avatar, para leerse de un vistazo sin competir con la
 * pregunta. Cada vez que el texto cambia, Atlas «escribe» un instante (como al preguntar) y
 * luego responde; si se toca varias veces seguidas, solo responde a la última. Con movimiento
 * reducido el texto cambia directamente. Se anuncia a los lectores de pantalla.
 */
export function AtlasReacts({ text, tone = 'default' }: { text: string; tone?: 'default' | 'warning' }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(text);
  const typing = shown !== text;
  useEffect(() => {
    if (!typing) return;
    const id = window.setTimeout(() => setShown(text), reduce ? 0 : 450);
    return () => window.clearTimeout(id);
  }, [typing, text, reduce]);
  const warning = tone === 'warning';
  return (
    <div className="flex min-h-[3.25rem] items-start gap-2.5" aria-live="polite">
      <Mascot mood={typing || warning ? 'thinking' : 'happy'} className="mt-0.5 size-8 shrink-0" float={false} />
      <AnimatePresence mode="wait" initial={false}>
        {typing ? (
          <motion.span key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} className="rounded-[18px] rounded-tl-[6px] border border-border bg-surface/70 px-3.5 py-3">
            <Typing />
          </motion.span>
        ) : (
          <motion.p
            key={shown}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            className={cn(
              'min-w-0 rounded-[18px] rounded-tl-[6px] border px-3.5 py-2.5 text-[0.9375rem] leading-snug',
              warning ? 'border-warning/35 bg-warning/10 text-text' : 'border-border bg-surface/70 text-text-2',
            )}
          >
            <span className="sr-only">{MASCOT_NAME}: </span>
            {shown}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
