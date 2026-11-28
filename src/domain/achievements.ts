import { addDaysKey, weekStartOf } from './dates';
import { exerciseProgress, weeklyStreak } from './analytics';
import { weeklyGoalProgress } from './goals';
import type { DateKey, ExerciseSet, PersonalRecord, WeeklyGoal, Workout, WorkoutExercise } from './types';

const shortDate = (d: DateKey) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

export interface AchievementContext {
  today: DateKey;
  workouts: readonly Workout[];
  exercises: readonly WorkoutExercise[];
  sets: readonly ExerciseSet[];
  records: readonly PersonalRecord[];
  goals: readonly WeeklyGoal[];
  weeklyTarget: number;
}

export interface AchievementResult {
  unlocked: boolean;
  evidence: string;
  progress?: { current: number; target: number };
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: 'flag' | 'calendar' | 'flame' | 'trophy' | 'trending' | 'target' | 'heart' | 'medal' | 'route';
  evaluate: (ctx: AchievementContext) => AchievementResult;
}

const completed = (ctx: AchievementContext) => ctx.workouts.filter((w) => w.status === 'completed');
const activeDates = (ctx: AchievementContext) => completed(ctx).map((w) => w.date);

function sessionsMilestone(id: string, n: number, title: string): AchievementDef {
  return {
    id,
    title,
    description: `Completa ${n} entrenamientos.`,
    icon: 'medal',
    evaluate: (ctx) => {
      const c = completed(ctx).length;
      return { unlocked: c >= n, evidence: `${c} entrenamientos completados`, progress: { current: Math.min(c, n), target: n } };
    },
  };
}

function cardioKm(ctx: AchievementContext): number {
  const ids = new Set(completed(ctx).map((w) => w.id));
  return ctx.exercises.filter((e) => ids.has(e.workoutId)).reduce((a, e) => a + (e.cardio?.distanceKm ?? 0), 0);
}

/**
 * Logros. Todos se evalúan sobre eventos reales almacenados; ninguno premia entrenar a diario
 * (las rachas son semanales y respetan los descansos).
 */
export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_workout',
    title: 'Primer paso',
    description: 'Completa tu primer entrenamiento.',
    icon: 'flag',
    evaluate: (ctx) => {
      const first = [...completed(ctx)].sort((a, b) => a.startedAt.localeCompare(b.startedAt))[0];
      return { unlocked: !!first, evidence: first ? `«${first.name}», ${shortDate(first.date)}` : '', progress: { current: first ? 1 : 0, target: 1 } };
    },
  },
  {
    id: 'first_week',
    title: 'Semana completa',
    description: 'Cumple tu objetivo de días activos en una semana.',
    icon: 'calendar',
    evaluate: (ctx) => {
      const s = weeklyStreak(activeDates(ctx), ctx.weeklyTarget, ctx.today);
      return { unlocked: s.best >= 1, evidence: `Objetivo de ${ctx.weeklyTarget} días cumplido`, progress: { current: Math.min(1, s.best), target: 1 } };
    },
  },
  {
    id: 'first_month',
    title: 'Un mes de constancia',
    description: 'Cumple tu objetivo semanal 4 semanas seguidas.',
    icon: 'flame',
    evaluate: (ctx) => {
      const s = weeklyStreak(activeDates(ctx), ctx.weeklyTarget, ctx.today);
      return { unlocked: s.best >= 4, evidence: `Mejor racha: ${s.best} semanas`, progress: { current: Math.min(4, s.best), target: 4 } };
    },
  },
  {
    id: 'streak_12',
    title: 'Hábito consolidado',
    description: 'Cumple tu objetivo semanal 12 semanas seguidas.',
    icon: 'flame',
    evaluate: (ctx) => {
      const s = weeklyStreak(activeDates(ctx), ctx.weeklyTarget, ctx.today);
      return { unlocked: s.best >= 12, evidence: `Mejor racha: ${s.best} semanas`, progress: { current: Math.min(12, s.best), target: 12 } };
    },
  },
  {
    id: 'first_record',
    title: 'Primer récord',
    description: 'Supera por primera vez una de tus mejores marcas.',
    icon: 'trophy',
    evaluate: (ctx) => {
      const r = [...ctx.records].sort((a, b) => a.achievedAt.localeCompare(b.achievedAt))[0];
      return { unlocked: !!r, evidence: r ? `${r.exerciseName}` : '', progress: { current: r ? 1 : 0, target: 1 } };
    },
  },
  {
    id: 'records_10',
    title: 'Coleccionista de marcas',
    description: 'Consigue 10 récords personales.',
    icon: 'trophy',
    evaluate: (ctx) => ({ unlocked: ctx.records.length >= 10, evidence: `${ctx.records.length} récords`, progress: { current: Math.min(10, ctx.records.length), target: 10 } }),
  },
  {
    id: 'strength_progress',
    title: 'Más fuerte',
    description: 'Mejora un 10 % el 1RM estimado de un ejercicio respecto a tu primera sesión.',
    icon: 'trending',
    evaluate: (ctx) => {
      let best = 0;
      let name = '';
      const ids = new Set(ctx.exercises.filter((e) => e.snapshot.type === 'weight_reps').map((e) => e.exerciseId));
      for (const id of ids) {
        const pts = exerciseProgress(id, ctx).filter((p) => p.bestE1rm !== null);
        if (pts.length < 2) continue;
        const gain = Math.max(...pts.slice(1).map((p) => p.bestE1rm!)) / pts[0]!.bestE1rm! - 1;
        if (gain > best) {
          best = gain;
          name = ctx.exercises.find((e) => e.exerciseId === id)!.snapshot.nameEs;
        }
      }
      const pct = Math.round(best * 100);
      return { unlocked: best >= 0.1, evidence: name ? `${name}: +${pct} % (estimado)` : '', progress: { current: Math.min(10, Math.max(0, pct)), target: 10 } };
    },
  },
  {
    id: 'weekly_goals',
    title: 'Objetivos cumplidos',
    description: 'Cumple todos tus objetivos semanales en una semana.',
    icon: 'target',
    evaluate: (ctx) => {
      const active = ctx.goals.filter((g) => g.active);
      if (active.length === 0) return { unlocked: false, evidence: '', progress: { current: 0, target: 1 } };
      const first = [...completed(ctx)].map((w) => w.date).sort()[0];
      if (!first) return { unlocked: false, evidence: '', progress: { current: 0, target: 1 } };
      for (let w = weekStartOf(first); w <= ctx.today; w = addDaysKey(w, 7)) {
        const p = weeklyGoalProgress(active, w, ctx);
        if (p.every((g) => g.met)) return { unlocked: true, evidence: `Semana del ${shortDate(w)}`, progress: { current: 1, target: 1 } };
      }
      return { unlocked: false, evidence: '', progress: { current: 0, target: 1 } };
    },
  },
  {
    id: 'cardio_5',
    title: 'Corazón activo',
    description: 'Completa 5 sesiones con cardio.',
    icon: 'heart',
    evaluate: (ctx) => {
      const ids = new Set(completed(ctx).map((w) => w.id));
      const n = new Set(ctx.exercises.filter((e) => ids.has(e.workoutId) && e.snapshot.type === 'cardio' && (e.cardio?.durationSec ?? 0) > 0).map((e) => e.workoutId)).size;
      return { unlocked: n >= 5, evidence: `${n} sesiones con cardio`, progress: { current: Math.min(5, n), target: 5 } };
    },
  },
  {
    id: 'cardio_42k',
    title: 'Maratón acumulada',
    description: 'Acumula 42,2 km de cardio registrados.',
    icon: 'route',
    evaluate: (ctx) => {
      const km = Math.round(cardioKm(ctx) * 10) / 10;
      return { unlocked: km >= 42.195, evidence: `${km} km acumulados`, progress: { current: Math.min(42, Math.floor(km)), target: 42 } };
    },
  },
  sessionsMilestone('sessions_10', 10, '10 entrenamientos'),
  sessionsMilestone('sessions_50', 50, '50 entrenamientos'),
  sessionsMilestone('sessions_100', 100, '100 entrenamientos'),
];

export function evaluateAchievements(ctx: AchievementContext): { def: AchievementDef; result: AchievementResult }[] {
  return ACHIEVEMENTS.map((def) => ({ def, result: def.evaluate(ctx) }));
}
