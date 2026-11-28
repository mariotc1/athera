import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function EmptyState({
  icon,
  title,
  description,
  actions,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-10 text-center', className)}>
      {icon ? (
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">{icon}</div>
      ) : null}
      <h3 className="text-headline font-semibold text-text">{title}</h3>
      {description ? <p className="mt-1.5 max-w-sm text-body text-text-2">{description}</p> : null}
      {actions ? <div className="mt-5 flex w-full max-w-xs flex-col gap-2.5">{actions}</div> : null}
    </div>
  );
}
