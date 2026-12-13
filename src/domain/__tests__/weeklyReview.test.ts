import { describe, expect, it } from 'vitest';
import { reviewEntryState, reviewTeaser, reviewWeekFor, weeklyReview } from '@/domain/weeklyReview';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

const legs = snapshot({ nameEs: 'Sentadilla', primaryMuscles: ['quads', 'glutes'], category: 'legs' });
const press = snapshot({ nameEs: 'Press', primaryMuscles: ['chest'], category: 'chest' });

function week() {
  // Semana del 7 al 13 de diciembre: pierna lunes y jueves, pecho miércoles. Semana anterior: 1 día.
  const w = [workout({ date: '2026-12-07', durationSec: 3600 }), workout({ date: '2026-12-09', durationSec: 3000 }), workout({ date: '2026-12-10', durationSec: 3000 }), workout({ date: '2026-12-01', durationSec: 3000 })];
  const ex = [workoutExercise(w[0]!.id, 'sq', { snapshot: legs }), workoutExercise(w[1]!.id, 'bp', { snapshot: press }), workoutExercise(w[2]!.id, 'sq', { snapshot: legs }), workoutExercise(w[3]!.id, 'bp', { snapshot: press })];
  const sets = ex.flatMap((e) => [set(e, 60, 8), set(e, 60, 8), set(e, 60, 8)]);
  return { workouts: w, exercises: ex, sets, records: [{ id: 'r', exerciseId: 'sq', exerciseName: 'Sentadilla', type: 'max_weight' as const, value: 60, workoutId: w[0]!.id, achievedAt: '2026-12-07T10:00:00.000Z' }] };
}

describe('revisión semanal', () => {
  it('se ofrece el domingo (semana en curso) y el lunes (la que terminó)', () => {
    expect(reviewWeekFor('2026-12-13')).toBe('2026-12-07');
    expect(reviewWeekFor('2026-12-14')).toBe('2026-12-07');
    expect(reviewWeekFor('2026-12-10')).toBeNull();
  });

  it('veredicto, aciertos y mejoras salen de los datos', () => {
    const r = weeklyReview({ data: week(), weekStart: '2026-12-07', sessions: [], weeklyActiveTarget: 3 });
    expect(r).toMatchObject({ days: 3, target: 3, sets: 9, minutes: 160, tone: 'great', headline: 'Semana completa' });
    expect(r.previous).toEqual({ days: 1, sets: 3, minutes: 50 });
    expect(r.wins.join(' ')).toMatch(/Cumpliste tu objetivo: 3 de 3/);
    expect(r.wins.join(' ')).toMatch(/Récord nuevo: Sentadilla/);
    expect(r.wins.join(' ')).toMatch(/6 series más/);
    expect(r.wins.join(' ')).toMatch(/Pierna, dos veces/);
    expect(r.improve.join(' ')).toMatch(/No trabajaste espalda y hombro/);
    expect(r.next).toMatch(/espalda/);
    expect(reviewTeaser(r)).toBe('3 días · 1 cosa a mejorar');
  });

  it('si faltan días lo dice sin culpabilizar, y una semana vacía es descanso', () => {
    const r = weeklyReview({ data: week(), weekStart: '2026-12-07', sessions: [], weeklyActiveTarget: 5 });
    expect(r.tone).toBe('short');
    expect(r.improve[0]).toBe('Te faltaron 2 días para tu objetivo de 5.');
    expect(r.wins.length).toBeGreaterThan(0);
    const empty = weeklyReview({ data: week(), weekStart: '2026-11-23', sessions: [], weeklyActiveTarget: 3 });
    expect(empty).toMatchObject({ tone: 'empty', headline: 'Semana de descanso', wins: [], improve: [] });
  });
});

describe('objetivos y medallas en el resumen', () => {
  it('dice qué objetivos se cumplieron y cuáles no, y las medallas de la semana', () => {
    const d = week();
    const goals = [
      { id: 'g1', type: 'strength_sessions' as const, target: 3, active: true, createdAt: '' },
      { id: 'g2', type: 'cardio_sessions' as const, target: 2, active: true, createdAt: '' },
    ];
    const unlocked = [{ id: 'constancy:silver', unlockedAt: '2026-12-10T18:00:00.000Z', evidence: '4 semanas' }, { id: 'sessions:bronze', unlockedAt: '2026-11-01T00:00:00.000Z', evidence: '' }];
    const r = weeklyReview({ data: { ...d, goals, unlocked }, weekStart: '2026-12-07', sessions: [], weeklyActiveTarget: 3 });
    expect(r.wins.join(' ')).toMatch(/Nueva medalla: Constancia plata/);
    expect(r.improve.join(' ')).toMatch(/Objetivo sin cumplir: 2 sesiones de cardio \(0 de 2\)/);
    expect(r.wins.join(' ')).not.toMatch(/Cumpliste todos tus objetivos/);
    const easy = weeklyReview({ data: { ...d, goals: [goals[0]!] }, weekStart: '2026-12-07', sessions: [], weeklyActiveTarget: 3 });
    expect(easy.wins.join(' ')).toMatch(/Cumpliste todos tus objetivos: 3 sesiones de fuerza/);
  });
});

describe('cuándo se anuncia el resumen', () => {
  const sunday = '2026-12-13';
  it('domingo y lunes con entrenos; nunca entre semana ni sin entrenos', () => {
    expect(reviewEntryState({ today: sunday, workouts: 2, pendingToday: false, seen: null })).toBe('new');
    expect(reviewEntryState({ today: '2026-12-14', workouts: 2, pendingToday: false, seen: null })).toBe('new');
    expect(reviewEntryState({ today: '2026-12-10', workouts: 2, pendingToday: false, seen: null })).toBe('hidden');
    expect(reviewEntryState({ today: sunday, workouts: 0, pendingToday: false, seen: null })).toBe('hidden');
  });

  it('el domingo espera si queda una sesión planificada para hoy', () => {
    expect(reviewEntryState({ today: sunday, workouts: 3, pendingToday: true, seen: null })).toBe('hidden');
    expect(reviewEntryState({ today: '2026-12-14', workouts: 3, pendingToday: true, seen: null })).toBe('new');
  });

  it('visto, desaparece; con un entreno nuevo vuelve como actualizado', () => {
    const seen = { weekStart: '2026-12-07', workouts: 2 };
    expect(reviewEntryState({ today: sunday, workouts: 2, pendingToday: false, seen })).toBe('hidden');
    expect(reviewEntryState({ today: sunday, workouts: 3, pendingToday: false, seen })).toBe('updated');
    expect(reviewEntryState({ today: sunday, workouts: 2, pendingToday: false, seen: { weekStart: '2026-11-30', workouts: 5 } })).toBe('new');
  });
});
