import { useState } from 'react';
import { cn } from '@/lib/cn';

/**
 * Celda numérica optimizada para el gimnasio: teclado decimal, acepta coma o punto y
 * guarda en cuanto el valor es válido (no hay que pulsar "guardar"). El `placeholder` muestra
 * en gris la sugerencia que se aplicará si se completa la serie sin escribir.
 */
export function NumericCell({
  value,
  onCommit,
  label,
  placeholder,
  decimals = true,
  completed,
  max = 9999,
}: {
  value: number | null;
  onCommit: (value: number | null) => void;
  label: string;
  placeholder?: string;
  decimals?: boolean;
  completed?: boolean;
  max?: number;
}) {
  const format = (v: number | null) => (v === null ? '' : String(Math.round(v * 100) / 100).replace('.', ','));
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? format(value);

  const parse = (raw: string): number | null | undefined => {
    const clean = raw.replace(',', '.').trim();
    if (clean === '') return null;
    if (!/^\d*\.?\d*$/.test(clean)) return undefined;
    const n = Number(clean);
    if (!Number.isFinite(n) || n < 0 || n > max) return undefined;
    return decimals ? n : Math.round(n);
  };

  return (
    <input
      aria-label={label}
      inputMode={decimals ? 'decimal' : 'numeric'}
      enterKeyHint="done"
      autoComplete="off"
      value={shown}
      placeholder={placeholder ?? '—'}
      onFocus={(e) => {
        setDraft(format(value));
        // iOS ignora select() dentro del propio foco: se selecciona en el siguiente ciclo para
        // que lo que escribas sustituya al valor en lugar de añadirse detrás.
        // Si ya has empezado a escribir cuando llega, no se toca: seleccionar se comería tu primera tecla.
        const el = e.currentTarget;
        const initial = el.value;
        window.setTimeout(() => {
          if (document.activeElement === el && el.value === initial && initial) el.setSelectionRange(0, initial.length);
        }, 0);
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        const n = parse(raw);
        if (n !== undefined && !raw.endsWith(',') && !raw.endsWith('.')) onCommit(n);
      }}
      onBlur={() => {
        const n = parse(draft ?? '');
        if (n !== undefined && n !== value) onCommit(n);
        setDraft(null);
      }}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      className={cn(
        'tabular h-11 w-full min-w-0 rounded-xl border text-center text-[1.0625rem] font-semibold transition-colors placeholder:font-medium placeholder:text-text-3 focus:border-accent focus:bg-surface focus:outline-none',
        completed ? 'border-transparent bg-transparent text-text' : 'border-border bg-surface-2 text-text',
      )}
    />
  );
}
