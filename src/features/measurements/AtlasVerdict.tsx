import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { BodyAnalysis, BodyFinding, BodyTone } from '@/domain/bodyAnalysis';
import { cn } from '@/lib/cn';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';

const BORDER: Record<BodyTone, string> = { good: 'border-success/35', bad: 'border-warning/45', neutral: 'border-border' };
const BAR: Record<BodyTone, string> = { good: 'bg-success', bad: 'bg-warning', neutral: 'bg-border-strong' };
const PILL: Record<BodyTone, string> = { good: 'bg-success-soft text-success', bad: 'bg-warning-soft text-warning', neutral: 'bg-surface-2 text-text-2' };
const TITLE: Record<BodyTone, string> = { good: 'text-success', bad: 'text-warning', neutral: 'text-text' };

/** Un hallazgo: qué pasa, sus cifras y qué hacer; el porqué completo, al tocarlo. */
function FindingRow({ finding }: { finding: BodyFinding }) {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full gap-3 px-4 py-3 text-left active:bg-surface-2">
        <span className={cn('w-[3px] shrink-0 self-stretch rounded-full', BAR[finding.tone])} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="text-body leading-tight font-semibold text-text">{finding.short}</span>
            <ChevronDown className={cn('size-4 shrink-0 text-text-3 transition-transform', open && 'rotate-180')} aria-hidden />
          </span>
          {finding.facts.length ? (
            <span className="mt-2 flex flex-wrap gap-1.5">
              {finding.facts.map((fa) => (
                <span key={fa.label} className={cn('rounded-full px-2 py-0.5 text-micro font-semibold tabular', PILL[fa.tone])}>
                  {fa.label}
                </span>
              ))}
            </span>
          ) : null}
          {finding.todo ? (
            <span className="mt-2 flex items-start gap-1.5 text-caption leading-snug font-medium text-text">
              <ArrowRight className="mt-[3px] size-3.5 shrink-0 text-accent" strokeWidth={2.5} aria-hidden />
              {finding.todo}
            </span>
          ) : null}
          {open ? <span className="mt-2 block text-caption leading-snug text-text-2">{finding.text}</span> : null}
        </span>
      </button>
    </li>
  );
}

/** Atlas, en grande: su veredicto y cada hallazgo con sus cifras y qué hacer. */
export function AtlasVerdict({ analysis }: { analysis: BodyAnalysis }) {
  return (
    <section aria-label={`${MASCOT_NAME}: ${analysis.title}`} className={cn('overflow-hidden rounded-[24px] border bg-surface/70', BORDER[analysis.tone])}>
      <div className="flex items-center gap-3 px-4 pt-3.5 pb-3">
        <Mascot mood={analysis.mood} className="size-10" float={false} />
        <div className="min-w-0">
          <p className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{MASCOT_NAME}</p>
          <h2 className={cn('text-headline leading-tight font-bold', TITLE[analysis.tone])}>{analysis.title}</h2>
        </div>
      </div>
      <ul className="divide-y divide-border/60 border-t border-border/60">
        {analysis.findings.map((f) => (
          <FindingRow key={f.id} finding={f} />
        ))}
      </ul>
    </section>
  );
}

/** Atlas en una línea, para el perfil: el veredicto y lo primero que ve. */
export function AtlasVerdictRow({ analysis }: { analysis: BodyAnalysis }) {
  const first = analysis.findings[0];
  return (
    <Link to="/perfil/medidas" className="flex items-center gap-2.5 border-t border-border/70 px-3.5 py-2.5 active:bg-surface-2">
      <Mascot mood={analysis.mood} className="size-7" float={false} />
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate text-caption font-semibold', TITLE[analysis.tone])}>{analysis.title}</span>
        {first ? <span className="block truncate text-micro text-text-2">{first.short}{first.todo ? ` · ${first.todo}` : ''}</span> : null}
      </span>
      <ChevronRight className="size-4 shrink-0 text-text-3" aria-hidden />
    </Link>
  );
}
