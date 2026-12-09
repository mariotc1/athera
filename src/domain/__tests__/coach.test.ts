import { describe, expect, it } from 'vitest';
import { localRuleCoach, type CoachContext } from '@/domain/coach';
import { consecutiveLoadRule, fatigueRule, frequencyTrendRule, neglectedGroupsRule, progressionRule, recoveryRule, skippedRule } from '@/domain/coach/rules';
import { LIBRARY_EXERCISES } from '@/db/seed/exercises';
import type { Exercise, ExerciseSet, ScheduledSession, Workout, WorkoutExercise } from '@/domain/types';
import { set, snapshot, workout, workoutExercise } from '@/test/factories';

const exerciseMap = new Map<string, Exercise>(LIBRARY_EXERCISES.map((e) => [e.id, { ...e, source: 'library', archived: false, createdAt: '', updatedAt: '' }]));
const legs = snapshot({ nameEs: 'Sentadilla', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: [], category: 'legs' });

function ctx(partial: Partial<CoachContext>): CoachContext {
  return {
    today: '2026-11-25', now: new Date('2026-11-25T18:00:00'), workouts: [], exercises: [], sets: [], sessions: [], records: [], exerciseMap,
    effort: { rirThreshold: 3, countUnknown: true, secondaryWeight: 0.5 }, recoveryMultiplier: 1, weeklyTarget: 3, formatKg: (kg) => `${kg} kg`, ...partial,
  };
}

function session(w: Workout, exerciseId: string, snap = legs, sets: [number, number][] = [[100, 5], [100, 5], [100, 5], [100, 5], [100, 5], [100, 5]], rir: number | null = 1) {
  const we = workoutExercise(w.id, exerciseId, { snapshot: snap });
  return { we, sets: sets.map(([kg, r]) => set(we, kg, r, { rir })) };
}

function build(items: { w: Workout; we: WorkoutExercise; sets: ExerciseSet[] }[]) {
  return { workouts: items.map((i) => i.w), exercises: items.map((i) => i.we), sets: items.flatMap((i) => i.sets) };
}

describe('coach local', () => {
  it('avisa de recuperación cuando hoy está planificado el mismo grupo tras un estímulo reciente', () => {
    const w = workout({ id: 'y', date: '2026-11-24', startedAt: '2026-11-24T18:00:00Z', endedAt: '2026-11-24T19:00:00Z' });
    const s = session(w, 'back-squat');
    const planned: ScheduledSession = {
      id: 'p', date: '2026-11-25', weekStart: '2026-11-23', planId: null, templateId: null, name: 'Pierna', kind: 'strength', groups: ['quads'],
      exercises: [{ key: 'k', exerciseId: 'leg-press', sets: 4, repsMin: 8, repsMax: 12, restSec: 90 }], estimatedMin: 45, status: 'planned', customized: false, isDemo: false, createdAt: '', updatedAt: '',
    };
    const out = recoveryRule(ctx({ ...build([{ w, ...s }]), sessions: [planned] }));
    expect(out.length).toBeGreaterThan(0);
    expect(out).toHaveLength(1); // un solo aviso por sesión
    expect(out[0]!.title).toMatch(/^Pierna: .*aún se recupera/);
    expect(out[0]!.message).toMatch(/suele necesitar unas \d+ h\. Valora hacer menos series o moverla/);
    expect(out[0]!.evidence.join(' ')).toMatch(/Es una estimación/);
    // Sin nada planificado hoy no hay aviso.
    expect(recoveryRule(ctx(build([{ w, ...s }])))).toEqual([]);
  });

  it('detecta pierna intensa en días consecutivos', () => {
    const a = workout({ id: 'a', date: '2026-11-22' });
    const b = workout({ id: 'b', date: '2026-11-23' });
    const out = consecutiveLoadRule(ctx(build([{ w: a, ...session(a, 'back-squat') }, { w: b, ...session(b, 'back-squat') }])));
    expect(out.some((i) => /pierna/.test(i.title))).toBe(true);
  });

  it('reconoce más repeticiones con la misma carga y no compara ejercicios distintos', () => {
    const a = workout({ id: 'a', date: '2026-11-15' });
    const b = workout({ id: 'b', date: '2026-11-22' });
    const bench = snapshot();
    const out = progressionRule(ctx(build([
      { w: a, ...session(a, 'bench', bench, [[60, 8], [60, 7]]) },
      { w: b, ...session(b, 'bench', bench, [[60, 10], [60, 8]]) },
    ])));
    expect(out).toHaveLength(1);
    expect(out[0]!.message).toBe('Has aumentado las repeticiones manteniendo la carga. Es una señal positiva de progresión.');
    expect(out[0]!.evidence[0]).toBe('60 kg × 8 → 60 kg × 10.');
  });

  it('señala sesiones saltadas repetidamente con evidencia', () => {
    const mk = (date: string, status: ScheduledSession['status']): ScheduledSession => ({
      id: date, date, weekStart: date, planId: null, templateId: null, name: 'Pierna', kind: 'strength', groups: [], exercises: [], estimatedMin: 30, status, customized: false, isDemo: false, createdAt: '', updatedAt: '',
    });
    expect(skippedRule(ctx({ sessions: [mk('2026-11-10', 'skipped'), mk('2026-11-12', 'cancelled')] }))).toEqual([]);
    const out = skippedRule(ctx({ sessions: [mk('2026-11-10', 'skipped'), mk('2026-11-12', 'cancelled'), mk('2026-11-20', 'skipped')] }));
    expect(out[0]!.title).toMatch(/3 sesiones/);
  });

  it('detecta la caída de frecuencia de las últimas tres semanas', () => {
    const dates = ['2026-10-12', '2026-10-14', '2026-10-16', '2026-10-19', '2026-10-21', '2026-10-23', '2026-10-26', '2026-10-28', '2026-11-04'];
    const out = frequencyTrendRule(ctx({ workouts: dates.map((d) => workout({ date: d })) }));
    expect(out[0]?.id).toBe('freq-down');
  });

  it('detecta un grupo abandonado y la energía baja repetida', () => {
    const old = [workout({ id: 'o1', date: '2026-10-20' }), workout({ id: 'o2', date: '2026-10-27' })];
    const recent = workout({ id: 'r', date: '2026-11-24' });
    const bench = snapshot();
    const data = build([
      { w: old[0]!, ...session(old[0]!, 'squat') },
      { w: old[1]!, ...session(old[1]!, 'squat') },
      { w: recent, ...session(recent, 'bench', bench) },
    ]);
    const out = neglectedGroupsRule(ctx(data));
    expect(out.map((i) => i.id)).toContain('neglected-quads');
    expect(out.map((i) => i.id)).not.toContain('neglected-chest');

    const tired = ['2026-11-20', '2026-11-22', '2026-11-24'].map((d) => workout({ date: d, startedAt: `${d}T10:00:00Z`, feedback: { energy: 2 } }));
    expect(fatigueRule(ctx({ workouts: tired }))[0]?.severity).toBe('warning');
  });

  it('ordena por prioridad y todas las observaciones llevan evidencia', () => {
    const a = workout({ id: 'a', date: '2026-11-22' });
    const b = workout({ id: 'b', date: '2026-11-23' });
    const all = localRuleCoach.analyze(ctx(build([{ w: a, ...session(a, 'back-squat') }, { w: b, ...session(b, 'back-squat') }])));
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((i) => i.evidence.length > 0)).toBe(true);
    for (let i = 1; i < all.length; i++) expect(all[i - 1]!.priority).toBeGreaterThanOrEqual(all[i]!.priority);
    expect(localRuleCoach.analyze(ctx({}))).toEqual([]);
  });
});
