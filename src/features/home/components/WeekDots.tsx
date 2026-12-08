import { Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { todayKey, weekDays } from '@/domain/dates';
import { isActiveSession } from '@/domain/scheduling';
import type { DateKey, ScheduledSession } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDateKey } from '@/lib/format';

type DayState = 'done' | 'missed' | 'planned' | 'rest';

function dayState(sessions: ScheduledSession[], date: DateKey, today: DateKey): DayState {
  if (!sessions.length) return 'rest';
  if (sessions.every((s) => s.status === 'completed')) return 'done';
  if (date < today && sessions.some((s) => s.status === 'planned')) return 'missed';
  return 'planned';
}

/** Estilo del círculo de cada día (estados excluyentes: `cn` no fusiona clases). */
function dotClass(state: DayState, isToday: boolean): string {
  if (state === 'done') return 'bg-accent text-accent-text';
  if (isToday) return 'bg-text text-bg';
  if (state === 'planned') return 'border-2 border-accent/45 text-text';
  if (state === 'missed') return 'border-2 border-dashed border-warning/70 text-text-2';
  return 'text-text-3';
}

const STATE_LABEL: Record<DayState, string> = {
  done: 'completado',
  missed: 'sin registrar',
  planned: 'planificado',
  rest: 'descanso',
};

/**
 * Semana en una fila. Cada día lleva a su sesión; un día pasado sin registrar
 * abre la sesión para apuntarla a posteriori.
 */
export function WeekDots({ weekStart, sessions }: { weekStart: DateKey; sessions: readonly ScheduledSession[] }) {
  const navigate = useNavigate();
  const today = todayKey();
  return (
    <div className="grid grid-cols-7 gap-1">
      {weekDays(weekStart).map((d, i) => {
        const day = sessions.filter((s) => s.date === d && isActiveSession(s));
        const state = dayState(day, d, today);
        const isToday = d === today;
        const target = day.find((s) => s.status !== 'completed') ?? day[0];
        return (
          <button
            key={d}
            type="button"
            onClick={() => navigate(target ? `/plan/sesion/${target.id}` : '/plan')}
            aria-label={`${t.weekdays[i]} ${formatDateKey(d, 'd')}: ${day.length ? `${day.map((s) => s.name).join(', ')}, ${STATE_LABEL[state]}` : 'descanso'}`}
            className="flex flex-col items-center gap-2 rounded-2xl py-1.5 active:bg-surface-2"
          >
            <span className={cn('text-micro font-semibold', isToday ? 'text-text' : 'text-text-3')}>{t.weekdaysInitial[i]}</span>
            <span
              className={cn(
                'flex size-9 items-center justify-center rounded-full text-caption font-bold tabular transition-colors',
                dotClass(state, isToday),
              )}
            >
              {state === 'done' ? <Check className="size-4" strokeWidth={3} aria-hidden /> : formatDateKey(d, 'd')}
            </span>
          </button>
        );
      })}
    </div>
  );
}
