import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Cifra destacada con etiqueta. */
export function Metric({
  label,
  value,
  unit,
  hint,
  icon,
  className,
  size = 'md',
}: {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <div className="flex items-center gap-1.5 text-caption font-medium text-text-2">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span
          className={cn(
            'tabular font-bold tracking-[-0.03em] text-text',
            size === 'lg' ? 'text-[2rem] leading-none' : size === 'sm' ? 'text-headline' : 'text-[1.5rem] leading-tight',
          )}
        >
          {value}
        </span>
        {unit ? <span className="text-caption font-semibold text-text-3">{unit}</span> : null}
      </div>
      {hint ? <div className="mt-0.5 text-caption text-text-3">{hint}</div> : null}
    </div>
  );
}

export function MetricCard(props: Parameters<typeof Metric>[0]) {
  return (
    <div className="rounded-[20px] border border-border bg-surface p-4 shadow-card">
      <Metric {...props} />
    </div>
  );
}
