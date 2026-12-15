import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Insight } from '@/domain/coach';
import { cn } from '@/lib/cn';

const DOT = { warning: 'bg-warning', positive: 'bg-success', info: 'bg-accent' } as const;

/**
 * Una observación de Atlas en una línea: el titular con su color. Al tocarla se despliega lo que
 * significa, los datos en los que se basa y, si la hay, la acción que propone.
 */
export function InsightRow({ insight, open, onToggle }: { insight: Insight; open: boolean; onToggle: () => void }) {
  return (
    <div>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left active:bg-surface-2">
        <span className={cn('size-2 shrink-0 rounded-full', DOT[insight.severity])} aria-hidden />
        <span className="min-w-0 flex-1 leading-snug font-semibold text-text">{insight.title}</span>
        <ChevronDown className={cn('size-4 shrink-0 text-text-3 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }} className="overflow-hidden">
            <div className="px-4 pb-4 pl-9">
              <p className="text-caption text-text-2">{insight.message}</p>
              <ul className="mt-2 space-y-1 border-l-2 border-border pl-3 text-caption text-text-3">
                {insight.evidence.map((e) => (
                  <li key={e} className="tabular">{e}</li>
                ))}
              </ul>
              {insight.action ? (
                <Link to={insight.action.to} className="mt-3 inline-flex h-8 items-center rounded-full bg-accent-soft px-3 text-caption font-semibold text-accent active:opacity-80">
                  {insight.action.label}
                </Link>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
