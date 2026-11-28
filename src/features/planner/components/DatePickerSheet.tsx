import { addDaysKey, todayKey } from '@/domain/dates';
import type { DateKey } from '@/domain/types';
import { capitalize, formatDateKey } from '@/lib/format';
import { Sheet } from '@/ui';

/** Selector simple de fecha (próximos días). */
export function DatePickerSheet({ open, onClose, title, onPick, days = 14, exclude }: { open: boolean; onClose: () => void; title: string; onPick: (d: DateKey) => void; days?: number; exclude?: DateKey }) {
  const today = todayKey();
  const dates = Array.from({ length: days }, (_, i) => addDaysKey(today, i)).filter((d) => d !== exclude);
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <ul className="grid grid-cols-2 gap-2">
        {dates.map((d) => (
          <li key={d}>
            <button type="button" onClick={() => onPick(d)} className="w-full rounded-2xl border border-border bg-surface px-3.5 py-3 text-left active:bg-surface-2">
              <span className="block font-semibold text-text">{capitalize(formatDateKey(d, 'EEEE'))}</span>
              <span className="block text-caption text-text-2">{formatDateKey(d, "d 'de' MMMM")}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
