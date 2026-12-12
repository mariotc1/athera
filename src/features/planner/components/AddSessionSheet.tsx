import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { weekdayOf } from '@/domain/dates';
import type { DateKey } from '@/domain/types';
import { t } from '@/i18n/es';
import { Segmented } from '@/ui';
import { NewSessionSheet } from './NewSessionSheet';

/**
 * Añadir una sesión desde un día de Plan: la misma hoja «¿Qué entrenas?» que al crear la
 * semana, con un único ajuste arriba: si se repite cada semana o es solo para ese día.
 */
export function AddSessionSheet({ date, onClose }: { date: DateKey | null; onClose: () => void }) {
  const navigate = useNavigate();
  const [repeat, setRepeat] = useState<'week' | 'once'>('week');
  const weekday = date ? weekdayOf(date) : 0;
  return (
    <NewSessionSheet
      open={date !== null}
      onClose={onClose}
      title="¿Qué entrenas?"
      header={
        <div className="mb-4">
          <Segmented
            options={[
              { value: 'week', label: `Cada ${t.weekdays[weekday]?.toLowerCase()}` },
              { value: 'once', label: 'Solo este día' },
            ]}
            value={repeat}
            onChange={setRepeat}
            ariaLabel="¿Se repite?"
          />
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
