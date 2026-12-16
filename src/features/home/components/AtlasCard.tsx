import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AtlasBrief } from '@/domain/atlasBrief';
import { cn } from '@/lib/cn';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';

/** Segundos que se ve cada mensaje antes de pasar al siguiente. */
const ROTATE_MS = 7000;
/** Tras tocar la tarjeta, cuánto espera antes de seguir rotando. */
const PAUSE_MS = 15000;

/**
 * Atlas en el inicio. Si tiene varias cosas que decirte, las va alternando con un fundido suave
 * (la más importante primero); se detiene mientras lees el porqué o si tocas la tarjeta, y los
 * puntos dicen cuántas hay. Cada mensaje lleva su acceso directo.
 */
export function AtlasCard({ briefs }: { briefs: readonly AtlasBrief[] }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  // Tocar la tarjeta reinicia la cuenta con una espera más larga (lo estás leyendo).
  const [touches, setTouches] = useState(0);
  const held = useRef(false);
  const reduce = useReducedMotion();
  const count = briefs.length;
  const current = Math.min(index, count - 1);

  useEffect(() => {
    if (count < 2 || open) return;
    const wait = held.current ? PAUSE_MS : ROTATE_MS;
    const t = window.setTimeout(() => {
      held.current = false;
      // En segundo plano no avanza: al volver, sigue donde lo dejaste.
      if (document.visibilityState === 'visible') setIndex((i) => (i + 1) % count);
    }, wait);
    return () => window.clearTimeout(t);
  }, [count, open, index, touches]);

  if (!count) return null;
  const brief = briefs[current]!;
  const hold = () => {
    held.current = true;
    setTouches((n) => n + 1);
  };
  const go = (i: number) => {
    setIndex(i);
    setOpen(false);
    hold();
  };

  return (
    <section aria-label={`${MASCOT_NAME}, tu coach`} className="rounded-[24px] border border-border bg-surface/70 p-4" onPointerDown={hold}>
      <div className="flex gap-3.5">
        <Mascot mood={brief.mood} className="size-10" float={false} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{MASCOT_NAME}</p>
            {count > 1 ? (
              <div className="-my-2 flex items-center" role="group" aria-label="Mensajes de Atlas">
                {briefs.map((b, i) => (
                  <button key={b.text} type="button" onClick={() => go(i)} aria-label={`Mensaje ${i + 1} de ${count}`} aria-current={i === current} className="flex size-6 items-center justify-center">
                    <span className={cn('h-1.5 rounded-full transition-all duration-300', i === current ? 'w-4 bg-accent' : 'w-1.5 bg-border-strong')} />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {/* Todos los mensajes ocupan la misma celda: la tarjeta toma el alto del más largo y no salta al cambiar. */}
          <div className="mt-1 grid">
            {briefs.map((b, i) =>
              i === current ? null : (
                <span key={b.text} aria-hidden className="invisible col-start-1 row-start-1">
                  <BriefText brief={b} />
                </span>
              ),
            )}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={brief.text}
                className="col-start-1 row-start-1"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8, filter: 'blur(2px)' }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, filter: 'blur(2px)' }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
              >
                <Link to={brief.to} className="block active:opacity-70">
                  <BriefText brief={brief} />
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
          {brief.evidence?.length ? (
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-1 flex min-h-9 items-center gap-1 text-caption font-semibold text-text-2">
              Por qué
              <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
            </button>
          ) : briefs.some((b) => b.evidence?.length) ? (
            // Mismo hueco aunque este mensaje no tenga porqué: la tarjeta no cambia de alto al rotar.
            <span aria-hidden className="mt-1 block min-h-9" />
          ) : null}
          {open && brief.evidence ? (
            <ul className="mt-1 space-y-1 border-l-2 border-border pl-3 text-caption text-text-2">
              {brief.evidence.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** La frase, con la flecha pegada a la última palabra para no quedarse sola en una línea. */
function BriefText({ brief }: { brief: AtlasBrief }) {
  const words = brief.text.split(' ');
  const lastWord = words.pop();
  return (
    <span className="block text-[0.9375rem] leading-snug font-medium text-text">
      {words.join(' ')}{' '}
      <span className="whitespace-nowrap">
        {lastWord}
        <ChevronRight className="ml-0.5 inline size-4 align-[-2px] text-accent" aria-hidden />
      </span>
    </span>
  );
}
