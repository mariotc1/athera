import { addDaysKey, daysBetween, weekDays, weekdayOf } from './dates';
import { MUSCLE_GROUP, MUSCULAR_GROUPS } from './muscles';
import { plannedSetsByGroup, plannedSetsByMuscle } from './planning';
import { recoveryWindowHours } from './recovery';
import type { DateKey, Exercise, MuscleId, ScheduledSession, SessionStatus, TrainingGroup } from './types';
import { t } from '@/i18n/es';

/** Estados que ocupan el día (cuentan para conflictos y análisis). */
export const ACTIVE_STATUSES: readonly SessionStatus[] = ['planned', 'in_progress', 'completed'];

export function isActiveSession(s: Pick<ScheduledSession, 'status'>): boolean {
  return ACTIVE_STATUSES.includes(s.status);
}

export interface SchedulingContext {
  exerciseMap: ReadonlyMap<string, Exercise>;
  secondaryWeight: number;
  recoveryMultiplier: number;
  today: DateKey;
}

export type ScheduleWarningKind = 'past_date' | 'same_day' | 'recovery' | 'crowded';

export interface ScheduleWarning {
  kind: ScheduleWarningKind;
  severity: 'info' | 'warning';
  message: string;
  groups?: TrainingGroup[];
}

type SessionLike = Pick<ScheduledSession, 'id' | 'date' | 'exercises' | 'groups' | 'name' | 'status'>;

/** Series mínimas en ambas sesiones para considerar que un músculo recibe un estímulo relevante. */
const RELEVANT_SETS = 3;

/**
 * Grupos con un intervalo previsiblemente corto entre dos sesiones.
 * Compara la ventana de recuperación estimada (según las series de la primera sesión)
 * con las horas que separan ambos días.
 */
export function recoveryOverlap(a: SessionLike, b: SessionLike, ctx: SchedulingContext): TrainingGroup[] {
  const gapDays = Math.abs(daysBetween(a.date, b.date));
  if (gapDays === 0) return [];
  const [first, second] = a.date < b.date ? [a, b] : [b, a];
  const setsFirst = plannedSetsByMuscle(first.exercises, first.groups, ctx.exerciseMap, ctx.secondaryWeight);
  const setsSecond = plannedSetsByMuscle(second.exercises, second.groups, ctx.exerciseMap, ctx.secondaryWeight);
  const groups = new Set<TrainingGroup>();
  for (const [muscle, sets] of setsFirst) {
    const other = setsSecond.get(muscle) ?? 0;
    if (sets < RELEVANT_SETS || other < RELEVANT_SETS) continue;
    const window = recoveryWindowHours(muscle as MuscleId, { sets, multiplier: ctx.recoveryMultiplier });
    if (gapDays * 24 < window) groups.add(MUSCLE_GROUP[muscle as MuscleId]);
  }
  return [...groups].filter((g) => MUSCULAR_GROUPS.includes(g));
}

function listGroups(groups: TrainingGroup[]): string {
  const names = groups.map((g) => t.groups[g].toLowerCase());
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

function dayName(date: DateKey): string {
  return (t.weekdays[weekdayOf(date)] ?? '').toLowerCase();
}

/** Evalúa colocar `session` en `target` respecto al resto de sesiones activas. */
export function evaluateTargetDate(
  session: SessionLike,
  target: DateKey,
  others: readonly SessionLike[],
  ctx: SchedulingContext,
): { warnings: ScheduleWarning[]; score: number } {
  const warnings: ScheduleWarning[] = [];
  let score = 100;
  const moved = { ...session, date: target };
  const relevant = others.filter((o) => o.id !== session.id && isActiveSession(o));

  if (target < ctx.today) {
    warnings.push({ kind: 'past_date', severity: 'warning', message: 'La fecha ya ha pasado.' });
    score -= 100;
  }

  const sameDay = relevant.filter((o) => o.date === target);
  if (sameDay.length > 0) {
    warnings.push({
      kind: 'same_day',
      severity: 'warning',
      message: `Ya tienes ${sameDay.length === 1 ? `«${sameDay[0]!.name}»` : `${sameDay.length} sesiones`} ese día.`,
    });
    score -= 35 * sameDay.length;
  }

  for (const o of relevant) {
    const gap = Math.abs(daysBetween(o.date, target));
    if (gap === 0 || gap > 3) continue;
    const overlap = recoveryOverlap(moved, o, ctx);
    if (overlap.length === 0) continue;
    const when = `el ${dayName(o.date)}`;
    warnings.push({
      kind: 'recovery',
      severity: 'warning',
      groups: overlap,
      message: `También trabajas ${listGroups(overlap)} ${when}. El intervalo entre sesiones sería relativamente corto (estimación).`,
    });
    score -= 20 * overlap.length + (gap === 1 ? 10 : 0);
  }

  // Concentración: tres días activos seguidos alrededor del destino.
  const activeDates = new Set(relevant.map((o) => o.date));
  activeDates.add(target);
  const run = (d: DateKey) => activeDates.has(d);
  if ((run(addDaysKey(target, -1)) && run(addDaysKey(target, -2))) || (run(addDaysKey(target, 1)) && run(addDaysKey(target, 2))) || (run(addDaysKey(target, -1)) && run(addDaysKey(target, 1)))) {
    warnings.push({ kind: 'crowded', severity: 'info', message: 'Quedarían tres o más días seguidos de entrenamiento.' });
    score -= 8;
  }

  // Ligera preferencia por no alejar demasiado la sesión de su fecha original.
  score -= Math.abs(daysBetween(session.date, target)) * 2;
  return { warnings, score };
}

export interface DateOption {
  date: DateKey;
  warnings: ScheduleWarning[];
  score: number;
  recommended: boolean;
}

/** Opciones de fecha para mover una sesión: desde hoy hasta `horizonDays` días después de la fecha original. */
export function moveOptions(
  session: SessionLike,
  others: readonly SessionLike[],
  ctx: SchedulingContext,
  horizonDays = 7,
): DateOption[] {
  const start = ctx.today;
  const end = addDaysKey(session.date < ctx.today ? ctx.today : session.date, horizonDays);
  const options: DateOption[] = [];
  for (let d = start; d <= end; d = addDaysKey(d, 1)) {
    if (d === session.date) continue;
    const { warnings, score } = evaluateTargetDate(session, d, others, ctx);
    options.push({ date: d, warnings, score, recommended: false });
  }
  const best = [...options].filter((o) => o.warnings.every((w) => w.severity !== 'warning')).sort((a, b) => b.score - a.score);
  for (const o of best.slice(0, 2)) o.recommended = true;
  return options;
}

// ---------------------------------------------------------------------------
// Análisis semanal
// ---------------------------------------------------------------------------

export interface WeeklyConflict {
  dates: [DateKey, DateKey];
  groups: TrainingGroup[];
  message: string;
}

export interface WeeklyAnalysis {
  plannedSessions: number;
  completedSessions: number;
  pendingSessions: number;
  restDays: number;
  totalPlannedMinutes: number;
  groupFrequency: Partial<Record<TrainingGroup, number>>;
  plannedSetsByGroup: Partial<Record<TrainingGroup, number>>;
  conflicts: WeeklyConflict[];
  sameDayDoubles: DateKey[];
}

export function analyzeWeek(weekStart: DateKey, sessions: readonly ScheduledSession[], ctx: SchedulingContext): WeeklyAnalysis {
  const active = sessions.filter(isActiveSession);
  const days = weekDays(weekStart);
  const groupFrequency: Partial<Record<TrainingGroup, number>> = {};
  const setsByGroup: Partial<Record<TrainingGroup, number>> = {};

  for (const s of active) {
    for (const g of new Set(s.groups)) groupFrequency[g] = (groupFrequency[g] ?? 0) + 1;
    const byGroup = plannedSetsByGroup(s.exercises, s.groups, ctx.exerciseMap, ctx.secondaryWeight);
    for (const [g, v] of byGroup) setsByGroup[g] = Math.round(((setsByGroup[g] ?? 0) + v) * 10) / 10;
  }

  const conflicts: WeeklyConflict[] = [];
  const sorted = [...active].sort((a, b) => a.date.localeCompare(b.date));
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i]!;
      const b = sorted[j]!;
      if (daysBetween(a.date, b.date) !== 1) continue;
      const overlap = recoveryOverlap(a, b, ctx);
      if (overlap.length === 0) continue;
      conflicts.push({
        dates: [a.date, b.date],
        groups: overlap,
        message: `${listGroups(overlap).replace(/^./, (c) => c.toUpperCase())} en días consecutivos (${dayName(a.date)} y ${dayName(b.date)}). Podrías acumular fatiga si repites este volumen.`,
      });
    }
  }

  const perDay = new Map<DateKey, number>();
  for (const s of active) perDay.set(s.date, (perDay.get(s.date) ?? 0) + 1);

  return {
    plannedSessions: active.length,
    completedSessions: active.filter((s) => s.status === 'completed').length,
    pendingSessions: active.filter((s) => s.status === 'planned').length,
    restDays: days.filter((d) => !perDay.has(d)).length,
    totalPlannedMinutes: active.reduce((acc, s) => acc + s.estimatedMin, 0),
    groupFrequency,
    plannedSetsByGroup: setsByGroup,
    conflicts,
    sameDayDoubles: [...perDay].filter(([, n]) => n > 1).map(([d]) => d),
  };
}
