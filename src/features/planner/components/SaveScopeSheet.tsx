import { CalendarDays, Repeat } from 'lucide-react';
import { weekdayOf } from '@/domain/dates';
import type { DateKey } from '@/domain/types';
import { t } from '@/i18n/es';
import { formatDateKey } from '@/lib/format';
import { Sheet } from '@/ui';
import { weekdayPlural } from '../planText';

/**
 * Al guardar una sesión que viene de tu plan: ¿es un cambio puntual o cambia tu plan? Dos
 * opciones grandes y claras, cada una diciendo qué pasa con el resto de semanas.
 */
export function SaveScopeSheet({ open, date, onClose, onPick }: { open: boolean; date: DateKey; onClose: () => void; onPick: (scope: 'this' | 'plan') => void }) {
  const weekday = weekdayPlural(t.weekdays[weekdayOf(date)] ?? '');
  const options = [
    { scope: 'this' as const, icon: CalendarDays, title: `Solo el ${formatDateKey(date, "EEEE d 'de' MMMM")}`, body: 'Un cambio puntual. Tu plan semanal sigue igual y la semana que viene vuelve la de siempre.' },
    { scope: 'plan' as const, icon: Repeat, title: `Todos los ${weekday}`, body: 'Cambia tu plan semanal: desde hoy, cada semana será así.' },
  ];
  return (
    <Sheet open={open} onClose={onClose} title="¿Dónde guardas los cambios?">
      <div className="space-y-2.5">
        {options.map((o) => (
          <button
            key={o.scope}
            type="button"
            onClick={() => onPick(o.scope)}
            className="flex w-full items-start gap-3.5 rounded-[20px] border border-border bg-surface/70 p-4 text-left transition-colors active:border-accent active:bg-accent-soft"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[13px] bg-accent-soft text-accent">
              <o.icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold text-text first-letter:uppercase">{o.title}</span>
              <span className="mt-0.5 block text-caption leading-snug text-text-2">{o.body}</span>
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
