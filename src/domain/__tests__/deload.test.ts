import { describe, expect, it } from 'vitest';
import { addDaysKey } from '@/domain/dates';
import { activeDeload, consistentWeeks, deloadExercises, deloadProposal, deloadWindow, type DeloadRecord } from '@/domain/deload';
import type { Workout } from '@/domain/types';
import { workout } from '@/test/factories';

// Miércoles 30 de diciembre de 2026: la semana pasada empezó el lunes 21.
const today = '2026-12-30';

/** `weeks` semanas completas hacia atrás con 3 entrenos (lunes, miércoles y viernes). */
function block(weeks: number, energy?: (i: number) => 1 | 2 | 3 | 4 | 5): Workout[] {
  const out: Workout[] = [];
  let i = 0;
  for (let w = 1; w <= weeks; w++) {
    const monday = addDaysKey('2026-12-28', -7 * w);
    for (const d of [0, 2, 4]) out.push(workout({ date: addDaysKey(monday, d), feedback: energy ? { energy: energy(i++) } : undefined }));
  }
  return out;
}
const input = (workouts: Workout[], extra: Partial<Parameters<typeof deloadProposal>[0]> = {}) => ({ today, data: { workouts, exercises: [], sets: [] }, weeklyTarget: 3, history: [], stalledExercises: 0, ...extra });

describe('semana de descarga', () => {
  it('cuenta las semanas seguidas en las que entrenaste lo previsto', () => {
    expect(consistentWeeks({ workouts: block(5), exercises: [], sets: [] }, today, 3)).toBe(5);
    // Una semana floja corta el bloque.
    const gap = block(5).filter((w) => !(w.date >= '2026-12-07' && w.date <= '2026-12-13'));
    expect(consistentWeeks({ workouts: gap, exercises: [], sets: [] }, today, 3)).toBe(2);
  });

  it('no la propone sin un bloque constante, aunque haya cansancio', () => {
    expect(deloadProposal(input(block(3, () => 1), { stalledExercises: 4 }))).toBeNull();
  });

  it('con 4 semanas necesita dos señales de fatiga reales', () => {
    expect(deloadProposal(input(block(4, (i) => (i < 2 ? 2 : 4))))).toBeNull(); // solo energía
    const p = deloadProposal(input(block(4, (i) => (i % 3 === 0 ? 4 : 2)), { stalledExercises: 2 }))!;
    expect(p.reasons.map((r) => r.key)).toEqual(['energy', 'stall']);
    expect(p.preventive).toBe(false);
  });

  it('un bloque de 6 semanas cuenta como señal y basta con otra más', () => {
    const p = deloadProposal(input(block(6), { stalledExercises: 3 }))!;
    expect(p.reasons.map((r) => r.label)).toEqual(['6 semanas seguidas', '3 ejercicios estancados']);
  });

  it('con 8 semanas seguidas la propone por prevención', () => {
    const p = deloadProposal(input(block(8)))!;
    expect(p.preventive).toBe(true);
    expect(p.reasons[0]!.label).toBe('8 semanas seguidas');
  });

  it('no insiste tras un «ahora no» ni repite poco después de una descarga', () => {
    const declined: DeloadRecord = { id: 'a', from: '2027-01-04', to: '2027-01-10', status: 'declined', decidedAt: '2026-12-20T10:00:00.000Z' };
    expect(deloadProposal(input(block(8), { history: [declined] }))).toBeNull();
    const done: DeloadRecord = { id: 'b', from: '2026-12-07', to: '2026-12-13', status: 'active', decidedAt: '2026-12-05T10:00:00.000Z' };
    expect(deloadProposal(input(block(8), { history: [done] }))).toBeNull();
  });

  it('la semana es esta si es lunes o martes, si no la siguiente entera', () => {
    expect(deloadWindow('2026-12-28')).toEqual({ from: '2026-12-28', to: '2027-01-03' });
    expect(deloadWindow('2026-12-29')).toEqual({ from: '2026-12-29', to: '2027-01-03' });
    expect(deloadWindow(today)).toEqual({ from: '2027-01-04', to: '2027-01-10' });
  });

  it('baja series y algo de cardio, sin tocar ejercicios ni repeticiones', () => {
    const out = deloadExercises([
      { key: 'a', exerciseId: 'bench', sets: 4, repsMin: 6, repsMax: 10, restSec: 120 },
      { key: 'b', exerciseId: 'curl', sets: 3, repsMin: 10, repsMax: 12, restSec: 60 },
      { key: 'c', exerciseId: 'run', sets: 1, repsMin: 0, repsMax: 0, restSec: 0, durationMin: 30 },
    ]);
    expect(out.map((e) => e.sets)).toEqual([2, 2, 1]);
    expect(out[0]).toMatchObject({ repsMin: 6, repsMax: 10 });
    expect(out[2]!.durationMin).toBe(21);
  });

  it('la descarga activa es la del día, o la próxima ya aceptada', () => {
    const d: DeloadRecord = { id: 'x', from: '2027-01-04', to: '2027-01-10', status: 'active', decidedAt: '' };
    expect(activeDeload([d], today)).toBe(d);
    expect(activeDeload([d], '2027-01-11')).toBeNull();
  });
});
