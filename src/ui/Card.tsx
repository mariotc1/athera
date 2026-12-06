import type { HTMLAttributes, ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-[24px] border border-border/80 bg-surface shadow-card', className)} {...rest} />;
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <h3 className="text-headline font-semibold tracking-[-0.015em] text-text">{title}</h3>
        {subtitle ? <p className="mt-0.5 text-caption text-text-2">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Fila de lista navegable o pulsable. */
export function ListRow({
  icon,
  title,
  subtitle,
  trailing,
  to,
  onClick,
  className,
  chevron = true,
}: {
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  to?: string;
  onClick?: () => void;
  className?: string;
  chevron?: boolean;
}) {
  const body = (
    <>
      {icon ? <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-text-2">{icon}</span> : null}
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate font-medium text-text">{title}</span>
        {subtitle ? <span className="mt-0.5 block truncate text-caption text-text-2">{subtitle}</span> : null}
      </span>
      {trailing}
      {chevron && (to || onClick) ? <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden /> : null}
    </>
  );
  const cls = cn('flex min-h-14 w-full items-center gap-3 px-4 py-2.5 transition-colors active:bg-surface-2', className);
  if (to) {
    return (
      <Link to={to} className={cls}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
}

export function SectionTitle({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-2.5 flex items-end justify-between gap-3 px-1', className)}>
      <h2 className="text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-text-3">{children}</h2>
      {action}
    </div>
  );
}
