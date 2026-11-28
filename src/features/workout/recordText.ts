import type { PersonalRecord, WeightUnit } from '@/domain/types';
import { formatDecimal, formatVolume, formatWeight } from '@/lib/format';

export function recordValue(r: Pick<PersonalRecord, 'type' | 'value' | 'weightKg' | 'reps'>, unit: WeightUnit): string {
  switch (r.type) {
    case 'max_weight':
      return `${formatWeight(r.value, unit)}${r.reps ? ` × ${r.reps}` : ''}`;
    case 'e1rm':
      return `${formatWeight(r.value, unit)} (estimado)`;
    case 'session_volume':
      return formatVolume(r.value, unit);
    case 'max_reps_at_weight':
      return `${formatDecimal(r.value)} reps${r.weightKg ? ` con ${formatWeight(r.weightKg, unit)}` : ''}`;
  }
}

export function recordPrevious(r: PersonalRecord, unit: WeightUnit): string | null {
  if (r.previousValue === undefined) return null;
  switch (r.type) {
    case 'session_volume':
      return formatVolume(r.previousValue, unit);
    case 'max_reps_at_weight':
      return `${r.previousValue} reps`;
    default:
      return formatWeight(r.previousValue, unit);
  }
}
