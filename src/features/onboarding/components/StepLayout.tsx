import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/cn';
import { IconButton } from '@/ui';

/** Barra superior del onboarding: volver, progreso segmentado y acción secundaria. */
export function StepTopBar({
  onBack,
  progress,
  trailing,
}: {
  onBack?: () => void;
  /** Paso actual y total; se omite en pantallas sin progreso. */
  progress?: { current: number; total: number };
  trailing?: ReactNode;
}) {
  return (
    <div className="flex h-11 items-center gap-3">
      {onBack ? (
        <IconButton label="Atrás" onClick={onBack} className="-ml-2.5">
          <ChevronLeft className="size-6" />
        </IconButton>
      ) : (
        <span className="size-11 shrink-0" />
      )}
      <div className="flex flex-1 justify-center">
        {progress ? (
          <div
            className="flex w-full max-w-[200px] gap-1.5"
            role="progressbar"
            aria-label="Progreso"
            aria-valuemin={1}
            aria-valuemax={progress.total}
            aria-valuenow={progress.current}
          >
            {Array.from({ length: progress.total }, (_, i) => (
              <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-surface-3">
                <span
                  className={cn('block h-full rounded-full bg-accent transition-[width] duration-500 ease-out', i < progress.current ? 'w-full' : 'w-0')}
                />
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="flex min-w-11 justify-end">{trailing}</div>
    </div>
  );
}

/** Pie fijo con la acción principal, siempre al alcance del pulgar. */
export function StepFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'sticky bottom-0 mt-auto flex flex-col gap-2 bg-gradient-to-t from-bg from-75% to-transparent pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function StepTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div>
      <h1 className="text-[1.75rem] leading-[1.1] font-bold tracking-[-0.035em] text-balance text-text">{children}</h1>
      {sub ? <p className="mt-2 text-body text-text-2">{sub}</p> : null}
    </div>
  );
}

/** Tarjeta seleccionable grande (respuesta de una pregunta). */
export function ChoiceCard({
  selected,
  onClick,
  icon,
  title,
  description,
  layout = 'row',
}: {
  selected: boolean;
  onClick: () => void;
  icon: ReactNode;
  title: string;
  description?: string;
  layout?: 'row' | 'tile';
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'relative flex w-full rounded-[22px] border text-left transition-[background-color,border-color,transform] duration-200 active:scale-[0.98]',
        layout === 'tile' ? 'min-h-[112px] flex-col justify-between gap-3 p-4' : 'items-center gap-4 p-4',
        selected ? 'border-accent bg-accent-soft' : 'border-border bg-surface',
      )}
    >
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-[14px] transition-colors',
          selected ? 'bg-accent text-accent-text' : 'bg-surface-2 text-text-2',
        )}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-body leading-tight font-semibold text-text">{title}</span>
        {description ? <span className="mt-1 block text-caption text-text-2">{description}</span> : null}
      </span>
    </button>
  );
}
