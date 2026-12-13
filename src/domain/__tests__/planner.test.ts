import { describe, expect, it } from 'vitest';
import { generatePlan, profileProblems } from '@/domain/planner/engine';
import { LIBRARY_EXERCISES } from '@/db/seed/exercises';
import { MUSCULAR_GROUPS } from '@/domain/muscles';
import type { Exercise, PlanningProfile, Weekday } from '@/domain/types';

const library: Exercise[] = LIBRARY_EXERCISES.map((e) => ({ ...e, source: 'library', archived: false, createdAt: '', updatedAt: '' }));
const byId = new Map(library.map((e) => [e.id, e]));

function profile(p: Partial<PlanningProfile> = {}): PlanningProfile {
  const days: Weekday[] = p.availableDays ?? [0, 2, 4];
  return {
    daysPerWeek: days.length,
    availableDays: days,
    minutesPerDay: Object.fromEntries(days.map((d) => [d, 60])),
    objectives: ['hypertrophy'],
    priorityGroups: [],
    includedGroups: MUSCULAR_GROUPS.filter((g) => g !== 'forearms'),
    includeCardio: false,
    cardioSessions: 0,
    dedicatedCore: false,
    equipment: [],
    preferredExerciseIds: [],
    dislikedExerciseIds: [],
    experience: 'intermediate',
    avoidPatterns: [],
    ...p,
  };
}

describe('asistente de planificación', () => {
  it('valida el perfil', () => {
    expect(profileProblems(profile({ availableDays: [] }))).toContain('Elige al menos un día disponible.');
    expect(profileProblems(profile())).toEqual([]);
  });

  it('solo usa días disponibles, respeta la duración y no deja grupos sin estímulo', () => {
    const plan = generatePlan(profile(), library);
    expect(plan.sessions.map((s) => s.weekday)).toEqual([0, 2, 4]);
    for (const s of plan.sessions) expect(s.estimatedMin).toBeLessThanOrEqual(65);
    const groups = new Set(plan.sessions.flatMap((s) => s.groups));
    for (const g of ['chest', 'back', 'quads', 'hamstrings', 'shoulders']) expect(groups.has(g as never)).toBe(true);
    expect(plan.explanation.length).toBeGreaterThan(3);
    expect(plan.breakdown.length).toBeGreaterThan(0);
  });

  it('es determinista y regenerar ofrece una alternativa', () => {
    const a = generatePlan(profile({ availableDays: [0, 1, 3, 4] }), library);
    const b = generatePlan(profile({ availableDays: [0, 1, 3, 4] }), library);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const c = generatePlan(profile({ availableDays: [0, 1, 3, 4] }), library, 1);
    expect(JSON.stringify(c.sessions)).not.toBe(JSON.stringify(a.sessions));
  });

  it('evita pierna intensa en días consecutivos cuando hay alternativa', () => {
    const plan = generatePlan(profile({ availableDays: [0, 1, 2, 3] }), library);
    const legDays = plan.sessions.filter((s) => s.groups.includes('quads')).map((s) => s.weekday);
    for (let i = 1; i < legDays.length; i++) expect(legDays[i]! - legDays[i - 1]!).toBeGreaterThan(1);
  });

  it('respeta equipamiento, ejercicios a evitar y patrones restringidos', () => {
    const plan = generatePlan(profile({ equipment: ['dumbbell', 'bodyweight'], dislikedExerciseIds: ['push-up'], avoidPatterns: ['hinge'] }), library);
    const used = plan.sessions.flatMap((s) => s.exercises.map((e) => byId.get(e.exerciseId)!));
    expect(used.length).toBeGreaterThan(0);
    for (const e of used) {
      expect(e.equipment.some((x) => ['dumbbell', 'bodyweight'].includes(x))).toBe(true);
      expect(e.id).not.toBe('push-up');
      expect(e.movementPattern).not.toBe('hinge');
    }
  });

  it('prioriza grupos elegidos y respeta preferidos', () => {
    const plan = generatePlan(profile({ priorityGroups: ['glutes'], preferredExerciseIds: ['hip-thrust'] }), library);
    const freq = plan.sessions.filter((s) => s.groups.includes('glutes')).length;
    expect(freq).toBeGreaterThanOrEqual(2);
    expect(plan.sessions.some((s) => s.exercises.some((e) => e.exerciseId === 'hip-thrust'))).toBe(true);
  });

  it('coloca cardio en días libres y avisa si no cabe', () => {
    const plan = generatePlan(profile({ availableDays: [0, 1, 2, 3, 4], daysPerWeek: 5, includeCardio: true, cardioSessions: 1 }), library);
    expect(plan.sessions.filter((s) => s.kind === 'cardio')).toHaveLength(1);
    expect(plan.sessions).toHaveLength(5);
    const tight = generatePlan(profile({ availableDays: [0, 2], minutesPerDay: { 0: 30, 2: 30 }, includeCardio: true, cardioSessions: 3 }), library);
    expect(tight.warnings.join(' ')).toMatch(/cardio/);
  });

  it('avisa si se piden más días de los disponibles y genera un plan solo de cardio', () => {
    const p = generatePlan(profile({ availableDays: [1, 3], daysPerWeek: 4 }), library);
    expect(p.warnings[0]).toMatch(/solo has marcado 2/);
    const cardioOnly = generatePlan(profile({ includedGroups: ['cardio'], includeCardio: true, cardioSessions: 3 }), library);
    expect(cardioOnly.sessions.every((s) => s.kind === 'cardio')).toBe(true);
    expect(cardioOnly.sessions).toHaveLength(3);
  });

  it('añade bloques de core dedicados', () => {
    const plan = generatePlan(profile({ dedicatedCore: true }), library);
    const coreIds = new Set(library.filter((e) => e.category === 'core').map((e) => e.id));
    expect(plan.sessions.filter((s) => s.exercises.some((e) => coreIds.has(e.exerciseId))).length).toBeGreaterThanOrEqual(1);
  });
});

describe('avisos del plan propuesto', () => {
  it('no repite avisos de otras alternativas comparadas', async () => {
    const { generatePlan } = await import('@/domain/planner/engine');
    const { defaultPlanningProfile } = await import('@/domain/onboarding');
    const { LIBRARY_EXERCISES } = await import('@/db/seed/exercises');
    const library = LIBRARY_EXERCISES.map((e) => ({ ...e, source: 'library' as const, archived: false, createdAt: '', updatedAt: '' }));
    const profile = { ...defaultPlanningProfile({ experience: 'intermediate', objectives: ['fat_loss'], daysPerWeek: 4, minutesPerSession: 45 }), includeCardio: true, cardioSessions: 4 };
    const plan = generatePlan(profile, library);
    expect(new Set(plan.warnings).size).toBe(plan.warnings.length);
    expect(plan.warnings.length).toBeLessThanOrEqual(2);
  });

  it('nombra cada racha de días seguidos una sola vez en la explicación', () => {
    const plan = generatePlan(profile({ availableDays: [0, 1, 2, 3, 4] }), library);
    const runs = plan.breakdown.filter((b) => /días seguidos/.test(b.label));
    expect(runs).toHaveLength(1);
    expect(runs[0]!.label).toBe('5 días seguidos de entrenamiento');
    expect(plan.explanation.join(' ')).not.toMatch(/Compromisos|puntos/);
  });

  it('acepta los siete días si el usuario los elige y lo dice en la explicación', () => {
    const plan = generatePlan(profile({ availableDays: [0, 1, 2, 3, 4, 5, 6] }), library);
    expect(plan.sessions.map((s) => s.weekday)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(plan.explanation.join(' ')).toMatch(/Sin días de descanso/);
  });

  it('las sesiones largas (120 min) no se llenan de ejercicios: más no da más resultado', () => {
    const plan = generatePlan(profile({ minutesPerDay: { 0: 120, 2: 120, 4: 120 } }), library);
    for (const s of plan.sessions) {
      expect(s.exercises.length).toBeLessThanOrEqual(7);
      expect(s.exercises.length).toBeGreaterThanOrEqual(5);
    }
    expect(plan.explanation.join(' ')).toMatch(/más ejercicios no darían más resultado/);
  });
});
