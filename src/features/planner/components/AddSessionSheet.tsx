import { CalendarDays, Repeat } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { weekdayOf } from '@/domain/dates';
import type { DateKey } from '@/domain/types';
import { t } from '@/i18n/es';
import { formatDateKey } from '@/lib/format';
import { Sheet } from '@/ui';

/** Pregunta si la nueva sesión se repite cada semana o es solo para ese día. */
export function AddSessionSheet({ date, onClose }: { date: DateKey | null; onClose: () => void }) {
  const navigate = useNavigate();
  const weekday = date ? weekdayOf(date) : 0;
  const go = (url: string) => {
    onClose();
    navigate(url);
  };
  return (
    <Sheet open={date !== null} onClose={onClose} title="Nueva sesión" description={date ? formatDateKey(date) : undefined}>
      <div className="space-y-2.5">
        <button type="button" onClick={() => go(`/plan/editor?weekday=${weekday}`)} className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-left active:bg-surface-2">
          <Repeat className="size-5 shrink-0 text-accent" aria-hidden />
          <span>
            <span className="block font-semibold text-text">Cada {t.weekdays[weekday]?.toLowerCase()}</span>
            <span className="block text-caption text-text-2">Se añade a tu plan semanal y se repite todas las semanas.</span>
          </span>
        </button>
        <button type="button" onClick={() => go(`/plan/editor?date=${date}`)} className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-left active:bg-surface-2">
          <CalendarDays className="size-5 shrink-0 text-accent" aria-hidden />
          <span>
            <span className="block font-semibold text-text">Solo este día</span>
            <span className="block text-caption text-text-2">Una sesión puntual que no modifica tu plan.</span>
          </span>
        </button>
      </div>
    </Sheet>
  );
}
