import type { DayActivity } from '@/domain/activity';
import { monthGrid } from '@/domain/activity';
import type { DateKey } from '@/domain/types';
import { t } from '@/i18n/es';
import { formatDateKey } from '@/lib/format';
import { cn } from '@/lib/cn';

/** Intensidad del día por volumen: del lima suave al lima pleno. */
const HEAT = ['', 'bg-accent/25 text-text', 'bg-accent/45 text-text', 'bg-accent/75 text-accent-text', 'bg-accent text-accent-text shadow-[0_0_14px_-2px_var(--accent)]'];

/**
 * El mes como cuadrícula: los días entrenados se encienden en lima (más intenso con más volumen),
 * hoy lleva un aro y el día elegido un contorno. Sin leyendas: lo encendido es lo entrenado.
 */
export function MonthCalendar({
  year,
  month,
  activity,
  selected,
  onSelect,
  today,
}: {
  year: number;
  month: number;
  activity: Map<DateKey, DayActivity>;
  selected: DateKey | null;
  onSelect: (d: DateKey) => void;
  today: DateKey;
}) {
  const grid = monthGrid(year, month);
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  return (
    <div className="grid grid-cols-7 gap-x-1.5 gap-y-2 text-center" role="grid" aria-label="Calendario de entrenos">
      {t.weekdaysInitial.map((d, i) => (
        <span key={i} className="pb-0.5 text-micro font-semibold text-text-3" role="columnheader">
          {d}
        </span>
      ))}
      {grid.map((d) => {
        const a = activity.get(d);
        const inMonth = d.startsWith(prefix);
        const trained = !!a?.workoutIds.length;
        const level = trained ? Math.max(1, a!.level) : 0;
        return (
          <button
            key={d}
            type="button"
            role="gridcell"
            aria-selected={selected === d}
            aria-label={`${formatDateKey(d)}${trained ? `: ${a!.workoutIds.length} entrenamiento${a!.workoutIds.length > 1 ? 's' : ''}` : ''}`}
            onClick={() => onSelect(d)}
            className={cn(
              'tabular relative mx-auto flex aspect-square w-full max-w-11 items-center justify-center rounded-full text-caption font-semibold transition-colors',
              !inMonth && 'opacity-30',
              level ? HEAT[level] : 'text-text-2',
              d === today && !level && 'ring-2 ring-accent/60 ring-inset',
              selected === d && 'outline-2 outline-offset-2 outline-text',
            )}
          >
            {Number(d.slice(8))}
          </button>
        );
      })}
    </div>
  );
}
