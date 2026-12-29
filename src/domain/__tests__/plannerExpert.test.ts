import { describe, expect, it } from 'vitest';
import { generatePlan, suggestSessionExercises, weeklyGroupSets } from '@/domain/planner/engine';
import { maxExercisesPerSession, weeklySetTarget } from '@/domain/planner/programming';
import { PLACE_EQUIPMENT, withDays, withGoal, withMinutes } from '@/domain/planner/assistantProfile';
import { defaultPlanningProfile, spreadTrainingDays } from '@/domain/onboarding';
import { LIBRARY_EXERCISES } from '@/db/seed/exercises';
import type { Exercise, ExperienceLevel, PlanningProfile, TrainingGroup, TrainingObjective } from '@/domain/types';

/**
 * Criterio de entrenador: reglas que un buen profesional nunca se salta, comprobadas sobre una
 * matriz de perfiles (nivel × objetivo × días × tiempo × material).
 */
const library: Exercise[] = LIBRARY_EXERCISES.map((e) => ({ ...e, source: 'library', archived: false, createdAt: '', updatedAt: '' }));
const byId = new Map(library.map((e) => [e.id, e]));
const ex = (id: string) => byId.get(id)!;
const COMPOUND = new Set(['horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull', 'squat', 'hinge', 'lunge']);

function make(experience: ExperienceLevel, goal: TrainingObjective, days: number, minutes: number, extra: Partial<PlanningProfile> = {}): PlanningProfile {
  return { ...withMinutes(withDays(withGoal(defaultPlanningProfile({ experience, objectives: [goal] }), goal), spreadTrainingDays(days)), minutes), ...extra };
}

const LEVELS: ExperienceLevel[] = ['beginner', 'intermediate', 'advanced'];
const GOALS: TrainingObjective[] = ['hypertrophy', 'strength', 'fat_loss', 'health', 'endurance', 'performance'];
const MATRIX = LEVELS.flatMap((l) => GOALS.flatMap((g) => [2, 3, 4, 5, 6].flatMap((d) => [45, 75].map((m) => ({ l, g, d, m, p: make(l, g, d, m) })))));

// Cada caso genera un plan por combinación de la matriz: con toda la batería en paralelo pasan de 5 s.
describe('Atlas programa como un entrenador', { timeout: 20_000 }, () => {
  it('nunca se pasa de ejercicios por sesión ni del tiempo disponible', () => {
    for (const { l, m, p } of MATRIX) {
      for (const s of generatePlan(p, library).sessions) {
        if (s.kind === 'cardio') continue;
        const strength = s.exercises.filter((e) => ex(e.exerciseId).type !== 'cardio');
        expect(strength.length, `${l} ${m}min ${s.name}`).toBeLessThanOrEqual(maxExercisesPerSession(m, l));
        expect(s.estimatedMin, `${l} ${p.objectives[0]} ${p.daysPerWeek}d ${m}min ${s.name}`).toBeLessThanOrEqual(m + 5);
      }
    }
  });

  it('empuje no lleva tirones ni deltoide posterior; tirón no lleva presses', () => {
    for (const { p } of MATRIX) {
      for (const s of generatePlan(p, library).sessions) {
        const used = s.exercises.map((e) => ex(e.exerciseId));
        if (s.name.startsWith('Empuje')) for (const e of used) {
          expect(e.primaryMuscles, `${s.name}: ${e.nameEs}`).not.toContain('rear_delts');
          expect(['horizontal_pull', 'vertical_pull']).not.toContain(e.movementPattern);
        }
        if (s.name.startsWith('Tirón')) for (const e of used) expect(['horizontal_push', 'vertical_push'], `${s.name}: ${e.nameEs}`).not.toContain(e.movementPattern);
      }
    }
  });

  it('cada sesión de fuerza empieza por un multiarticular y no repite el mismo patrón más de dos veces', () => {
    for (const { p } of MATRIX) {
      for (const s of generatePlan(p, library).sessions) {
        if (s.kind === 'cardio') continue;
        expect(COMPOUND.has(ex(s.exercises[0]!.exerciseId).movementPattern), `${s.name} empieza por ${ex(s.exercises[0]!.exerciseId).nameEs}`).toBe(true);
        const counts = new Map<string, number>();
        for (const pe of s.exercises) {
          const e = ex(pe.exerciseId);
          if (!COMPOUND.has(e.movementPattern)) continue;
          const k = `${e.movementPattern}:${e.primaryMuscles[0]}`;
          counts.set(k, (counts.get(k) ?? 0) + 1);
        }
        for (const [k, n] of counts) expect(n, `${s.name} repite ${k}`).toBeLessThanOrEqual(2);
      }
    }
  });

  it('la prescripción cambia con el objetivo', () => {
    const first = (g: TrainingObjective) => generatePlan(make('intermediate', g, 4, 75), library).sessions.filter((s) => s.kind !== 'cardio').map((s) => s.exercises[0]!);
    for (const pe of first('strength')) {
      expect(pe.repsMax).toBeLessThanOrEqual(6);
      expect(pe.restSec).toBeGreaterThanOrEqual(150);
    }
    for (const pe of first('hypertrophy')) expect([pe.repsMin, pe.repsMax]).toEqual([6, 10]);
    for (const pe of first('endurance')) expect(pe.repsMin).toBeGreaterThanOrEqual(10);
  });

  it('a un principiante: cuerpo completo con hasta 3 días, nada avanzado y nunca menos de 6 repeticiones', () => {
    for (const g of GOALS) {
      const plan = generatePlan(make('beginner', g, 3, 60), library);
      expect(plan.splitType, g).toBe('full_body');
      for (const s of plan.sessions) for (const pe of s.exercises) {
        expect(ex(pe.exerciseId).difficulty).not.toBe('advanced');
        if (pe.repsMax > 0) expect(pe.repsMin).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it('con 4 o más días nunca propone un grupo por día (cada músculo solo una vez)', () => {
    for (const { d, p } of MATRIX) if (d >= 4) expect(generatePlan(p, library).splitType).not.toBe('bro_split');
  });

  it('el volumen semanal de los grupos grandes queda en su rango cuando hay días y tiempo', () => {
    for (const l of LEVELS) {
      const p = make(l, 'hypertrophy', 4, 75);
      const totals = weeklyGroupSets(generatePlan(p, library).sessions, byId);
      for (const g of ['chest', 'back', 'quads', 'hamstrings'] as TrainingGroup[]) {
        const [min, max] = weeklySetTarget(g, l, 'hypertrophy', false);
        expect(totals.get(g) ?? 0, `${l} ${g}`).toBeGreaterThanOrEqual(min - 1);
        expect(totals.get(g) ?? 0, `${l} ${g}`).toBeLessThanOrEqual(max + 1);
      }
    }
  });

  it('en un gimnasio no propone sustitutos de casa (bandas, remo invertido…)', () => {
    for (const { p } of MATRIX) for (const s of generatePlan(p, library).sessions) for (const pe of s.exercises) {
      expect(ex(pe.exerciseId).equipment.every((x) => x === 'band'), ex(pe.exerciseId).nameEs).toBe(false);
      expect(['inverted-row', 'pike-push-up', 'bodyweight-squat']).not.toContain(pe.exerciseId);
    }
  });

  it('sin material, un principiante tiene espalda, pierna y empuje', () => {
    const plan = generatePlan(make('beginner', 'hypertrophy', 3, 45, { equipment: [...PLACE_EQUIPMENT.bodyweight] }), library);
    const used = plan.sessions.flatMap((s) => s.exercises.map((e) => ex(e.exerciseId)));
    for (const e of used) expect(e.equipment).toContain('bodyweight');
    expect(used.some((e) => e.movementPattern === 'horizontal_pull' || e.movementPattern === 'vertical_pull')).toBe(true);
    expect(used.some((e) => e.movementPattern === 'squat')).toBe(true);
    expect(used.some((e) => e.movementPattern === 'horizontal_push')).toBe(true);
  });

  it('con molestias de rodilla: sin sentadillas ni zancadas y cardio de bajo impacto', () => {
    const plan = generatePlan(make('intermediate', 'fat_loss', 4, 60, { avoidPatterns: ['squat', 'lunge'] }), library);
    for (const s of plan.sessions) for (const pe of s.exercises) {
      const e = ex(pe.exerciseId);
      expect(['squat', 'lunge']).not.toContain(e.movementPattern);
      if (e.type === 'cardio') expect(['running', 'treadmill-run', 'jump-rope']).not.toContain(e.id);
    }
    expect(plan.explanation.join(' ')).toMatch(/rodillas/);
  });

  it('perder grasa con 3 días y 2 de cardio: el cardio cabe reservando su tiempo', () => {
    const plan = generatePlan(make('intermediate', 'fat_loss', 3, 60), library);
    const cardio = plan.sessions.flatMap((s) => s.exercises.filter((e) => ex(e.exerciseId).type === 'cardio'));
    expect(cardio).toHaveLength(2);
    expect(plan.warnings).toEqual([]);
    for (const s of plan.sessions) expect(s.estimatedMin).toBeLessThanOrEqual(65);
  });

  it('la explicación habla claro: sin puntos ni jerga y con las cifras del plan', () => {
    for (const { p } of MATRIX.slice(0, 40)) {
      const text = generatePlan(p, library).explanation.join(' ');
      expect(text).not.toMatch(/puntos|Compromisos|estímulo|adecuada para/);
      expect(text).toMatch(/series a la semana/);
    }
  });

  it('«Proponer ejercicios» para un empuje usa la sesión de empuje', () => {
    const p = make('intermediate', 'hypertrophy', 3, 60);
    const list = suggestSessionExercises(['chest', 'shoulders', 'triceps'], 60, library, p).map((e) => ex(e.exerciseId));
    expect(list.length).toBeGreaterThanOrEqual(5);
    expect(list.some((e) => e.primaryMuscles.includes('rear_delts'))).toBe(false);
    expect(list[0]!.movementPattern).toBe('horizontal_push');
  });
});
