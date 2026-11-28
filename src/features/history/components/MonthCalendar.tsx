import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DayActivity } from '@/domain/activity';
import { monthGrid } from '@/domain/activity';
import type { DateKey } from '@/domain/types';
import { t } from '@/i18n/es';
import { capitalize, formatDateKey } from '@/lib/format';
import { cn } from '@/lib/cn';
import { IconButton } from '@/ui';

const HEAT = ['', 'bg-[var(--heat-1)]', 'bg-[var(--heat-2)]', 'bg-[var(--heat-3)] text-white', 'bg-[var(--heat-4)] text-white dark:text-[var(--bg)]'];

export function MonthCalendar({
  year,
  month,
  onMonthChange,
  activity,
  selected,
  onSelect,
  today,
}: {
  year: number;
  month: number;
  onMonthChange: (year: number, month: number) => void;
  activity: Map<DateKey, DayActivity>;
  selected: DateKey | null;
  onSelect: (d: DateKey) => void;
  today: DateKey;
}) {
  const grid = monthGrid(year, month);
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const shift = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    onMonthChange(d.getFullYear(), d.getMonth() + 1);
  };
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <IconButton label="Mes anterior" size="sm" variant="secondary" onClick={() => shift(-1)}>
          <ChevronLeft className="size-4.5" />
        </IconButton>
        <p className="font-semibold text-text">{capitalize(formatDateKey(`${prefix}-01`, "MMMM 'de' yyyy"))}</p>
        <IconButton label="Mes siguiente" size="sm" variant="secondary" onClick={() => shift(1)}>
          <ChevronRight className="size-4.5" />
        </IconButton>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center" role="grid" aria-label="Calendario de actividad">
        {t.weekdaysInitial.map((d, i) => (
          <span key={i} className="pb-1 text-micro font-semibold text-text-3" role="columnheader">
            {d}
          </span>
        ))}
        {grid.map((d) => {
          const a = activity.get(d);
          const inMonth = d.startsWith(prefix);
          const level = a?.level ?? 0;
          return (
            <button
              key={d}
              type="button"
              role="gridcell"
              aria-selected={selected === d}
              aria-label={`${formatDateKey(d)}${a?.workoutIds.length ? `: ${a.workoutIds.length} entrenamiento${a.workoutIds.length > 1 ? 's' : ''}` : ''}`}
              onClick={() => onSelect(d)}
              className={cn(
                'tabular relative flex aspect-square items-center justify-center rounded-xl text-caption font-semibold transition-colors',
                inMonth ? 'text-text' : 'text-text-3/50',
                level > 0 ? HEAT[level] : 'bg-surface-2/70',
                a?.kind === 'partial' && 'ring-2 ring-warning ring-inset',
                selected === d && 'outline-2 outline-offset-2 outline-accent',
                d === today && level === 0 && 'ring-2 ring-accent/50 ring-inset',
              )}
            >
              {Number(d.slice(8))}
              {a?.kind === 'cancelled' ? <span className="absolute bottom-1 size-1 rounded-full bg-danger" /> : null}
              {a?.kind === 'missed' ? <span className="absolute bottom-1 size-1 rounded-full bg-warning" /> : null}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-micro text-text-3">
        <span className="flex items-center gap-1">
          Menos
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className="size-2.5 rounded-[3px]" style={{ background: `var(--heat-${l})` }} />
          ))}
          Más
        </span>
        <span className="flex items-center gap-1"><span className="size-2.5 rounded-[3px] ring-2 ring-warning ring-inset" /> Parcial</span>
        <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-danger" /> Cancelada/saltada</span>
        <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-warning" /> Sin registrar</span>
      </div>
    </div>
  );
}
