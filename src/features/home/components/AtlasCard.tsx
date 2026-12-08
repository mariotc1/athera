import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AtlasBrief } from '@/domain/atlasBrief';
import { cn } from '@/lib/cn';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';

/** Atlas en el inicio: una frase con datos reales, su porqué y un acceso directo. */
export function AtlasCard({ brief }: { brief: AtlasBrief }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-label={`${MASCOT_NAME}, tu coach`} className="rounded-[24px] border border-border bg-surface/70 p-4">
      <div className="flex gap-3.5">
        <Mascot mood={brief.mood} className="size-12" float={false} />
        <div className="min-w-0 flex-1">
          <p className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{MASCOT_NAME}</p>
          <p className="mt-1 text-body font-medium text-text">{brief.text}</p>
          <div className="mt-2 flex items-center gap-4">
            {brief.evidence?.length ? (
              <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-8 items-center gap-1 text-caption font-semibold text-text-2">
                Por qué
                <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
              </button>
            ) : null}
            <Link to={brief.to} className="flex min-h-8 items-center gap-0.5 text-caption font-semibold text-accent">
              Ver más <ChevronRight className="size-3.5" aria-hidden />
            </Link>
          </div>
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
