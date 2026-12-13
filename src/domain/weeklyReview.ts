import { inRange, type AnalyticsInput } from './analytics';
import { addDaysKey, weekdayOf, weekStartOf } from './dates';
import { MUSCLE_GROUP } from './muscles';
import { isActiveSession } from './scheduling';
import type { DateKey, PersonalRecord, ScheduledSession, TrainingGroup, UnlockedAchievement, WeeklyGoal } from './types';
import { TIER_LABEL, validUnlocked } from './achievements';
import { weeklyGoalProgress } from './goals';
import { customGoals } from './weekRings';
import { workoutTotals } from './workoutMetrics';

/**
 * «Tu semana con Atlas»: la revisión semanal. Solo datos registrados; cada frase sale de una
 * regla explícita (ver docs/METHODOLOGY.md, «Revisión semanal»).
 */

export interface WeeklyReview {
  weekStart: DateKey;
  days: number;
  target: number;
  sets: number;
  minutes: number;
  previous: { days: number; sets: number; minutes: number } | null;
  tone: 'great' | 'good' | 'short' | 'empty';
  headline: string;
  wins: string[];
  improve: string[];
  next: string;
}

export interface WeeklyReviewInput {
  data: AnalyticsInput & { records?: readonly PersonalRecord[]; goals?: readonly WeeklyGoal[]; unlocked?: readonly UnlockedAchievement[] };
  weekStart: DateKey;
  sessions: readonly ScheduledSession[];
  weeklyActiveTarget: number;
}

/**
 * Semana a revisar según el día: el domingo, la semana en curso; el lunes, la que acaba de
 * terminar (por si entrenaste el domingo por la noche). El resto de días, ninguna.
 */
export function reviewWeekFor(today: DateKey): DateKey | null {
  const wd = weekdayOf(today);
  if (wd === 6) return weekStartOf(today);
  if (wd === 0) return addDaysKey(weekStartOf(today), -7);
  return null;
}

const BIG: { key: string; label: string; groups: TrainingGroup[] }[] = [
  { key: 'legs', label: 'pierna', groups: ['quads', 'hamstrings', 'glutes'] },
  { key: 'chest', label: 'pecho', groups: ['chest'] },
  { key: 'back', label: 'espalda', groups: ['back'] },
  { key: 'shoulders', label: 'hombro', groups: ['shoulders'] },
];

function listEs(items: string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}` : (items[0] ?? '');
}

function weekNumbers(data: AnalyticsInput, weekStart: DateKey) {
  const scoped = inRange(data, { from: weekStart, to: addDaysKey(weekStart, 6) });
  const totals = workoutTotals(scoped.exercises, scoped.sets);
  return {
    scoped,
    days: new Set(scoped.workouts.map((w) => w.date)).size,
    sets: totals.workingSets,
    minutes: Math.round(scoped.workouts.reduce((n, w) => n + (w.durationSec ?? 0), 0) / 60),
  };
}

export function weeklyReview({ data, weekStart, sessions, weeklyActiveTarget }: WeeklyReviewInput): WeeklyReview {
  const now = weekNumbers(data, weekStart);
  const before = weekNumbers(data, addDaysKey(weekStart, -7));
  const previous = before.days ? { days: before.days, sets: before.sets, minutes: before.minutes } : null;
  const target = Math.max(1, weeklyActiveTarget);
  const wins: string[] = [];
  const improve: string[] = [];

  // Días por grupo grande con trabajo real (al menos dos series efectivas en el día).
  const daysByGroup = new Map<string, Set<DateKey>>();
  const setsBy = { push: 0, pull: 0 };
  const dateOf = new Map(now.scoped.workouts.map((w) => [w.id, w.date]));
  for (const we of now.scoped.exercises) {
    const done = now.scoped.sets.filter((s) => s.workoutExerciseId === we.id && s.completed && s.type !== 'warmup').length;
    if (!done) continue;
    const groups = new Set(we.snapshot.primaryMuscles.map((m) => MUSCLE_GROUP[m]));
    if (done >= 2) for (const b of BIG) if (b.groups.some((g) => groups.has(g))) (daysByGroup.get(b.key) ?? daysByGroup.set(b.key, new Set()).get(b.key)!).add(dateOf.get(we.workoutId)!);
    if (we.snapshot.primaryMuscles.some((m) => m === 'chest' || m === 'front_delts' || m === 'triceps')) setsBy.push += done;
    if (we.snapshot.primaryMuscles.some((m) => m === 'lats' || m === 'upper_back' || m === 'rear_delts' || m === 'biceps')) setsBy.pull += done;
  }

  // Lo que salió bien.
  if (now.days >= target) wins.push(`Cumpliste tu objetivo: ${now.days} de ${target} días.`);
  const records = (data.records ?? []).filter((r) => r.achievedAt.slice(0, 10) >= weekStart && r.achievedAt.slice(0, 10) <= addDaysKey(weekStart, 6));
  const recordNames = [...new Set(records.map((r) => r.exerciseName))];
  if (recordNames.length) wins.push(`${recordNames.length === 1 ? 'Récord' : `${recordNames.length} récords`} nuevo${recordNames.length === 1 ? '' : 's'}: ${listEs(recordNames.slice(0, 3))}.`);
  if (previous && previous.sets > 0 && now.sets >= previous.sets * 1.1) wins.push(`Más trabajo que la semana pasada: ${now.sets - previous.sets} series más.`);
  const twice = BIG.filter((b) => (daysByGroup.get(b.key)?.size ?? 0) >= 2).map((b) => b.label);
  if (twice.length) wins.push(`${listEs(twice).replace(/^./, (c) => c.toUpperCase())}, dos veces o más: la frecuencia que mejor funciona.`);
  const planned = sessions.filter((s) => s.date >= weekStart && s.date <= addDaysKey(weekStart, 6) && isActiveSession(s));
  const doneFromPlan = planned.filter((s) => s.status === 'completed').length;
  if (planned.length >= 2 && doneFromPlan === planned.length) wins.push(`Hiciste todas las sesiones de tu plan (${doneFromPlan}).`);

  // Medallas ganadas esta semana.
  const medals = validUnlocked(data.unlocked ?? []).filter((u) => u.unlockedAt.slice(0, 10) >= weekStart && u.unlockedAt.slice(0, 10) <= addDaysKey(weekStart, 6));
  if (medals.length) wins.push(`${medals.length === 1 ? 'Nueva medalla' : `${medals.length} medallas nuevas`}: ${listEs(medals.slice(0, 3).map((m) => `${m.family.title} ${TIER_LABEL[m.tier].toLowerCase()}`))}.`);

  // Tus objetivos de la semana.
  const goals = weeklyGoalProgress(customGoals(data.goals ?? []), weekStart, data);
  if (goals.length && goals.every((g) => g.met)) wins.push(`Cumpliste todos tus objetivos: ${listEs(goals.map((g) => g.label))}.`);

  // Siempre algo que reconocer si entrenaste: cada sesión suma.
  if (!wins.length && now.days > 0) wins.push(`${now.days} ${now.days === 1 ? 'día entrenado' : 'días entrenados'} y ${now.sets} series hechas: cada sesión suma.`);

  // Lo que mejorar.
  if (now.days > 0 && now.days < target) improve.push(`Te ${target - now.days === 1 ? 'faltó 1 día' : `faltaron ${target - now.days} días`} para tu objetivo de ${target}.`);
  const missed = BIG.filter((b) => !daysByGroup.has(b.key)).map((b) => b.label);
  if (now.days >= 2 && missed.length && missed.length < BIG.length) improve.push(`No trabajaste ${listEs(missed)} esta semana.`);
  for (const g of goals.filter((x) => !x.met)) improve.push(`Objetivo sin cumplir: ${g.label} (${g.current} de ${g.target}).`);
  if (setsBy.push >= 6 && setsBy.push > setsBy.pull * 1.5) improve.push('Más empuje que tirón: equilibrar con remos y jalones cuida el hombro.');
  if (setsBy.pull >= 6 && setsBy.pull > setsBy.push * 1.5) improve.push('Más tirón que empuje: añade algo de pecho u hombro para equilibrar.');

  const tone: WeeklyReview['tone'] = now.days === 0 ? 'empty' : now.days >= target ? 'great' : now.days >= target - 1 ? 'good' : 'short';
  const headline =
    tone === 'great'
      ? 'Semana completa'
      : tone === 'good'
        ? 'Buena semana'
        : tone === 'short'
          ? 'Semana corta, pero cuenta'
          : 'Semana de descanso';

  // Un solo consejo para la próxima: lo más importante que mejorar o, si todo fue bien, progresar.
  const next = missed.length && now.days >= 2 && missed.length < BIG.length
    ? `La próxima semana, mete ${missed[0]} al menos una vez.`
    : now.days > 0 && now.days < target
      ? `Apunta los ${target} días antes de empezar la semana: lo que está en el plan se hace.`
      : now.days === 0
        ? 'Descansar también es parte del plan. La próxima semana, empieza con una sesión corta.'
        : 'Mantén el ritmo y busca una repetición más en tus básicos.';

  return { weekStart, days: now.days, target, sets: now.sets, minutes: now.minutes, previous, tone, headline, wins, improve, next };
}

/** Línea corta para la entrada de Inicio: «3 días · 2 cosas a mejorar». */
export function reviewTeaser(r: WeeklyReview): string {
  const days = `${r.days} ${r.days === 1 ? 'día' : 'días'}`;
  if (r.improve.length) return `${days} · ${r.improve.length} ${r.improve.length === 1 ? 'cosa' : 'cosas'} a mejorar`;
  if (r.wins.length) return `${days} · ${r.wins.length} ${r.wins.length === 1 ? 'acierto' : 'aciertos'}`;
  return days;
}

/** Semana a revisar en la página: la de la URL, la del día (domingo / lunes) o la actual. */
export function reviewedWeek(param: string | null, today: DateKey): DateKey {
  if (param && /^\d{4}-\d{2}-\d{2}$/.test(param)) return weekStartOf(param);
  return reviewWeekFor(today) ?? weekStartOf(today);
}

export const weekLabelOf = (weekStart: DateKey, today: DateKey) => (weekStartOf(today) === weekStart ? 'Tu semana' : 'Tu semana pasada');

/** Lo que el usuario ya vio del resumen: la semana y cuántos entrenos tenía entonces. */
export interface ReviewSeen {
  weekStart: DateKey;
  workouts: number;
}

export type ReviewEntryState = 'hidden' | 'new' | 'updated';

/**
 * Si el resumen se anuncia (en el inicio y con un punto en Coach):
 * - solo el domingo (semana en curso) y el lunes (la que terminó), si esa semana hubo entrenos;
 * - el domingo no, si aún queda una sesión planificada para hoy (se anuncia el lunes);
 * - una vez visto, deja de anunciarse… salvo que después se registre otro entreno de esa semana:
 *   entonces vuelve como «actualizado».
 */
export function reviewEntryState({ today, workouts, pendingToday, seen }: { today: DateKey; workouts: number; pendingToday: boolean; seen: ReviewSeen | null }): ReviewEntryState {
  const weekStart = reviewWeekFor(today);
  if (!weekStart || workouts === 0) return 'hidden';
  if (weekdayOf(today) === 6 && pendingToday) return 'hidden';
  if (seen?.weekStart === weekStart) return workouts > seen.workouts ? 'updated' : 'hidden';
  return 'new';
}
