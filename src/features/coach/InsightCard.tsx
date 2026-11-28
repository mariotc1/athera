import { useState } from 'react';
import { AlertTriangle, ChevronDown, Info, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Insight } from '@/domain/coach';
import { cn } from '@/lib/cn';

const STYLES = {
  warning: { icon: AlertTriangle, tone: 'bg-warning-soft text-warning' },
  positive: { icon: Sparkles, tone: 'bg-success-soft text-success' },
  info: { icon: Info, tone: 'bg-accent-soft text-accent' },
} as const;

/** Observación del coach con su evidencia desplegable. */
export function InsightCard({ insight, compact }: { insight: Insight; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const { icon: Icon, tone } = STYLES[insight.severity];
  return (
    <article className="rounded-[20px] border border-border bg-surface p-4 shadow-card">
      <div className="flex gap-3">
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', tone)}>
          <Icon className="size-4.5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-text">{insight.title}</h3>
          {!compact ? <p className="mt-1 text-caption text-text-2">{insight.message}</p> : null}
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-2 flex items-center gap-1 text-caption font-semibold text-text-2">
            Por qué lo digo
            <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
          </button>
          {open ? (
            <ul className="mt-1.5 space-y-1 border-l-2 border-border pl-3 text-caption text-text-2">
              {compact ? <li className="text-text">{insight.message}</li> : null}
              {insight.evidence.map((e) => (
                <li key={e} className="tabular">{e}</li>
              ))}
            </ul>
          ) : null}
          {insight.action && !compact ? (
            <Link to={insight.action.to} className="mt-3 inline-flex text-caption font-semibold text-accent">
              {insight.action.label} →
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}
