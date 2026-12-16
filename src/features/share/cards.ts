import { addDaysKey, todayKey } from '@/domain/dates';
import { loadLevelOf, type ShareLoad, type ShareStats } from '@/domain/shareStats';
import type { BodyFigure, MuscleId, Workout } from '@/domain/types';
import { t } from '@/i18n/es';
import { capitalize, formatDateKey, formatDurationShort, formatInt } from '@/lib/format';
import type { CardSpec, CardStat } from './renderShareCard';

export interface CardOptions {
  figure: BodyFigure;
}

const groupsText = (s: ShareStats) => s.topGroups.map((g) => t.groups[g]).join(' · ');

const loadsOf = (s: ShareStats, scope: 'session' | 'week') => new Map<MuscleId, ShareLoad>([...s.muscleSets].map(([m, sets]) => [m, loadLevelOf(sets, scope)]));

/** Un entreno: cómo quedó cada músculo (el de Progreso); lo trabajado sin carga que recuperar, en ligera. */
const bodyLoads = (s: ShareStats): Map<MuscleId, ShareLoad> =>
  s.bodyAfter ? new Map([...s.bodyAfter].map(([m, l]) => [m, l === 'high' ? 'high' : l === 'moderate' ? 'moderate' : 'light'])) : loadsOf(s, 'session');

/** Las tres cifras, sin pesos (nadie tiene que enseñar cuánto levanta): el tiempo en el centro. */
const statsOf = (s: ShareStats, minutes: number): CardStat[] => [
  { label: 'Repeticiones', value: formatInt(s.reps) },
  { label: 'En el gym', value: formatDurationShort(minutes * 60) },
  { label: 'Series', value: formatInt(s.sets) },
];

const recordsText = (s: ShareStats) => (s.records.length === 1 ? `Nuevo récord en ${s.records[0]!.exerciseName}` : s.records.length > 1 ? `${s.records.length} récords nuevos` : null);

export function workoutCard(workout: Workout, s: ShareStats, o: CardOptions): CardSpec {
  const today = workout.date === todayKey();
  return {
    kind: 'workout',
    badge: today ? 'Entreno de hoy' : `Entreno · ${formatDateKey(workout.date, "EEEE d 'de' MMM")}`,
    title: workout.name,
    subtitle: groupsText(s) || 'Entreno completado',
    loads: bodyLoads(s),
    figure: o.figure,
    stats: statsOf(s, Math.round((workout.durationSec ?? 0) / 60)),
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
    title: n >= target ? 'Semana cumplida' : `${n} ${n === 1 ? 'día entrenado' : 'días entrenados'}`,
    subtitle: n >= target ? `${n} ${n === 1 ? 'día' : 'días'} · objetivo de ${target} cumplido` : `Mi objetivo: ${target} ${target === 1 ? 'día' : 'días'} a la semana`,
    loads: loadsOf(s, 'week'),
    figure: o.figure,
    days: Array.from({ length: 7 }, (_, i) => s.activeDates.includes(addDaysKey(weekStart, i))),
    stats: statsOf(s, s.minutes),
    medals: s.medals,
    records: recordsText(s),
  };
}

export function monthCard(year: number, month: number, s: ShareStats, streakWeeks: number): CardSpec {
  const name = capitalize(formatDateKey(`${year}-${String(month).padStart(2, '0')}-01`, 'MMMM'));
  return {
    kind: 'month',
    badge: `Resumen de ${name.toLowerCase()} ${year}`,
    title: name,
    subtitle: [`${s.workouts} ${s.workouts === 1 ? 'entreno' : 'entrenos'}`, s.topGroups[0] ? `sobre todo ${t.groups[s.topGroups[0]].toLowerCase()}` : null, streakWeeks > 1 ? `${streakWeeks} semanas de racha` : null]
      .filter(Boolean)
      .join(' · '),
    month: { year, month, active: new Set(s.activeDates.map((d) => Number(d.slice(8)))) },
    stats: statsOf(s, s.minutes),
    medals: s.medals,
    records: recordsText(s),
  };
}
