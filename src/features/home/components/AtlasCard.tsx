import { useState } from 'react';
import { ChevronDown, ChevronRight, PersonStanding } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AtlasBrief } from '@/domain/atlasBrief';
import { recoveringMuscles } from '@/domain/bodyStatus';
import { t } from '@/i18n/es';
import { useBodyStatus } from '@/features/anatomy/hooks/useBodyStatus';
import { useTrainingData } from '@/features/coach/hooks/useCoach';
import { cn } from '@/lib/cn';
import { Mascot, MASCOT_NAME } from '@/ui/Mascot';

/** Atlas en el inicio: una frase con datos reales, su porqué, un acceso directo y cómo está tu cuerpo. */
export function AtlasCard({ brief }: { brief: AtlasBrief }) {
  const [open, setOpen] = useState(false);
  const body = useBodyStatus();
  const data = useTrainingData();
  const hasHistory = !!data?.workouts.some((w) => w.status === 'completed');
  const recovering = body ? recoveringMuscles(body) : [];
  const bodyLine = recovering.length === 0 ? 'Cuerpo listo' : recovering.length === 1 ? `${t.muscles[recovering[0]!.muscle]} recuperando` : `${recovering.length} recuperando`;
  // La flecha viaja pegada a la última palabra para no quedarse sola en una línea.
  const words = brief.text.split(' ');
  const lastWord = words.pop();
  return (
    <section aria-label={`${MASCOT_NAME}, tu coach`} className="rounded-[24px] border border-border bg-surface/70 p-4">
      <div className="flex gap-3.5">
        <Mascot mood={brief.mood} className="size-11" float={false} />
        <div className="min-w-0 flex-1">
          <p className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{MASCOT_NAME}</p>
          <Link to={brief.to} className="mt-1 block text-body font-medium text-text active:opacity-70">
            {words.join(' ')}{' '}
            <span className="whitespace-nowrap">
              {lastWord}
              <ChevronRight className="ml-0.5 inline size-4 align-[-2px] text-accent" aria-hidden />
            </span>
          </Link>
          <div className="mt-2 flex items-center gap-3">
            {brief.evidence?.length ? (
              <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-9 shrink-0 items-center gap-1 text-caption font-semibold text-text-2">
                Por qué
                <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
              </button>
            ) : null}
            {hasHistory && body ? (
              <Link
                to="/progreso"
                className="ml-auto flex min-h-9 min-w-0 items-center gap-1.5 rounded-full border border-border bg-bg/40 px-3 text-caption text-text-2 active:bg-surface-2"
                aria-label={`Tu cuerpo: ${bodyLine}. Ver cuerpo`}
              >
                <PersonStanding className={cn('size-4 shrink-0', recovering.length ? 'text-warning' : 'text-accent')} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{bodyLine}</span>
                <ChevronRight className="size-3.5 shrink-0 text-text-3" aria-hidden />
              </Link>
            ) : null}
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
