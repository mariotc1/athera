import { motion } from 'motion/react';
import type { BodyFigure, MuscleId } from '@/domain/types';
import { cn } from '@/lib/cn';
import { BodyMap } from '@/features/anatomy/BodyMap';

const OPTIONS: { value: BodyFigure; label: string }[] = [
  { value: 'male', label: 'Hombre' },
  { value: 'female', label: 'Mujer' },
];
/** Unos músculos encendidos para que la miniatura se lea como el mapa de la app. */
const LIT: MuscleId[] = ['chest', 'front_delts', 'side_delts', 'biceps', 'abs', 'quads'];

/** Elegir figura con dos miniaturas del mapa muscular; la elegida se enciende. */
export function FigurePicker({ value, onChange }: { value: BodyFigure; onChange: (v: BodyFigure) => void }) {
  return (
    <div role="radiogroup" aria-label="Figura del mapa muscular" className="mt-3 grid grid-cols-2 gap-3">
      {OPTIONS.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn('relative flex items-center gap-3 overflow-hidden rounded-[20px] border-2 py-2 pr-3 pl-1 text-left transition-colors', on ? 'border-accent bg-accent-soft' : 'border-border bg-surface/70')}
          >
            <motion.span className="block h-[5.75rem] w-12 shrink-0" animate={{ scale: on ? 1 : 0.92, opacity: on ? 1 : 0.55 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }}>
              <BodyMap
                view="front"
                figure={o.value}
                interactive={false}
                fill={(m) => (on && LIT.includes(m) ? 'var(--accent)' : 'var(--body-base)')}
                glow={(m) => on && LIT.includes(m)}
                viewBox="20 0 160 425"
                className="h-full w-full"
                label=""
              />
            </motion.span>
            <span className={cn('text-body font-semibold', on ? 'text-text' : 'text-text-2')}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
