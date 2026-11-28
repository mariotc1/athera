import { useNavigate } from 'react-router-dom';
import type { DayActivity } from '@/domain/activity';
import { addDaysKey, weekStartOf } from '@/domain/dates';
import type { DateKey } from '@/domain/types';
import { t } from '@/i18n/es';
import { formatDateKey } from '@/lib/format';

/** Mapa de actividad estilo «contribuciones»: columnas = semanas, filas = días (L-D). */
export function ActivityHeatmap({ activity, today, weeks = 26 }: { activity: Map<DateKey, DayActivity>; today: DateKey; weeks?: number }) {
  const navigate = useNavigate();
  const start = addDaysKey(weekStartOf(today), -7 * (weeks - 1));
  const columns = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDaysKey(start, w * 7 + d)));
  return (
    <div className="flex gap-2">
      <div className="grid shrink-0 grid-rows-7 gap-[3px] pt-4 text-[0.5625rem] leading-none font-semibold text-text-3">
        {t.weekdaysInitial.map((d, i) => (
          <span key={i} className="flex h-full items-center">{i % 2 === 0 ? d : ''}</span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
          {columns.map((col, i) => {
            const month = col[0]!.slice(0, 7);
            const showLabel = i === 0 || columns[i - 1]![0]!.slice(0, 7) !== month;
            return (
              <span key={col[0]} className="h-3.5 overflow-visible text-[0.5625rem] leading-none font-semibold whitespace-nowrap text-text-3">
                {showLabel && i < columns.length - 1 ? formatDateKey(col[0]!, 'MMM') : ''}
              </span>
            );
          })}
          {Array.from({ length: 7 }, (_, row) =>
            columns.map((col) => {
              const d = col[row]!;
              const a = activity.get(d);
              const future = d > today;
              return (
                <button
                  key={d}
                  type="button"
                  disabled={future}
                  onClick={() => navigate(`/historial?fecha=${d}`)}
                  aria-label={`${formatDateKey(d)}: ${a?.workoutIds.length ? `${a.workoutIds.length} entrenamiento(s), ${a.workingSets} series` : 'sin actividad'}`}
                  title={`${formatDateKey(d, "d 'de' MMM")}${a?.workoutIds.length ? ` · ${a.workingSets} series` : ''}`}
                  className="aspect-square w-full rounded-[3px] disabled:opacity-0"
                  style={{ background: `var(--heat-${a?.level ?? 0})`, gridRow: row + 2 }}
                />
              );
            }),
          )}
        </div>
      </div>
    </div>
  );
}
