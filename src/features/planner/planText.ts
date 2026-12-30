import { addDaysKey } from '@/domain/dates';
import type { DateKey, Exercise, PlannedExercise, ScheduledSession } from '@/domain/types';
import { t } from '@/i18n/es';
import { formatDateKey } from '@/lib/format';

export function sessionMeta(s: Pick<ScheduledSession, 'exercises' | 'estimatedMin' | 'kind' | 'customActivity'>): string {
  const parts: string[] = [];
  if (s.exercises.length) parts.push(s.exercises.length === 1 ? '1 ejercicio' : `${s.exercises.length} ejercicios`);
  else if (s.customActivity) parts.push(s.customActivity);
  if (s.estimatedMin) parts.push(`~${s.estimatedMin} min`);
  return parts.join(' · ') || t.sessionKinds[s.kind];
}

export function plannedSummary(pe: PlannedExercise, ex: Exercise | undefined): string {
  if (ex?.type === 'cardio') return `${pe.durationMin ?? 0} min`;
  if (ex?.type === 'duration') return `${pe.sets} × ${pe.durationMin ? `${Math.round(pe.durationMin * 60)} s` : 'tiempo'}`;
  const reps = pe.repsMin === pe.repsMax ? `${pe.repsMin}` : `${pe.repsMin}–${pe.repsMax}`;
  return `${pe.sets} × ${reps} · ${pe.restSec} s descanso`;
}

export function weekLabel(weekStart: DateKey): string {
  const end = addDaysKey(weekStart, 6);
  const sameMonth = weekStart.slice(0, 7) === end.slice(0, 7);
  return sameMonth
    ? `${formatDateKey(weekStart, 'd')} – ${formatDateKey(end, "d 'de' MMMM")}`
    : `${formatDateKey(weekStart, 'd MMM')} – ${formatDateKey(end, 'd MMM')}`;
}

/** Primera palabra del nombre: «Empuje», «Pierna», «Cardio». Cabe en una columna de la semana. */
export function shortSessionName(name: string): string {
  return name.split(/[\s/]+/)[0] ?? name;
}

/** «los lunes», «los sábados»: lunes a viernes no cambian en plural; sábado y domingo, sí. */
export function weekdayPlural(weekdayName: string): string {
  const w = weekdayName.toLowerCase();
  return w.endsWith('s') ? w : `${w}s`;
}
