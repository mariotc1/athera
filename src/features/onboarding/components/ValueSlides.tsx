import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { Hand, History, Play } from 'lucide-react';
import type { MuscleId } from '@/domain/types';
import type { Ring } from '@/domain/weekRings';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { Button } from '@/ui';
import { Medal3D } from '@/ui/Medal3D';
import { BodyMap } from '@/features/anatomy/BodyMap';
import { RingsGraphic } from '@/features/home/components/WeekRings';
import { StepFooter, StepTopBar } from './StepLayout';

/*
 * Cuatro problemas habituales al entrenar y cómo los resuelve ATHÉRA. Las ilustraciones son la
 * interfaz real con datos de ejemplo (nunca del usuario): el cuerpo se toca y la medalla se gira.
 */

function PlanVisual() {
  const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const trained = [0, 2];
  const today = 4;
  return (
    <div className="w-full space-y-3">
      <div className="flex justify-between gap-1.5">
        {days.map((d, i) => (
          <div
            key={d}
            className={cn(
              'flex h-14 flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl text-caption font-semibold',
              i === today ? 'bg-accent text-accent-text' : 'bg-surface-2 text-text-2',
            )}
          >
            {d}
            <span className={cn('size-1.5 rounded-full', i === today ? 'bg-accent-text' : trained.includes(i) ? 'bg-accent' : 'bg-transparent')} />
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 rounded-[20px] bg-surface-2 p-4">
        <div className="min-w-0 flex-1">
          <p className="text-micro font-semibold tracking-[0.1em] text-accent uppercase">Hoy</p>
          <p className="mt-1 text-headline font-bold text-text">Pecho y tríceps</p>
          <p className="text-caption text-text-2">6 ejercicios · 55 min</p>
        </div>
        <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-text">
          <Play className="size-5 fill-current" aria-hidden />
        </span>
      </div>
    </div>
  );
}

function MemoryVisual() {
  return (
    <div className="w-full rounded-[22px] bg-surface-2 p-4">
      <p className="text-headline font-bold text-text">Press de banca</p>
      <div className="mt-3 flex items-center gap-2 rounded-2xl bg-surface p-3 text-caption text-text-2">
        <History className="size-4 shrink-0 text-accent" aria-hidden />
        <span>
          <span className="font-semibold text-text">Última vez</span> · 60 × 8 · 60 × 8 · 60 × 7
        </span>
      </div>
      <div className="mt-3 grid grid-cols-[1.5rem_1fr_1fr_2.75rem] items-center gap-2">
        <span className="text-center text-caption font-semibold text-text-3">1</span>
        <span className="flex h-11 items-center justify-center rounded-xl bg-surface text-headline font-bold text-text tabular">62,5</span>
        <span className="flex h-11 items-center justify-center rounded-xl bg-surface text-headline font-bold text-text tabular">8</span>
        <span className="flex size-11 items-center justify-center rounded-xl bg-success text-white">✓</span>
      </div>
      <p className="mt-3 text-center text-caption font-semibold text-accent">Atlas: hoy prueba 62,5 kg (+2,5)</p>
    </div>
  );
}

/** Cuatro niveles de carga de la demo (los mismos colores que Progreso › Cuerpo). */
const DEMO_LEVEL = {
  high: { label: 'Muy cargado', color: 'var(--danger)', when: 'Listo el jueves por la mañana', hint: 'Ayer: 5 ejercicios de pierna.' },
  moderate: { label: 'Cargado', color: 'var(--warning)', when: 'Listo mañana por la tarde', hint: 'Anteayer: press y aperturas.' },
  light: { label: 'Casi listo', color: 'color-mix(in oklab, var(--warning) 45%, var(--level-ready))', when: 'Listo esta noche', hint: 'Solo como secundario.' },
  ready: { label: 'Listo', color: 'var(--level-ready)', when: 'Puedes entrenarlo hoy', hint: 'La carga ya se ha disipado.' },
} as const;
const DEMO_BODY: Partial<Record<MuscleId, keyof typeof DEMO_LEVEL>> = {
  quads: 'high',
  adductors: 'high',
  abductors: 'moderate',
  chest: 'moderate',
  front_delts: 'light',
  triceps: 'light',
  biceps: 'ready',
  abs: 'ready',
  side_delts: 'ready',
};

/**
 * El mapa muscular de verdad, con datos de ejemplo. Empieza sin músculo elegido y con un pulso que
 * invita a tocar: como la demo jugable de un juego, al tocar ya estás dentro de la app.
 */
function BodyVisual({ onTouch }: { onTouch: () => void }) {
  const [muscle, setMuscle] = useState<MuscleId | null>(null);
  const level = muscle ? DEMO_LEVEL[DEMO_BODY[muscle] ?? 'ready'] : null;
  return (
    <div className="flex w-full items-center gap-3">
      <div className="relative shrink-0">
        <BodyMap
          view="front"
          fill={(m) => (DEMO_BODY[m] ? DEMO_LEVEL[DEMO_BODY[m]!].color : 'var(--body-base)')}
          glow={(m) => DEMO_BODY[m] === 'high' || DEMO_BODY[m] === 'moderate'}
          selected={muscle}
          onSelect={(m) => {
            setMuscle(m);
            onTouch();
          }}
          className="h-[270px] w-auto"
          label="Figura de ejemplo: toca un músculo"
        />
        {!muscle ? (
          // Pulso sobre el cuádriceps: «toca aquí».
          <motion.span
            aria-hidden
            className="pointer-events-none absolute top-[60%] left-[38%] size-8 rounded-full border-2 border-white/80"
            animate={{ scale: [0.6, 1.4], opacity: [0.9, 0] }}
            transition={{ duration: 1.3, repeat: Infinity, ease: 'easeOut' }}
          />
        ) : null}
      </div>
      <AnimatePresence mode="wait">
        {level && muscle ? (
          <motion.div key={muscle} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="min-w-0 flex-1 rounded-[20px] bg-surface-2 p-3.5">
            <p className="text-micro font-bold tracking-[0.12em] uppercase" style={{ color: level.color }}>
              {level.label}
            </p>
            <p className="mt-1 text-headline leading-tight font-bold text-text">{t.muscles[muscle]}</p>
            <p className="mt-1 text-caption text-text-2">{level.when}</p>
            <p className="mt-2 text-micro text-text-3">{level.hint}</p>
          </motion.div>
        ) : (
          <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-w-0 flex-1 rounded-[20px] border-2 border-dashed border-accent/50 p-3.5 text-center">
            <Hand className="mx-auto size-7 text-accent" aria-hidden />
            <p className="mt-2 text-caption font-semibold text-text">Toca un músculo</p>
            <p className="mt-0.5 text-micro text-text-3">y mira cómo está</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const DEMO_RINGS: Ring[] = [
  { key: 'days', value: 3, target: 4, targetSource: 'profile' },
  { key: 'minutes', value: 150, target: 200, targetSource: 'plan' },
  { key: 'goals', value: 2, target: 2, targetSource: 'custom' },
];

/** Anillos de la semana y una medalla que se gira con el dedo. */
function HabitVisual() {
  return (
    <div className="flex w-full items-center justify-around gap-2">
      <div className="flex flex-col items-center">
        <RingsGraphic rings={DEMO_RINGS} size={120} />
        <p className="mt-2 text-caption font-semibold text-text-2 tabular">3/4 días</p>
      </div>
      <div className="flex flex-col items-center">
        <Medal3D icon="flame" tier="gold" size={118} label="Medalla de ejemplo: Constancia, oro" back={{ title: 'Oro', detail: '12 semanas' }} introDelay={0.5} floor={false} className="py-0 text-text-3" />
      </div>
    </div>
  );
}

interface Slide {
  pain: string;
  title: string;
  body: string;
  visual: ReactNode | ((onTouch: () => void) => ReactNode);
  /** Hay que tocar la maqueta antes de seguir (la demo jugable). */
  mustTouch?: boolean;
  /** La maqueta se arrastra (la medalla): el deslizar entre pantallas se hace con los botones. */
  noSwipe?: boolean;
}

/**
 * Orden de un día de entreno: antes (qué toca), durante (cuánto levantaste), después (cómo
 * quedó tu cuerpo) y la semana entera (volver). La del cuerpo se juega: hay que tocarla.
 */
const SLIDES: Slide[] = [
  {
    pain: '«Llego al gym y no sé qué hacer.»',
    title: 'Atlas te dice qué toca hoy.',
    body: 'Te prepara la semana con tu tiempo y tu material, y la reajusta si un día no puedes.',
    visual: <PlanVisual />,
  },
  {
    pain: '«¿Cuánto levanté la última vez?»',
    title: 'Lo recuerda por ti.',
    body: 'Tu última sesión aparece al apuntar y Atlas te propone cuánto subir.',
    visual: <MemoryVisual />,
  },
  {
    pain: '«¿Puedo hacer pierna hoy o aún estoy cargado?»',
    title: 'Tu cuerpo, de un vistazo.',
    body: 'Cuánto cargaste cada músculo y cuándo estará listo, según tus series reales.',
    visual: (onTouch) => <BodyVisual onTouch={onTouch} />,
    mustTouch: true,
  },
  {
    pain: '«Empiezo con ganas y a las dos semanas lo dejo.»',
    title: 'Ganas de volver cada semana.',
    body: 'Objetivos, rachas y medallas que solo se ganan entrenando de verdad.',
    visual: <HabitVisual />,
    noSwipe: true,
  },
];

export function ValueSlides({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [touched, setTouched] = useState(false);
  const last = index === SLIDES.length - 1;
  const slide = SLIDES[index]!;
  const locked = !!slide.mustTouch && !touched;

  const go = (next: number) => {
    if (next < 0) return onBack();
    if (next > index && locked) return;
    if (next >= SLIDES.length) return onDone();
    setDirection(next > index ? 1 : -1);
    setIndex(next);
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60 || info.velocity.x < -400) go(index + 1);
    else if (info.offset.x > 60 || info.velocity.x > 400) go(index - 1);
  };

  return (
    <>
      <StepTopBar
        onBack={() => go(index - 1)}
        trailing={
          <button type="button" onClick={onDone} className="h-11 px-1 text-body font-semibold text-text-2 active:text-text">
            Saltar
          </button>
        }
      />
      <AnimatePresence mode="wait" custom={direction} initial={false}>
        <motion.div
          key={index}
          custom={direction}
          initial={{ opacity: 0, x: direction * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -40 }}
          transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
          drag={slide.noSwipe ? false : 'x'}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onDragEnd={onDragEnd}
          className="flex flex-1 touch-pan-y flex-col justify-center pt-4 pb-2"
        >
          <div className="flex min-h-[290px] items-center rounded-[28px] border border-border bg-surface p-4 shadow-card">{typeof slide.visual === 'function' ? slide.visual(() => setTouched(true)) : slide.visual}</div>
          <p className="mt-8 text-body font-medium text-text-3 italic">{slide.pain}</p>
          <h1 className="mt-2 text-[1.875rem] leading-[1.08] font-bold tracking-[-0.04em] text-balance text-text">{slide.title}</h1>
          <p className="mt-3 text-body text-text-2">{slide.body}</p>
        </motion.div>
      </AnimatePresence>
      <StepFooter>
        <div className="mb-4 flex justify-center gap-2" aria-label={`Pantalla ${index + 1} de ${SLIDES.length}`}>
          {SLIDES.map((s, i) => (
            <button
              key={s.title}
              type="button"
              aria-label={`Ir a la pantalla ${i + 1}`}
              onClick={() => go(i)}
              className={cn('h-2 rounded-full transition-all duration-300', i === index ? 'w-6 bg-accent' : 'w-2 bg-surface-3')}
            />
          ))}
        </div>
        <Button size="lg" block disabled={locked} onClick={() => go(index + 1)}>
          {locked ? 'Toca un músculo para seguir' : last ? 'Me interesa' : 'Siguiente'}
        </Button>
      </StepFooter>
    </>
  );
}
