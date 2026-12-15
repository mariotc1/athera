import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';
import { onboardingService } from '@/services/onboardingService';
import { Button } from '@/ui';
import { Mascot, type MascotMood } from '@/ui/Mascot';
import { BrainCircuit, CalendarDays, ChartNoAxesColumnIncreasing, Flame, Medal, Play, Sparkles, Trophy, type LucideIcon } from 'lucide-react';

interface TourStep {
  /** Valor de `data-tour` del elemento a resaltar; sin él, el mensaje se centra. */
  target?: string;
  title: string;
  body: string;
  mood: MascotMood;
  icon: LucideIcon;
  /** Pantalla a la que lleva el paso (el recorrido abre Progreso y Perfil de verdad). */
  route?: string;
}

/**
 * Lo que de verdad cambia tu forma de entrenar, en el orden en que lo vas a usar. Los pasos cuyo
 * elemento no está en pantalla (p. ej. un bloque oculto del inicio) se saltan solos.
 */
const ALL_STEPS: TourStep[] = [
  { title: 'Te lo enseño en 30 segundos', body: 'Lo justo para que no te pierdas. Toca en cualquier sitio para seguir.', mood: 'cheer', icon: Sparkles },
  { target: 'today', title: 'Tu entreno de hoy', body: 'Lo que toca, cuánto dura y un botón para empezar. Si hoy no puedes, muévelo a otro día.', mood: 'happy', icon: Play },
  { target: 'week', title: 'Tu semana y tus logros', body: 'Los anillos se cierran entrenando. A la derecha, la próxima medalla que persigues.', mood: 'happy', icon: Trophy },
  { target: 'atlas', title: 'Aquí te hablo yo', body: 'Cuánto subir hoy, qué músculo sigue cargado o qué mejorar. Siempre con tus datos.', mood: 'thinking', icon: BrainCircuit },
  { target: 'nav-plan', title: 'Plan', body: 'Tu semana de entrenos. Te la creo en un minuto o la montas tú a tu manera.', mood: 'idle', icon: CalendarDays },
  { route: '/progreso', target: 'body', title: 'Progreso: tu cuerpo', body: 'Gira la figura con el dedo y toca un músculo: cuánto lo cargaste y cuándo estará listo.', mood: 'idle', icon: ChartNoAxesColumnIncreasing },
  { route: '/progreso', target: 'nav-coach', title: 'Atlas', body: 'Pregúntame qué hacer hoy, cómo vas o qué mejorar. Y cada domingo, tu resumen de la semana.', mood: 'thinking', icon: BrainCircuit },
  { route: '/perfil', target: 'profile-stats', title: 'Tu perfil', body: 'Tu racha, tus entrenos y tus 40 medallas por ganar. Toca tu avatar para personalizarlo.', mood: 'idle', icon: Medal },
  { route: '/', title: '¡A entrenar!', body: 'Del resto me encargo yo. Cuando quieras, empieza tu primera sesión.', mood: 'cheer', icon: Flame },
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

function useTargetRect(target: string | undefined, pathname: string) {
  const [measured, setMeasured] = useState<{ target: string; rect: DOMRect } | null>(null);
  useLayoutEffect(() => {
    if (!target) return;
    let el: HTMLElement | null = null;
    let frame = 0;
    const update = () => el && setMeasured({ target, rect: el.getBoundingClientRect() });
    // Tras cambiar de pantalla el elemento tarda en aparecer: se busca hasta encontrarlo.
    const started = Date.now();
    const find = () => {
      el = findTarget(target);
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
        frame = requestAnimationFrame(update);
      } else if (Date.now() - started < 3000) frame = requestAnimationFrame(find);
    };
    find();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [target, pathname]);
  // Una medida de un paso anterior no vale para el actual.
  return measured && measured.target === target ? measured.rect : null;
}

function Tour({ onFinish }: { onFinish: () => void }) {
  // Los pasos del inicio cuyo elemento no está (un bloque oculto) se saltan; los de otras pantallas se buscan al llegar.
  const [STEPS] = useState(() => ALL_STEPS.filter((st) => st.route || !st.target || findTarget(st.target)));
  const [index, setIndex] = useState(0);
  const step = STEPS[index]!;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    if (step.route && step.route !== pathname) navigate(step.route);
  }, [step.route, pathname, navigate]);
  const rect = useTargetRect(step.route && step.route !== pathname ? undefined : step.target, pathname);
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
          className="pointer-events-none absolute rounded-[22px] shadow-[0_0_0_9999px_rgb(0_0_0/0.75)] ring-2 ring-accent"
          initial={false}
          animate={spotlight(rect)}
          transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        >
          {/* Un pulso que sale del foco: dice «mira aquí» sin más texto. */}
          <motion.span
            key={index}
            className="absolute inset-0 rounded-[22px] ring-2 ring-accent"
            initial={{ scale: 1, opacity: 0.8 }}
            animate={{ scale: 1.08, opacity: 0 }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
          />
        </motion.div>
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
            <span className="relative shrink-0">
              <Mascot mood={step.mood} className="size-12" float={false} />
              <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full bg-accent text-accent-text ring-2 ring-bg-elevated">
                <step.icon className="size-3.5" aria-hidden />
              </span>
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-micro font-semibold tracking-[0.12em] text-accent uppercase tabular">
                {index + 1} de {STEPS.length}
              </p>
              <h2 id="tour-title" className="mt-0.5 text-headline font-bold text-text">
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
              {last ? 'A entrenar' : 'Siguiente'}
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
  const navigate = useNavigate();
  const pending = useLiveQuery(() => onboardingService.isTourPending(), []);
  const [ready, setReady] = useState(false);

  // Empieza en el inicio y deja que termine de pintar antes de medir los elementos.
  useEffect(() => {
    if (!pending || pathname !== '/' || ready) return;
    const id = window.setTimeout(() => setReady(true), 450);
    return () => window.clearTimeout(id);
  }, [pending, pathname, ready]);

  // Se cierra solo cuando el estado ya está guardado: así una recarga inmediata no lo repite.
  // Al terminar (o saltarlo) se vuelve al inicio.
  const finish = useCallback(() => {
    void onboardingService.finishTour().finally(() => {
      setReady(false);
      navigate('/');
      window.scrollTo({ top: 0 });
    });
  }, [navigate]);

  if (!pending || !ready) return null;
  return <Tour onFinish={finish} />;
}
