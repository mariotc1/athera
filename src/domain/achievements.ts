import { addDaysKey, weekStartOf } from './dates';
import { exerciseProgress, weeklyStreak } from './analytics';
import { weeklyGoalProgress } from './goals';
import { workoutTotals } from './workoutMetrics';
import type { DateKey, ExerciseSet, PersonalRecord, UnlockedAchievement, WeeklyGoal, Workout, WorkoutExercise } from './types';

/**
 * Logros como medallas con niveles (bronce → plata → oro → platino → titanio). Cada familia mide
 * algo real y acumulado; subir de nivel cuesta cada vez más. Nada premia entrenar a diario: la
 * constancia es semanal y respeta los descansos. Una vez ganada, una medalla no se retira.
 */

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'titanium';
export const TIERS: readonly Tier[] = ['bronze', 'silver', 'gold', 'platinum', 'titanium'];
export const TIER_LABEL: Record<Tier, string> = { bronze: 'Bronce', silver: 'Plata', gold: 'Oro', platinum: 'Platino', titanium: 'Titanio' };

export type AchievementIcon = 'flame' | 'target' | 'dumbbell' | 'trophy' | 'weight' | 'trending' | 'route' | 'clock';

export interface AchievementContext {
  today: DateKey;
  workouts: readonly Workout[];
  exercises: readonly WorkoutExercise[];
  sets: readonly ExerciseSet[];
  records: readonly PersonalRecord[];
  goals: readonly WeeklyGoal[];
  weeklyTarget: number;
}

export interface AchievementFamily {
  id: string;
  title: string;
  icon: AchievementIcon;
  /** Umbral de cada nivel, de bronce a titanio. */
  thresholds: readonly [number, number, number, number, number];
  /** Qué hay que conseguir para un umbral («12 semanas seguidas cumpliendo tu objetivo»). */
  goal: (n: number) => string;
  /** Valor actual («12 semanas»). */
  format: (n: number) => string;
  measure: (ctx: AchievementContext) => number;
}

const completed = (ctx: AchievementContext) => ctx.workouts.filter((w) => w.status === 'completed');
const nf = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
const plural = (n: number, one: string, many: string) => `${nf(n)} ${n === 1 ? one : many}`;

/** Semanas en las que se cumplió el objetivo de días y, si los hay, todos los objetivos semanales. */
export function perfectWeeks(ctx: AchievementContext): number {
  const done = completed(ctx);
  const first = done.map((w) => w.date).sort()[0];
  if (!first) return 0;
  const active = ctx.goals.filter((g) => g.active);
  let n = 0;
  for (let w = weekStartOf(first); w <= ctx.today; w = addDaysKey(w, 7)) {
    // La semana en curso cuenta en cuanto se cumple; las pasadas, si se cumplieron.
    const days = new Set(done.filter((x) => x.date >= w && x.date <= addDaysKey(w, 6)).map((x) => x.date)).size;
    if (days < ctx.weeklyTarget) continue;
    if (active.length && !weeklyGoalProgress(active, w, ctx).every((g) => g.met)) continue;
    n += 1;
  }
  return n;
}

function bestStrengthGainPct(ctx: AchievementContext): number {
  let best = 0;
  const ids = new Set(ctx.exercises.filter((e) => e.snapshot.type === 'weight_reps').map((e) => e.exerciseId));
  for (const id of ids) {
    const pts = exerciseProgress(id, ctx).filter((p) => p.bestE1rm !== null);
    if (pts.length < 2) continue;
    best = Math.max(best, Math.max(...pts.slice(1).map((p) => p.bestE1rm!)) / pts[0]!.bestE1rm! - 1);
  }
  return Math.round(best * 100);
}

export const FAMILIES: readonly AchievementFamily[] = [
  {
    id: 'constancy',
    title: 'Constancia',
    icon: 'flame',
    thresholds: [1, 4, 12, 26, 52],
    goal: (n) => `${plural(n, 'semana', 'semanas seguidas')} cumpliendo tu objetivo de días`,
    format: (n) => plural(n, 'semana', 'semanas'),
    measure: (ctx) => weeklyStreak(completed(ctx).map((w) => w.date), ctx.weeklyTarget, ctx.today).best,
  },
  {
    id: 'perfect_weeks',
    title: 'Semanas perfectas',
    icon: 'target',
    thresholds: [1, 4, 12, 26, 52],
    goal: (n) => `${plural(n, 'semana', 'semanas')} cumpliendo todos tus objetivos`,
    format: (n) => plural(n, 'semana', 'semanas'),
    measure: perfectWeeks,
  },
  {
    id: 'sessions',
    title: 'Entrenamientos',
    icon: 'dumbbell',
    thresholds: [10, 50, 100, 250, 500],
    goal: (n) => `Completa ${nf(n)} entrenamientos`,
    format: (n) => plural(n, 'entreno', 'entrenos'),
    measure: (ctx) => completed(ctx).length,
  },
  {
    id: 'records',
    title: 'Récords',
    icon: 'trophy',
    thresholds: [1, 10, 50, 150, 300],
    goal: (n) => `Consigue ${plural(n, 'récord personal', 'récords personales')}`,
    format: (n) => plural(n, 'récord', 'récords'),
    measure: (ctx) => ctx.records.length,
  },
  {
    id: 'tonnage',
    title: 'Toneladas',
    icon: 'weight',
    thresholds: [10, 50, 150, 500, 1000],
    goal: (n) => `Levanta ${nf(n)} toneladas en total`,
    format: (n) => `${nf(n)} t`,
    measure: (ctx) => {
      const ids = new Set(completed(ctx).map((w) => w.id));
      return Math.floor(workoutTotals(ctx.exercises.filter((e) => ids.has(e.workoutId)), ctx.sets.filter((s) => ids.has(s.workoutId))).volumeKg / 100) / 10;
    },
  },
  {
    id: 'stronger',
    title: 'Más fuerte',
    icon: 'trending',
    thresholds: [10, 25, 50, 75, 100],
    goal: (n) => `Mejora un ${n} % tu 1RM estimado en un ejercicio`,
    format: (n) => `+${n} %`,
    measure: bestStrengthGainPct,
  },
  {
    id: 'cardio_km',
    title: 'Kilómetros',
    icon: 'route',
    thresholds: [10, 42, 100, 250, 500],
    goal: (n) => `Acumula ${nf(n)} km de cardio`,
    format: (n) => `${nf(n)} km`,
    measure: (ctx) => {
      const ids = new Set(completed(ctx).map((w) => w.id));
      return Math.floor(ctx.exercises.filter((e) => ids.has(e.workoutId)).reduce((a, e) => a + (e.cardio?.distanceKm ?? 0), 0) * 10) / 10;
    },
  },
  {
    id: 'hours',
    title: 'Horas',
    icon: 'clock',
    thresholds: [10, 50, 100, 250, 500],
    goal: (n) => `Entrena ${nf(n)} horas en total`,
    format: (n) => `${nf(n)} h`,
    measure: (ctx) => Math.floor(completed(ctx).reduce((a, w) => a + (w.durationSec ?? 0), 0) / 360) / 10,
  },
];

export const TOTAL_MEDALS = FAMILIES.length * TIERS.length;

export const achievementId = (family: string, tier: Tier) => `${family}:${tier}`;

export interface FamilyStatus {
  family: AchievementFamily;
  value: number;
  /** Nivel más alto alcanzado (o null si ninguno). */
  tier: Tier | null;
  /** Siguiente nivel y su umbral (null si ya es titanio). */
  next: { tier: Tier; target: number } | null;
}

export function familyStatus(family: AchievementFamily, value: number): FamilyStatus {
  const reached = family.thresholds.filter((t) => value >= t).length;
  return {
    family,
    value,
    tier: reached ? TIERS[reached - 1]! : null,
    next: reached < TIERS.length ? { tier: TIERS[reached]!, target: family.thresholds[reached]! } : null,
  };
}

export function evaluateFamilies(ctx: AchievementContext): FamilyStatus[] {
  return FAMILIES.map((f) => familyStatus(f, f.measure(ctx)));
}

/** Medallas alcanzadas con los datos actuales (cada nivel es una medalla). */
export function reachedMedals(statuses: readonly FamilyStatus[]): { id: string; family: AchievementFamily; tier: Tier; evidence: string }[] {
  return statuses.flatMap((s) =>
    TIERS.slice(0, s.tier ? TIERS.indexOf(s.tier) + 1 : 0).map((tier) => ({ id: achievementId(s.family.id, tier), family: s.family, tier, evidence: s.family.format(s.value) })),
  );
}

/** Título legible de una medalla guardada: «Constancia · Oro». */
export function describeMedal(id: string): { family: AchievementFamily; tier: Tier } | null {
  const [fid, tier] = id.split(':');
  const family = FAMILIES.find((f) => f.id === fid);
  return family && TIERS.includes(tier as Tier) ? { family, tier: tier as Tier } : null;
}

/** Medallas desbloqueadas válidas (descarta los logros del sistema anterior), más recientes primero. */
export function validUnlocked(unlocked: readonly UnlockedAchievement[]): (UnlockedAchievement & { family: AchievementFamily; tier: Tier })[] {
  return unlocked
    .map((u) => ({ ...u, medal: describeMedal(u.id) }))
    .filter((u): u is UnlockedAchievement & { medal: { family: AchievementFamily; tier: Tier } } => !!u.medal)
    .map(({ medal, ...u }) => ({ ...u, family: medal.family, tier: medal.tier }))
    .sort((a, b) => b.unlockedAt.localeCompare(a.unlockedAt) || TIERS.indexOf(b.tier) - TIERS.indexOf(a.tier));
}
