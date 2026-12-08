import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDaysKey, todayKey, weekDays, weekStartOf } from '@/domain/dates';
import { isActiveSession } from '@/domain/scheduling';
import type { DateKey, ScheduledSession, Workout } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { capitalize, formatDateKey } from '@/lib/format';
import { IconButton } from '@/ui';
import { weekLabel } from '../planText';

type Mark = 'done' | 'missed' | 'planned' | 'rest';

function markOf(sessions: ScheduledSession[], freeDone: boolean, date: DateKey, today: DateKey): Mark {
  if (!sessions.length) return freeDone ? 'done' : 'rest';
  if (sessions.every((s) => s.status === 'completed')) return 'done';
  if (date < today && sessions.some((s) => s.status === 'planned')) return 'missed';
  return 'planned';
}

/** Estilo de cada día (estados excluyentes: `cn` no fusiona clases). */
function dayClass(selected: boolean, isToday: boolean): string {
  if (selected) return 'bg-accent text-accent-text';
  if (isToday) return 'bg-surface-2 text-text ring-1 ring-text/40';
  return 'text-text';
}

const MARK_CLASS: Record<Mark, string> = {
  done: 'bg-accent',
  planned: 'border border-accent',
  missed: 'border border-dashed border-warning',
  rest: 'bg-transparent',
};

function weekCaption(weekStart: DateKey): string {
  const offset = Math.round((Date.parse(weekStart) - Date.parse(weekStartOf(todayKey()))) / (7 * 86_400_000));
  if (offset === 0) return 'Esta semana';
  if (offset === 1) return 'Próxima semana';
  if (offset === -1) return 'Semana pasada';
  return capitalize(weekLabel(weekStart));
}

/** Navegación de semanas y selector de día en un solo bloque compacto. */
export function DayPicker({
  weekStart,
  sessions,
  freeWorkouts,
  selected,
  onSelect,
  onWeekChange,
}: {
  weekStart: DateKey;
  sessions: readonly ScheduledSession[];
  freeWorkouts: readonly Workout[];
  selected: DateKey;
  onSelect: (d: DateKey) => void;
  onWeekChange: (w: DateKey) => void;
}) {
  const today = todayKey();
  const current = weekStartOf(today);
  return (
    <div>
      <div className="mb-2 flex items-center gap-1">
        <IconButton label="Semana anterior" size="sm" onClick={() => onWeekChange(addDaysKey(weekStart, -7))}>
          <ChevronLeft className="size-4.5" />
        </IconButton>
        <div className="min-w-0 flex-1 text-center">
          <p className="text-caption font-semibold text-text">{weekCaption(weekStart)}</p>
          {weekStart === current ? null : (
            <button type="button" onClick={() => onWeekChange(current)} className="text-micro font-semibold text-accent">
              Volver a hoy
            </button>
          )}
        </div>
        <IconButton label="Semana siguiente" size="sm" onClick={() => onWeekChange(addDaysKey(weekStart, 7))}>
          <ChevronRight className="size-4.5" />
        </IconButton>
      </div>
      <div className="grid grid-cols-7 gap-1" role="tablist" aria-label="Días de la semana">
        {weekDays(weekStart).map((d, i) => {
          const day = sessions.filter((s) => s.date === d && isActiveSession(s));
          const free = freeWorkouts.filter((w) => w.date === d);
          const mark = markOf(day, free.length > 0, d, today);
          const isSelected = d === selected;
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-label={`${t.weekdays[i]} ${formatDateKey(d, 'd')}${d === today ? ', hoy' : ''}: ${[...day.map((s) => s.name), ...free.map((w) => w.name)].join(', ') || 'descanso'}`}
              onClick={() => onSelect(d)}
              className={cn('flex h-[66px] flex-col items-center justify-center gap-1 rounded-2xl transition-colors', dayClass(isSelected, d === today))}
            >
              <span className={cn('text-micro font-semibold', isSelected ? 'text-accent-text/70' : 'text-text-3')}>{t.weekdaysInitial[i]}</span>
              <span className="text-headline leading-none font-bold tabular">{formatDateKey(d, 'd')}</span>
              <span className={cn('size-1.5 rounded-full', isSelected && mark !== 'rest' ? 'bg-accent-text' : MARK_CLASS[mark])} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
