import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AtlasBrief } from '@/domain/atlasBrief';
import { cn } from '@/lib/cn';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';

/** Atlas en el inicio: una frase breve con datos reales, su porqué y un acceso directo. */
export function AtlasCard({ brief }: { brief: AtlasBrief }) {
  const [open, setOpen] = useState(false);
  // La flecha viaja pegada a la última palabra para no quedarse sola en una línea.
  const words = brief.text.split(' ');
  const lastWord = words.pop();
  return (
    <section aria-label={`${MASCOT_NAME}, tu coach`} className="rounded-[24px] border border-border bg-surface/70 p-4">
      <div className="flex gap-3.5">
        <Mascot mood={brief.mood} className="size-10" float={false} />
        <div className="min-w-0 flex-1">
          <p className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{MASCOT_NAME}</p>
          <Link to={brief.to} className="mt-1 block text-[0.9375rem] leading-snug font-medium text-text active:opacity-70">
            {words.join(' ')}{' '}
            <span className="whitespace-nowrap">
              {lastWord}
              <ChevronRight className="ml-0.5 inline size-4 align-[-2px] text-accent" aria-hidden />
            </span>
          </Link>
          {brief.evidence?.length ? (
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-1 flex min-h-9 items-center gap-1 text-caption font-semibold text-text-2">
              Por qué
              <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
            </button>
          ) : null}
          {open && brief.evidence ? (
            <ul className="mt-1 space-y-1 border-l-2 border-border pl-3 text-caption text-text-2">
              {brief.evidence.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
