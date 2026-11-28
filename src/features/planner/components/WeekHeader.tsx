import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDaysKey, todayKey, weekDays, weekStartOf } from '@/domain/dates';
import type { DateKey, ScheduledSession } from '@/domain/types';
import { isActiveSession } from '@/domain/scheduling';
import { t } from '@/i18n/es';
import { formatDateKey } from '@/lib/format';
import { cn } from '@/lib/cn';
import { weekLabel } from '../planText';
import { Button, IconButton } from '@/ui';

export function WeekNavigator({ weekStart, onChange }: { weekStart: DateKey; onChange: (w: DateKey) => void }) {
  const current = weekStartOf(todayKey());
  const offset = Math.round((new Date(weekStart).getTime() - new Date(current).getTime()) / (7 * 86_400_000));
  const caption = offset === 0 ? 'Esta semana' : offset === 1 ? 'Próxima semana' : offset === -1 ? 'Semana pasada' : offset > 0 ? `Dentro de ${offset} semanas` : `Hace ${-offset} semanas`;
  return (
    <div className="flex items-center gap-2">
      <IconButton label="Semana anterior" variant="secondary" size="sm" onClick={() => onChange(addDaysKey(weekStart, -7))}>
        <ChevronLeft className="size-4.5" />
      </IconButton>
      <div className="min-w-0 flex-1 text-center">
        <p className="text-caption font-semibold text-text-2">{caption}</p>
        <p className="tabular truncate font-semibold text-text">{weekLabel(weekStart)}</p>
      </div>
      {offset !== 0 ? (
        <Button size="sm" variant="ghost" onClick={() => onChange(current)}>
          Hoy
        </Button>
      ) : null}
      <IconButton label="Semana siguiente" variant="secondary" size="sm" onClick={() => onChange(addDaysKey(weekStart, 7))}>
        <ChevronRight className="size-4.5" />
      </IconButton>
    </div>
  );
}

/** Tira de 7 días con indicadores de estado por día. */
export function WeekStrip({
  weekStart,
  sessions,
  onSelect,
  selected,
}: {
  weekStart: DateKey;
  sessions: readonly ScheduledSession[];
  onSelect?: (date: DateKey) => void;
  selected?: DateKey | null;
}) {
  const today = todayKey();
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {weekDays(weekStart).map((d, i) => {
        const daySessions = sessions.filter((s) => s.date === d && isActiveSession(s));
        const done = daySessions.length > 0 && daySessions.every((s) => s.status === 'completed');
        const isToday = d === today;
        return (
          <button
            key={d}
            type="button"
            onClick={() => onSelect?.(d)}
            aria-label={`${t.weekdays[i]} ${formatDateKey(d, 'd')}: ${daySessions.length ? daySessions.map((s) => s.name).join(', ') : 'descanso'}`}
            className={cn(
              'flex h-[68px] flex-col items-center justify-center gap-1 rounded-2xl border transition-colors',
              selected === d ? 'border-accent bg-accent-soft' : isToday ? 'border-accent/40 bg-surface' : 'border-transparent bg-surface-2/60',
            )}
          >
            <span className={cn('text-micro font-semibold', isToday ? 'text-accent' : 'text-text-3')}>{t.weekdaysInitial[i]}</span>
            <span className={cn('tabular text-headline font-bold', isToday ? 'text-accent' : 'text-text')}>{formatDateKey(d, 'd')}</span>
            <span className="flex h-1.5 items-center gap-0.5">
              {daySessions.length === 0 ? (
                <span className="size-1.5 rounded-full bg-border-strong/60" />
              ) : done ? (
                <span className="size-1.5 rounded-full bg-success" />
              ) : (
                daySessions.slice(0, 3).map((s) => <span key={s.id} className={cn('size-1.5 rounded-full', s.status === 'completed' ? 'bg-success' : 'bg-accent')} />)
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
