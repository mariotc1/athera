import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { History, Play, Trophy } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from '@/ui';
import { StepFooter, StepTopBar } from './StepLayout';

/*
 * Tres problemas habituales al entrenar y cómo los resuelve ATHÉRA.
 * Las ilustraciones son maquetas de la interfaz (no datos del usuario).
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
      <p className="mt-3 text-center text-caption font-semibold text-accent">+2,5 kg respecto a la última vez</p>
    </div>
  );
}

function ProgressVisual() {
  return (
    <div className="w-full rounded-[22px] bg-surface-2 p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-caption text-text-2">Sentadilla · 1RM estimado</p>
          <p className="mt-0.5 text-[1.75rem] leading-none font-bold tracking-[-0.03em] text-text tabular">
            92 <span className="text-caption font-semibold text-text-3">kg</span>
          </p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-micro font-bold text-accent-text">
          <Trophy className="size-3.5" aria-hidden />
          Récord
        </span>
      </div>
      <svg viewBox="0 0 280 96" className="mt-4 h-24 w-full" aria-hidden>
        <defs>
          <linearGradient id="ob-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.35" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 80 L40 74 L80 76 L120 60 L160 54 L200 40 L240 30 L280 14 L280 96 L0 96 Z" fill="url(#ob-area)" />
        <motion.path
          d="M0 80 L40 74 L80 76 L120 60 L160 54 L200 40 L240 30 L280 14"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: 'easeOut', delay: 0.15 }}
        />
        <circle cx="280" cy="14" r="5" fill="var(--accent)" />
      </svg>
    </div>
  );
}

interface Slide {
  pain: string;
  title: string;
  body: string;
  visual: ReactNode;
}

const SLIDES: Slide[] = [
  {
    pain: '«Llego al gym y no sé qué hacer.»',
    title: 'Cada día sabrás qué toca.',
    body: 'Tu semana organizada en un plan que se adapta si un día no puedes.',
    visual: <PlanVisual />,
  },
  {
    pain: '«¿Cuánto levanté la última vez?»',
    title: 'ATHÉRA lo recuerda por ti.',
    body: 'Tu sesión anterior aparece justo cuando apuntas. Solo tienes que superarla.',
    visual: <MemoryVisual />,
  },
  {
    pain: '«No sé si estoy avanzando.»',
    title: 'Mira tu progreso, no lo intuyas.',
    body: 'Récords, fuerza y constancia calculados con lo que entrenas de verdad.',
    visual: <ProgressVisual />,
  },
];

export function ValueSlides({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const last = index === SLIDES.length - 1;
  const slide = SLIDES[index]!;

  const go = (next: number) => {
    if (next < 0) return onBack();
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
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onDragEnd={onDragEnd}
          className="flex flex-1 touch-pan-y flex-col justify-center pt-4 pb-2"
        >
          <div className="flex min-h-[290px] items-center rounded-[28px] border border-border bg-surface p-4 shadow-card">{slide.visual}</div>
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
        <Button size="lg" block onClick={() => go(index + 1)}>
          {last ? 'Me interesa' : 'Siguiente'}
        </Button>
      </StepFooter>
    </>
  );
}
