import { describe, expect, it } from 'vitest';
import { analyzeWeek, evaluateTargetDate, moveOptions, recoveryOverlap, type SchedulingContext } from '@/domain/scheduling';
import { estimateSessionMinutes, groupsFromExercises, inferSessionKind, plannedSetsByGroup, plannedSetsByMuscle } from '@/domain/planning';
import { recoveryWindowHours, setsFactor } from '@/domain/recovery';
import { LIBRARY_EXERCISES } from '@/db/seed/exercises';
import type { Exercise, PlannedExercise, ScheduledSession } from '@/domain/types';

const exerciseMap = new Map<string, Exercise>(LIBRARY_EXERCISES.map((e) => [e.id, { ...e, source: 'library', archived: false, createdAt: '', updatedAt: '' }]));
const ctx: SchedulingContext = { exerciseMap, secondaryWeight: 0.5, recoveryMultiplier: 1, today: '2026-11-23' };

const pe = (exerciseId: string, sets = 3, restSec = 90): PlannedExercise => ({ key: exerciseId, exerciseId, sets, repsMin: 8, repsMax: 12, restSec });

let n = 0;
function session(date: string, name: string, exercises: PlannedExercise[], extra: Partial<ScheduledSession> = {}): ScheduledSession {
  n += 1;
  return {
    id: `s${n}`, date, weekStart: '2026-11-23', planId: null, templateId: null, name, kind: 'strength',
    groups: groupsFromExercises(exercises, exerciseMap), exercises, estimatedMin: 60, status: 'planned',
    customized: false, isDemo: false, createdAt: '', updatedAt: '', ...extra,
  };
}

const legs = [pe('back-squat', 4), pe('leg-press', 3), pe('romanian-deadlift', 3)];
const push = [pe('bench-press-barbell', 4), pe('shoulder-press-dumbbell', 3)];

describe('planificación', () => {
  it('estima la duración a partir de series y descansos', () => {
    // 5 min calentamiento + (60 + 4×45 + 3×120)s + (60 + 3×45 + 2×90)s ≈ 21 min → 20
    expect(estimateSessionMinutes([pe('back-squat', 4, 120), pe('leg-extension', 3, 90)], exerciseMap)).toBe(20);
    expect(estimateSessionMinutes([], exerciseMap)).toBe(0);
    expect(estimateSessionMinutes([{ ...pe('running', 1, 0), durationMin: 30 }], exerciseMap)).toBe(35);
  });

  it('infiere grupos y tipo de sesión', () => {
    expect(groupsFromExercises(push, exerciseMap).sort()).toEqual(['chest', 'shoulders']);
    expect(inferSessionKind(['cardio'])).toBe('cardio');
    expect(inferSessionKind(['chest', 'cardio'])).toBe('mixed');
    expect(inferSessionKind(['core'])).toBe('core');
  });

  it('pondera los músculos secundarios en lugar de contarlos como series completas', () => {
    const sets = plannedSetsByMuscle([pe('bench-press-barbell', 4)], [], exerciseMap, 0.5);
    expect(sets.get('chest')).toBe(4);
    expect(sets.get('triceps')).toBe(2);
  });

  it('cuenta cada serie una vez por grupo aunque implique varios músculos del grupo', () => {
    // Remo con barra: espalda alta + dorsales (primarios), lumbar (secundario) → 4 series de espalda, no 10.
    const byGroup = plannedSetsByGroup([pe('barbell-row', 4)], [], exerciseMap, 0.5);
    expect(byGroup.get('back')).toBe(4);
    expect(byGroup.get('biceps')).toBe(2);
    expect(plannedSetsByGroup([], ['chest', 'cardio'], exerciseMap).get('chest')).toBe(6);
  });
});

describe('heurística de recuperación', () => {
  it('escala con el tamaño muscular y el volumen', () => {
    expect(recoveryWindowHours('quads', { sets: 8 })).toBe(60);
    expect(recoveryWindowHours('biceps', { sets: 8 })).toBe(36);
    expect(recoveryWindowHours('quads', { sets: 2 })).toBeLessThan(recoveryWindowHours('quads', { sets: 16 }));
    expect(recoveryWindowHours('quads', { sets: 8, avgRir: 0 })).toBeGreaterThan(recoveryWindowHours('quads', { sets: 8, avgRir: 4 }));
    expect(recoveryWindowHours('quads', { sets: 8, multiplier: 1.5 })).toBe(90);
    expect(setsFactor(3)).toBeLessThan(setsFactor(20));
  });
});

describe('conflictos de calendario', () => {
  it('detecta pierna en días consecutivos pero no empuje tras pierna', () => {
    const a = session('2026-11-24', 'Pierna', legs);
    const b = session('2026-11-25', 'Pierna 2', legs);
    const c = session('2026-11-25', 'Empuje', push);
    expect(recoveryOverlap(a, b, ctx)).toEqual(expect.arrayContaining(['quads']));
    expect(recoveryOverlap(a, c, ctx)).toEqual([]);
    // Con tres días de margen ya no hay conflicto.
    expect(recoveryOverlap(a, { ...b, date: '2026-11-27' }, ctx)).toEqual([]);
  });

  it('avisa de día ocupado, fecha pasada y recuperación al mover', () => {
    const legDay = session('2026-11-24', 'Pierna', legs);
    const pushDay = session('2026-11-26', 'Empuje', push);
    const moving = session('2026-11-27', 'Pierna B', legs);
    const others = [legDay, pushDay, moving];
    const nextDay = evaluateTargetDate(moving, '2026-11-25', others, ctx);
    expect(nextDay.warnings.map((w) => w.kind)).toContain('recovery');
    const busy = evaluateTargetDate(moving, '2026-11-26', others, ctx);
    expect(busy.warnings.map((w) => w.kind)).toContain('same_day');
    const past = evaluateTargetDate(moving, '2026-11-20', others, ctx);
    expect(past.warnings.map((w) => w.kind)).toContain('past_date');
  });

  it('ignora sesiones canceladas o movidas y recomienda fechas sin avisos', () => {
    const cancelled = session('2026-11-28', 'Pierna', legs, { status: 'cancelled' });
    const moving = session('2026-11-24', 'Pierna B', legs);
    const options = moveOptions(moving, [cancelled, moving], ctx);
    expect(options.some((o) => o.date === '2026-11-24')).toBe(false);
    const sat = options.find((o) => o.date === '2026-11-28');
    expect(sat?.warnings.find((w) => w.kind === 'same_day')).toBeUndefined();
    const recommended = options.filter((o) => o.recommended);
    expect(recommended.length).toBe(2);
    expect(recommended.every((o) => o.warnings.every((w) => w.severity !== 'warning'))).toBe(true);
  });
});

describe('análisis semanal', () => {
  it('cuenta sesiones, descansos, frecuencia y conflictos', () => {
    const sessions = [
      session('2026-11-23', 'Pierna', legs, { status: 'completed' }),
      session('2026-11-24', 'Pierna 2', legs),
      session('2026-11-26', 'Empuje', push),
      session('2026-11-27', 'Movida', push, { status: 'moved' }),
    ];
    const a = analyzeWeek('2026-11-23', sessions, ctx);
    expect(a.plannedSessions).toBe(3);
    expect(a.completedSessions).toBe(1);
    expect(a.pendingSessions).toBe(2);
    expect(a.restDays).toBe(4);
    expect(a.groupFrequency.quads).toBe(2);
    expect(a.groupFrequency.chest).toBe(1);
    expect(a.conflicts).toHaveLength(1);
    expect(a.conflicts[0]!.message).toMatch(/consecutivos/);
  });
});
