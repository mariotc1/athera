import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { weekdayOf } from '@/domain/dates';
import type { DateKey } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDateKey } from '@/lib/format';
import { NewSessionSheet } from './NewSessionSheet';

type Repeat = 'once' | 'week';

/**
 * Añadir una sesión a un día libre: la misma hoja «¿Qué entrenas?» que al crear la semana, con
 * un ajuste arriba. Por defecto es solo ese día (lo que se espera al tocar un descanso); repetirla
 * cada semana hay que elegirlo, para que nadie cambie su plan sin querer.
 */
export function AddSessionSheet({ date, onClose }: { date: DateKey | null; onClose: () => void }) {
  const navigate = useNavigate();
  // La elección vale para el día en que se hizo: al abrir otro día vuelve a «solo este día».
  const [choice, setChoice] = useState<{ date: DateKey; repeat: Repeat } | null>(null);
  const repeat: Repeat = choice && choice.date === date ? choice.repeat : 'once';
  const weekday = date ? weekdayOf(date) : 0;
  const dayName = t.weekdays[weekday]?.toLowerCase() ?? '';
  // «Todos los lunes» / «todos los domingos»: solo sábado y domingo cambian en plural.
  const plural = dayName.endsWith('s') ? dayName : `${dayName}s`;
  const options: { value: Repeat; title: string; hint: string }[] = [
    { value: 'once', title: 'Solo este día', hint: date ? `El ${formatDateKey(date, "d 'de' MMMM")}` : '' },
    { value: 'week', title: `Todos los ${plural}`, hint: 'Se añade a tu semana' },
  ];
  return (
    <NewSessionSheet
      open={date !== null}
      onClose={onClose}
      title={`¿Qué entrenas el ${dayName}?`}
      header={
        <div className="mb-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="¿Se repite?">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={repeat === o.value}
              onClick={() => date && setChoice({ date, repeat: o.value })}
              className={cn(
                'rounded-[16px] border px-3.5 py-2.5 text-left transition-colors',
                repeat === o.value ? 'border-accent bg-accent-soft' : 'border-border bg-transparent',
              )}
            >
              <span className={cn('block text-caption font-semibold', repeat === o.value ? 'text-text' : 'text-text-2')}>{o.title}</span>
              <span className="block truncate text-micro text-text-3">{o.hint}</span>
            </button>
          ))}
        </div>
      }
      onPick={(preset) => {
        if (!date) return;
        onClose();
        const target = repeat === 'week' ? `weekday=${weekday}` : `date=${date}`;
        navigate(`/plan/editor?${target}${preset ? `&preset=${preset}` : ''}`);
      }}
    />
  );
}
