import { addDaysKey, todayKey } from '@/domain/dates';
import { loadLevelOf, type ShareLoad, type ShareStats } from '@/domain/shareStats';
import type { BodyFigure, MuscleId, WeightUnit, Workout } from '@/domain/types';
import { t } from '@/i18n/es';
import { capitalize, formatDateKey, formatDurationShort, formatInt, formatVolume } from '@/lib/format';
import type { CardSpec, CardStat } from './renderShareCard';

export interface CardOptions {
  unit: WeightUnit;
  figure: BodyFigure;
  /** Quien no quiera enseñar cuánto levanta: fuera el volumen. */
  hideWeights: boolean;
}

const groupsText = (s: ShareStats) => s.topGroups.map((g) => t.groups[g]).join(' · ');

const loadsOf = (s: ShareStats, scope: 'session' | 'week') => new Map<MuscleId, ShareLoad>([...s.muscleSets].map(([m, sets]) => [m, loadLevelOf(sets, scope)]));

/** Volumen, o repeticiones si se ocultan los pesos (o no hubo carga). */
const loadStat = (s: ShareStats, o: CardOptions): CardStat => (o.hideWeights || !s.volumeKg ? { label: 'Repeticiones', value: formatInt(s.reps) } : { label: 'Volumen', value: formatVolume(s.volumeKg, o.unit) });

const recordsText = (s: ShareStats) => (s.records.length === 1 ? `Nuevo récord en ${s.records[0]!.exerciseName}` : s.records.length > 1 ? `${s.records.length} récords nuevos` : null);

export function workoutCard(workout: Workout, s: ShareStats, o: CardOptions): CardSpec {
  const today = workout.date === todayKey();
  return {
    kind: 'workout',
    badge: today ? 'Entreno de hoy' : `Entreno · ${formatDateKey(workout.date, "EEEE d 'de' MMM")}`,
    title: workout.name,
    subtitle: groupsText(s) || 'Entreno completado',
    loads: loadsOf(s, 'session'),
    figure: o.figure,
    stats: [{ label: 'Tiempo', value: formatDurationShort(workout.durationSec ?? 0) }, loadStat(s, o), { label: 'Series', value: formatInt(s.sets) }],
    medals: s.medals,
    records: recordsText(s),
  };
}

export function weekCard(weekStart: string, s: ShareStats, target: number, o: CardOptions): CardSpec {
  const end = addDaysKey(weekStart, 6);
  const n = s.activeDates.length;
  return {
    kind: 'week',
    badge: `Resumen semanal · ${formatDateKey(weekStart, 'd')}–${formatDateKey(end, 'd MMM')}`,
    title: n >= target ? 'Semana cumplida' : `${n} de ${target} días`,
    subtitle: n >= target ? `${n} ${n === 1 ? 'día' : 'días'} entrenados · objetivo ${target}` : groupsText(s) || 'Mi semana de entreno',
    loads: loadsOf(s, 'week'),
    figure: o.figure,
    days: Array.from({ length: 7 }, (_, i) => s.activeDates.includes(addDaysKey(weekStart, i))),
    stats: [{ label: 'En el gym', value: formatDurationShort(s.minutes * 60) }, loadStat(s, o), { label: 'Series', value: formatInt(s.sets) }],
    medals: s.medals,
    records: recordsText(s),
  };
}

export function monthCard(year: number, month: number, s: ShareStats, streakWeeks: number, o: CardOptions): CardSpec {
  const name = capitalize(formatDateKey(`${year}-${String(month).padStart(2, '0')}-01`, 'MMMM'));
  return {
    kind: 'month',
    badge: `Resumen de ${name.toLowerCase()} ${year}`,
    title: name,
    subtitle: [`${s.workouts} ${s.workouts === 1 ? 'entreno' : 'entrenos'}`, s.topGroups[0] ? `sobre todo ${t.groups[s.topGroups[0]].toLowerCase()}` : null, streakWeeks > 1 ? `${streakWeeks} semanas de racha` : null]
      .filter(Boolean)
      .join(' · '),
    month: { year, month, active: new Set(s.activeDates.map((d) => Number(d.slice(8)))) },
    stats: [{ label: 'En el gym', value: formatDurationShort(s.minutes * 60) }, { label: 'Días activos', value: formatInt(s.activeDates.length) }, loadStat(s, o)],
    medals: s.medals,
    records: recordsText(s),
  };
}
