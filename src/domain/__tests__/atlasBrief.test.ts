import { describe, expect, it } from 'vitest';
import { atlasBrief, atlasBriefs, MAX_BRIEFS, improveAnswer, lastBestSet, progressAnswer, topicOf, type AtlasBriefInput } from '../atlasBrief';
import { bodyStatus } from '../bodyStatus';
import type { Insight } from '../coach/types';
import type { ScheduledSession } from '../types';
import { set, workout, workoutExercise } from '@/test/factories';

const TODAY = '2026-11-25';
const names: Record<string, string> = { bench: 'Press de banca', squat: 'Sentadilla' };

function session(partial: Partial<ScheduledSession> = {}): ScheduledSession {
  return {
    id: 'ses', date: TODAY, weekStart: '2026-11-23', planId: null, templateId: null, name: 'Empuje', kind: 'strength', groups: [],
    exercises: [{ key: 'k', exerciseId: 'bench', sets: 3, repsMin: 6, repsMax: 10, restSec: 90 }], estimatedMin: 50,
    status: 'planned', customized: false, isDemo: false, createdAt: '', updatedAt: '', ...partial,
  };
}

const insight = (severity: Insight['severity'], title: string): Insight => ({ id: title, category: 'balance', severity, title, message: 'm', evidence: ['e'], priority: 1 });

function history() {
  const w = workout({ date: '2026-11-20', startedAt: '2026-11-20T10:00:00.000Z' });
  const we = workoutExercise(w.id, 'bench');
  return { workouts: [w], exercises: [we], sets: [set(we, 60, 8), set(we, 65, 6), set(we, 65, 5), set(we, 80, 3, { type: 'warmup' })] };
}

function input(partial: Partial<AtlasBriefInput>): AtlasBriefInput {
  return {
    today: TODAY,
    data: { workouts: [], exercises: [], sets: [] },
    todaySessions: [],
    insights: [],
    exerciseName: (id) => names[id],
    formatKg: (kg) => `${kg} kg`,
    ...partial,
  };
}

describe('lastBestSet', () => {
  it('devuelve la mejor serie de trabajo, ignorando calentamientos', () => {
    expect(lastBestSet('bench', history(), TODAY)).toEqual({ date: '2026-11-20', weightKg: 65, reps: 6 });
  });
  it('no mira entrenos del mismo día o posteriores', () => {
    expect(lastBestSet('bench', history(), '2026-11-20')).toBeNull();
  });
});

describe('atlasBrief', () => {
  it('con sesión hoy da la referencia a superar', () => {
    const b = atlasBrief(input({ data: history(), todaySessions: [session()], insights: [insight('warning', 'Aviso')] }));
    expect(b.text).toContain('Press de banca: 65 kg × 6');
    expect(b.to).toBe('/plan/sesion/ses');
  });

  it('avisa antes de nada si hoy toca un músculo que aún no ha descansado', () => {
    const now = new Date('2026-11-25T10:00:00');
    const body = bodyStatus([{ muscle: 'chest', hoursSince: 18, windowHours: 60, hoursLeft: 42, state: 'recent', level: 'high', fatigue: 7, lastSessionSets: 8, primary: true, lastSession: { workoutId: 'w', date: '2026-11-24', exercises: [] } }], now);
    const base = { data: history(), body, now, muscleName: (m: string) => (m === 'chest' ? 'Pectoral' : m) };
    const b = atlasBrief(input({ ...base, todaySessions: [session()], plannedLoad: () => new Map([['chest', 3]]) }));
    expect(b.text).toBe('Pectoral aún se recupera (listo el viernes). Hoy, menos series o mueve Empuje.');
    expect(b.to).toBe('/progreso');
    // Una carga ligera (menos de 3 series ponderadas) no es conflicto: vuelve la referencia a superar.
    expect(atlasBrief(input({ ...base, todaySessions: [session()], plannedLoad: () => new Map([['chest', 1.5]]) })).text).toMatch(/^Tu referencia/);
  });

  it('en un día sin sesión tras entrenar pierna sugiere tren superior', () => {
    const now = new Date('2026-11-25T10:00:00');
    const body = bodyStatus([{ muscle: 'quads', hoursSince: 16, windowHours: 60, hoursLeft: 44, state: 'recent', level: 'high', fatigue: 7, lastSessionSets: 8, primary: true, lastSession: { workoutId: 'w', date: '2026-11-24', exercises: [] } }], now);
    const b = atlasBrief(input({ body, now, muscleName: (m) => (m === 'quads' ? 'Cuádriceps' : m) }));
    expect(b.text).toBe('Cuádriceps aún se recupera (listo el viernes). Si entrenas hoy, mejor tren superior.');
  });

  it('sin referencia prioriza los avisos del coach', () => {
    const b = atlasBrief(input({ todaySessions: [session()], insights: [insight('positive', 'Bien'), insight('warning', 'Cuidado con la pierna')] }));
    expect(b).toMatchObject({ text: 'Cuidado con la pierna', mood: 'thinking', to: '/coach' });
  });

  it('reconoce el entreno completado hoy con datos reales', () => {
    const w = workout({ date: TODAY });
    const we = workoutExercise(w.id, 'squat');
    const b = atlasBrief(input({ data: { workouts: [w], exercises: [we], sets: [set(we, 80, 5), set(we, 80, 5)] } }));
    expect(b.text).toContain('2 series');
    expect(b.mood).toBe('cheer');
  });

  it('en descanso anuncia la próxima sesión y sin datos invita a empezar', () => {
    expect(atlasBrief(input({ nextSession: session({ id: 'n', name: 'Pierna', date: '2026-11-26' }) })).text).toContain('Pierna');
    expect(atlasBrief(input({})).text).toContain('primer entreno');
  });
});

describe('preguntas de Atlas', () => {
  const of = (severity: Insight['severity'], category: Insight['category'], id: string = category): Insight => ({ ...insight(severity, id), id, category });

  it('reparte cada observación en su pregunta', () => {
    expect(topicOf(of('warning', 'recovery', 'recovery-ses'))).toBe('today');
    expect(topicOf(of('warning', 'recovery', 'fatigue'))).toBe('improve');
    expect(topicOf(of('positive', 'consistency'))).toBe('progress');
    expect(topicOf(of('info', 'progression', 'stall-x'))).toBe('progress');
    expect(topicOf(of('info', 'balance'))).toBe('improve');
  });

  it('«¿Cómo voy?» cuenta lo que sube y da contexto de la semana', () => {
    const week = { days: 2, target: 3 };
    expect(progressAnswer([of('positive', 'progression'), of('positive', 'consistency')], week)).toMatchObject({ mood: 'cheer', title: '2 cosas van a más', body: 'Esta semana llevas 2 de 3 días.' });
    expect(progressAnswer([of('info', 'progression', 'stall-x')], week).title).toBe('Estás estable: toca un empujón');
    expect(progressAnswer([of('info', 'balance')], week).title).toBe('Aún no puedo compararte');
  });

  it('«¿Qué mejoro?» cuenta solo lo que ajustar', () => {
    expect(improveAnswer([of('info', 'balance'), of('positive', 'progression')], 1).title).toBe('Una cosa que ajustar');
    expect(improveAnswer([of('positive', 'progression')], 6)).toMatchObject({ mood: 'cheer', title: 'Nada que corregir' });
  });

  it('con pocos entrenos no dice que todo está en orden', () => {
    expect(improveAnswer([], 2).title).toBe('Aún es pronto');
  });
});

describe('atlasBriefs', () => {
  it('reúne varios mensajes por orden de importancia, sin repetir y con un máximo', () => {
    const insights = [insight('warning', 'Aviso uno'), insight('warning', 'Aviso dos'), insight('warning', 'Aviso tres'), insight('positive', 'Buena noticia'), insight('positive', 'Buena noticia')];
    const list = atlasBriefs(input({ data: history(), todaySessions: [session()], insights }));
    expect(list[0]!.text).toMatch(/Tu referencia en Press de banca/);
    expect(list.map((b) => b.text)).toEqual(['Tu referencia en Press de banca: 65 kg × 6. Hoy, una repetición más.', 'Aviso uno', 'Aviso dos', 'Buena noticia']);
    expect(list.length).toBeLessThanOrEqual(MAX_BRIEFS);
    expect(atlasBrief(input({ data: history(), todaySessions: [session()], insights }))).toEqual(list[0]);
  });

  it('sin nada que decir, un solo mensaje honesto', () => {
    expect(atlasBriefs(input({}))).toHaveLength(1);
  });
});
