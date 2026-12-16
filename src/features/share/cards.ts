import { TIER_LABEL } from '@/domain/achievements';
import { addDaysKey } from '@/domain/dates';
import type { ShareStats } from '@/domain/shareStats';
import type { BodyFigure, WeightUnit, Workout } from '@/domain/types';
import { t } from '@/i18n/es';
import { capitalize, formatDateKey, formatDurationShort, formatInt, formatVolume } from '@/lib/format';
import type { CardSpec, CardStat } from './renderShareCard';

export interface CardOptions {
  unit: WeightUnit;
  figure: BodyFigure;
  /** Quien no quiera enseñar cuánto levanta: fuera volumen y valores de récords. */
  hideWeights: boolean;
}

const groupsText = (s: ShareStats) => s.topGroups.map((g) => t.groups[g]).join(' · ');

/** Tercera y cuarta cifra: volumen y repeticiones, o solo repeticiones si se ocultan los pesos. */
function loadStats(s: ShareStats, o: CardOptions, fallback: CardStat): CardStat[] {
  const reps = { label: 'Repeticiones', value: formatInt(s.reps) };
  return o.hideWeights || !s.volumeKg ? [reps, fallback] : [{ label: 'Volumen', value: formatVolume(s.volumeKg, o.unit) }, reps];
}

/** Lo más llamativo del periodo, en una píldora: una medalla, un récord o nada. */
function highlight(s: ShareStats): string | null {
  const medal = s.medals[0];
  if (medal) return s.medals.length > 1 ? `${s.medals.length} medallas nuevas` : `Medalla ${medal.title} · ${TIER_LABEL[medal.tier]}`;
  if (s.records.length === 1) return `Nuevo récord · ${s.records[0]!.exerciseName}`;
  if (s.records.length > 1) return `${s.records.length} récords nuevos`;
  return null;
}

export function workoutCard(workout: Workout, s: ShareStats, o: CardOptions): CardSpec {
  return {
    kind: 'workout',
    stamp: formatDateKey(workout.date, 'd MMM yyyy'),
    title: workout.name,
    subtitle: groupsText(s) || 'Entreno completado',
    highlight: highlight(s),
    muscles: s.muscles,
    figure: o.figure,
    stats: [{ label: 'Tiempo', value: formatDurationShort(workout.durationSec ?? 0) }, { label: 'Series', value: formatInt(s.sets) }, ...loadStats(s, o, { label: 'Récords', value: formatInt(s.records.length) })],
  };
}

export function weekCard(weekStart: string, s: ShareStats, target: number, o: CardOptions): CardSpec {
  const end = addDaysKey(weekStart, 6);
  const days = Array.from({ length: 7 }, (_, i) => s.activeDates.includes(addDaysKey(weekStart, i)));
  const n = s.activeDates.length;
  return {
    kind: 'week',
    stamp: `Semana ${formatDateKey(weekStart, 'd')}–${formatDateKey(end, 'd MMM')}`,
    title: 'Mi semana',
    subtitle: `${n} de ${target} días${n >= target ? ' · objetivo cumplido' : ''}`,
    highlight: highlight(s),
    muscles: s.muscles,
    days,
    figure: o.figure,
    stats: [{ label: 'En el gym', value: formatDurationShort(s.minutes * 60) }, { label: 'Series', value: formatInt(s.sets) }, ...loadStats(s, o, { label: 'Entrenos', value: formatInt(s.workouts) })],
  };
}

export function monthCard(year: number, month: number, s: ShareStats, streakWeeks: number, o: CardOptions): CardSpec {
  const key = `${year}-${String(month).padStart(2, '0')}-01`;
  return {
    kind: 'month',
    stamp: String(year),
    title: capitalize(formatDateKey(key, 'MMMM')),
    subtitle: `${s.workouts} ${s.workouts === 1 ? 'entreno' : 'entrenos'}${s.topGroups[0] ? ` · sobre todo ${t.groups[s.topGroups[0]].toLowerCase()}` : ''}`,
    highlight: highlight(s),
    month: { year, month, active: new Set(s.activeDates.map((d) => Number(d.slice(8)))) },
    figure: o.figure,
    stats: [
      { label: 'En el gym', value: formatDurationShort(s.minutes * 60) },
      { label: 'Días activos', value: formatInt(s.activeDates.length) },
      o.hideWeights || !s.volumeKg ? { label: 'Series', value: formatInt(s.sets) } : { label: 'Volumen', value: formatVolume(s.volumeKg, o.unit) },
      streakWeeks > 1 ? { label: 'Semanas de racha', value: formatInt(streakWeeks) } : { label: 'Medallas', value: formatInt(s.medals.length) },
    ],
  };
}
