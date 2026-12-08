import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useLocation } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';
import { onboardingService } from '@/services/onboardingService';
import { Button } from '@/ui';
import { Mascot, type MascotMood } from '@/ui/Mascot';

interface TourStep {
  /** Valor de `data-tour` del elemento a resaltar; sin él, el mensaje se centra. */
  target?: string;
  title: string;
  body: string;
  mood: MascotMood;
}

const STEPS: TourStep[] = [
  { target: 'today', title: 'Tu día empieza aquí', body: 'Lo que toca hoy y un botón para empezar. Nada más.', mood: 'happy' },
  { target: 'nav-plan', title: 'Plan', body: 'Tu semana de entrenos. Mueve o salta sesiones cuando lo necesites.', mood: 'idle' },
  { target: 'nav-progress', title: 'Progreso', body: 'Récords, fuerza e historial, calculados con tus datos reales.', mood: 'idle' },
  { target: 'nav-coach', title: 'Coach', body: 'Aquí estoy yo: analizo tus entrenos y te digo qué mejorar.', mood: 'thinking' },
  { title: '¡A entrenar!', body: 'Empieza tu primera sesión cuando quieras. Del resto me encargo yo.', mood: 'cheer' },
];

const PAD = 8;

/** Hueco del foco, recortado a la pantalla (la barra inferior llega hasta el borde). */
function spotlight(rect: DOMRect) {
  const top = Math.max(4, rect.top - PAD);
  const left = Math.max(4, rect.left - PAD);
  const bottom = Math.min(window.innerHeight - 4, rect.bottom + PAD);
  const right = Math.min(window.innerWidth - 4, rect.right + PAD);
  return { top, left, width: right - left, height: bottom - top };
}

/** Primer elemento visible con ese `data-tour` (la navegación existe en móvil y escritorio). */
function findTarget(name: string): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`);
  for (const node of nodes) {
    const r = node.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return node;
  }
  return null;
}

function useTargetRect(target: string | undefined) {
  const [measured, setMeasured] = useState<{ target: string; rect: DOMRect } | null>(null);
  useLayoutEffect(() => {
    const el = target ? findTarget(target) : null;
    if (!target || !el) return;
    el.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    const update = () => setMeasured({ target, rect: el.getBoundingClientRect() });
    const frame = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [target]);
  // Una medida de un paso anterior no vale para el actual.
  return measured && measured.target === target ? measured.rect : null;
}

function Tour({ onFinish }: { onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const step = STEPS[index]!;
  const rect = useTargetRect(step.target);
  const last = index === STEPS.length - 1;

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const advance = () => {
    haptic('light');
    if (last) onFinish();
    // Actualización funcional: un toque sobre la burbuja que está saliendo no repite el paso.
    else setIndex((i) => Math.min(i + 1, STEPS.length - 1));
  };

  // Burbuja encima del objetivo si está en la mitad inferior; debajo si no.
  const vh = typeof window === 'undefined' ? 800 : window.innerHeight;
  const below = rect ? rect.top + rect.height / 2 < vh / 2 : false;
  const bubbleStyle = rect
    ? below
      ? { top: rect.bottom + PAD + 12 }
      : { bottom: vh - rect.top + PAD + 12 }
    : { top: '50%', transform: 'translateY(-50%)' };

  return createPortal(
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {rect ? (
        <motion.div
          className="pointer-events-none absolute rounded-[22px] shadow-[0_0_0_9999px_rgb(0_0_0/0.72)] ring-2 ring-accent"
          initial={false}
          animate={spotlight(rect)}
          transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        />
      ) : (
        <div className="absolute inset-0 bg-black/72" />
      )}
      <div className="absolute inset-0" onClick={advance} aria-hidden />
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, y: below ? -8 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          style={bubbleStyle}
          className="absolute inset-x-4 mx-auto max-w-sm rounded-[26px] border border-border bg-bg-elevated p-5 shadow-raised"
        >
          <div className="flex items-start gap-3.5">
            <Mascot mood={step.mood} className="size-12" float={false} />
            <div className="min-w-0 pt-0.5">
              <h2 id="tour-title" className="text-headline font-bold text-text">
                {step.title}
              </h2>
              <p className="mt-1 text-body text-text-2">{step.body}</p>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <div className="flex flex-1 gap-1.5" aria-label={`Paso ${index + 1} de ${STEPS.length}`}>
              {STEPS.map((s, i) => (
                <span key={s.title} className={cn('h-1.5 rounded-full transition-all', i === index ? 'w-5 bg-accent' : 'w-1.5 bg-surface-3')} />
              ))}
            </div>
            {!last ? (
              <Button variant="ghost" size="sm" onClick={onFinish}>
                Saltar
              </Button>
            ) : null}
            <Button size="sm" onClick={advance}>
              {last ? 'Vamos' : 'Siguiente'}
            </Button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>,
    document.body,
  );
}

/** Recorrido guiado de la primera visita al inicio. Solo aparece una vez. */
export function GuidedTour() {
  const { pathname } = useLocation();
  const pending = useLiveQuery(() => onboardingService.isTourPending(), []);
  const [ready, setReady] = useState(false);

  // Deja que el inicio termine de pintar antes de medir los elementos.
  useEffect(() => {
    if (!pending || pathname !== '/') return;
    const id = window.setTimeout(() => setReady(true), 450);
    return () => window.clearTimeout(id);
  }, [pending, pathname]);

  // Se cierra solo cuando el estado ya está guardado: así una recarga inmediata no lo repite.
  const finish = useCallback(() => {
    void onboardingService.finishTour().finally(() => {
      setReady(false);
      window.scrollTo({ top: 0 });
    });
  }, []);

  if (!pending || !ready || pathname !== '/') return null;
  return <Tour onFinish={finish} />;
}
