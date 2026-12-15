import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';

/**
 * Ajuste numérico ligero: la cifra grande con su unidad debajo y dos botones redondos discretos.
 * Para fijar objetivos dentro de una fila, sin el peso visual de una caja con bordes.
 */
export function InlineStepper({
  value,
  onChange,
  label,
  unit,
  min = 0,
  max = 9999,
  step = 1,
  className,
  unitInline = false,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  /** La unidad junto al número («150 s») en vez de debajo. */
  unitInline?: boolean;
}) {
  const set = (v: number) => {
    const next = Math.min(max, Math.max(min, v));
    if (next === value) return;
    haptic('light');
    onChange(next);
  };
  const btn = 'flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-2 transition-transform active:scale-90 active:text-text disabled:opacity-30';
  return (
    <div className={cn('flex items-center gap-2', className)} role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => set(value - step)} disabled={value <= min} aria-label={`Reducir ${label}`}>
        <Minus className="size-4" strokeWidth={2.5} />
      </button>
      <span className={cn('flex min-w-12 items-center justify-center leading-none', unitInline ? 'flex-row items-baseline gap-1' : 'flex-col')} aria-live="polite">
        <span className="text-[1.375rem] font-bold tracking-[-0.03em] text-text tabular">{value}</span>
        {unit ? <span className={cn('font-semibold text-text-3', unitInline ? 'text-body' : 'mt-0.5 text-[0.625rem] tracking-[0.08em] uppercase')}>{unit}</span> : null}
      </span>
      <button type="button" className={btn} onClick={() => set(value + step)} disabled={value >= max} aria-label={`Aumentar ${label}`}>
        <Plus className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}
