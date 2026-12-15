import type { ReactNode } from 'react';
import { Check, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Exercise } from '@/domain/types';
import { exerciseSubtitle } from '../exerciseText';
import { cn } from '@/lib/cn';
import { ExerciseVisual } from './ExerciseVisual';

export function ExerciseRow({
  exercise,
  favorite,
  selected,
  to,
  onSelect,
  trailing,
  detail,
  tint = true,
}: {
  exercise: Exercise;
  favorite?: boolean;
  selected?: boolean;
  to?: string;
  onSelect?: () => void;
  trailing?: ReactNode;
  /** Sustituye la línea secundaria (por defecto, músculos y equipamiento). */
  detail?: ReactNode;
  /** Tiñe la fila al seleccionarla (desactívalo si lo hace el contenedor, p. ej. con el botón (i)). */
  tint?: boolean;
}) {
  const content = (
    <>
      <ExerciseVisual exercise={exercise} />
      <span className="min-w-0 flex-1 text-left">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-semibold text-text">{exercise.nameEs}</span>
          {favorite ? <Star className="size-3.5 shrink-0 fill-warning text-warning" aria-label="Favorito" /> : null}
          {exercise.source === 'custom' ? (
            <span className="shrink-0 rounded-full bg-surface-2 px-1.5 py-0.5 text-[0.625rem] font-bold tracking-wide text-text-2 uppercase">Propio</span>
          ) : null}
        </span>
        <span className="mt-0.5 block truncate text-caption text-text-2">{detail ?? exerciseSubtitle(exercise)}</span>
      </span>
      {onSelect ? (
        <span
          className={cn(
            'flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
            selected ? 'border-accent bg-accent text-accent-text' : 'border-border-strong',
          )}
          aria-hidden
        >
          {selected ? <Check className="size-3.5" strokeWidth={3} /> : null}
        </span>
      ) : null}
      {trailing}
    </>
  );
  const cls = cn('flex min-h-16 w-full items-center gap-3 px-4 py-2 transition-colors active:bg-surface-2', selected && tint && 'bg-accent/[0.06]');
  if (onSelect) {
    return (
      <button type="button" className={cls} onClick={onSelect} aria-pressed={selected}>
        {content}
      </button>
    );
  }
  if (to) {
    return (
      <Link to={to} className={cls}>
        {content}
      </Link>
    );
  }
  return <div className={cls}>{content}</div>;
}
