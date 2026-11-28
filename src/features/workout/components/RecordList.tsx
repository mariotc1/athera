import { Trophy } from 'lucide-react';
import type { PersonalRecord, WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { recordPrevious, recordValue } from '../recordText';

export function RecordList({ records, unit }: { records: PersonalRecord[]; unit: WeightUnit }) {
  return (
    <ul className="divide-y divide-border">
      {records.map((r) => (
        <li key={r.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
            <Trophy className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold text-text">{r.exerciseName}</span>
            <span className="block text-caption text-text-2">{t.recordTypes[r.type]}</span>
          </span>
          <span className="text-right">
            <span className="tabular block font-bold text-text">{recordValue(r, unit)}</span>
            {recordPrevious(r, unit) ? <span className="tabular block text-caption text-text-3">antes {recordPrevious(r, unit)}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
