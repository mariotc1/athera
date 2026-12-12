import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SessionTemplate, TrainingPlan, Weekday } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { shortSessionName } from '../planText';

const WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/**
 * Tu semana tipo de un vistazo (lo que se repite cada semana) y la puerta para editarla.
 * Sustituye a una fila de texto: se ve qué días entrenas y qué toca cada uno.
 */
export function WeekTemplateCard({ plan, templates }: { plan: TrainingPlan; templates: SessionTemplate[] }) {
  const training = new Set(templates.map((x) => x.weekday)).size;
  return (
    <Link to="/plan/semanal" className="block rounded-[24px] border border-border bg-surface/70 p-4 active:bg-surface-2" aria-label={`Editar mi semana tipo: ${plan.name}`}>
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="block text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Tu semana tipo</span>
          <span className="mt-0.5 block truncate font-semibold text-text">{plan.name}</span>
        </span>
        <span className="flex items-center gap-0.5 text-caption font-semibold text-accent">
          Editar
          <ChevronRight className="size-4" aria-hidden />
        </span>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1" aria-hidden>
        {WEEKDAYS.map((d) => {
          const day = templates.filter((x) => x.weekday === d);
          const first = day[0];
          return (
            <div key={d} className="flex flex-col items-center gap-1">
              <span className="text-[0.625rem] font-semibold text-text-3">{t.weekdaysInitial[d]}</span>
              <span
                className={cn(
                  'flex h-9 w-full items-center justify-center overflow-hidden rounded-[10px] px-0.5 text-[0.5625rem] leading-none font-bold',
                  first ? (first.kind === 'cardio' ? 'bg-[var(--ring-sets)] text-[#08151a]' : 'bg-accent text-accent-text') : 'bg-surface-2 text-text-3',
                )}
              >
                <span className="truncate">{first ? shortSessionName(first.name) : '—'}</span>
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-2.5 text-caption text-text-2">
        {training} {training === 1 ? 'día' : 'días'} de entreno · {7 - training} de descanso · se repite cada semana
      </p>
    </Link>
  );
}
