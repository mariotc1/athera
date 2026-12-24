import { describe, expect, it } from 'vitest';
import { bodyAnalysis, type BodyFinding, type TrainingContext } from '../bodyAnalysis';
import type { BodyMeasurement, MeasurementKind } from '../types';

const m = (kind: MeasurementKind, date: string, value: number): BodyMeasurement => ({ id: `${kind}-${date}`, kind, date, value, createdAt: `${date}T08:00:00.000Z` });
const f = { weight: (kg: number) => `${String(Math.round(kg * 10) / 10).replace('.', ',')} kg`, date: (d: string) => d };
const today = '2026-12-10';
const series = (kind: MeasurementKind, ...v: [string, number][]) => v.map(([d, x]) => m(kind, d, x));
const gym = (sets: TrainingContext['setsByGroup'], strength: TrainingContext['strength'] = null): TrainingContext => ({ setsByGroup: sets, weeks: 6, strength });
const labels = (x: BodyFinding) => x.facts.map((fa) => `${fa.label}:${fa.tone}`);

describe('Atlas lee tu cuerpo entero', () => {
  it('el gymbro que se salta pierna: sube peso y brazo, baja el muslo y casi no entrena pierna → avisa con cifras y solución', () => {
    const data = [
      ...series('weight', ['2026-11-01', 75], ['2026-12-01', 76.2]),
      ...series('arm', ['2026-11-01', 36], ['2026-12-01', 37.5]),
      ...series('thigh', ['2026-11-01', 58], ['2026-12-01', 54.7]),
    ];
    const r = bodyAnalysis(data, ['hypertrophy'], today, gym({ chest: 40, back: 36, shoulders: 24, biceps: 20, triceps: 18, quads: 3, hamstrings: 0, glutes: 0 }), f)!;
    expect(r.tone).toBe('bad');
    expect(r.title).toBe('Vas bien, con un aviso');
    const [first, second] = r.findings;
    expect(first!.short).toBe('La pierna se queda atrás');
    expect(labels(first!)).toEqual(['Brazo +1,5 cm:good', 'Muslo −3,3 cm:bad', 'Pierna 1 series/sem:bad']);
    expect(first!.todo).toBe('2 días de pierna por semana, 10–15 series');
    expect(first!.text).toMatch(/frente a 23 de tren superior/);
    expect(second!.short).toBe('Ganas peso a buen ritmo');
  });

  it('con dos problemas, los dos aparecen y el desequilibrio va primero', () => {
    const data = [...series('weight', ['2026-11-01', 75], ['2026-12-01', 77]), ...series('arm', ['2026-11-01', 36], ['2026-12-01', 37.5]), ...series('thigh', ['2026-11-01', 58], ['2026-12-01', 54.7])];
    const r = bodyAnalysis(data, ['hypertrophy'], today, null, f)!;
    expect(r.title).toBe('Hay 2 cosas que corregir');
    expect(r.findings.map((x) => x.short)).toEqual(['La pierna se queda atrás', 'Subes demasiado rápido']);
  });

  it('sin objetivo elegido también detecta el desequilibrio', () => {
    const data = [...series('arm', ['2026-11-01', 36], ['2026-12-01', 37]), ...series('thigh', ['2026-11-01', 58], ['2026-12-01', 56])];
    const r = bodyAnalysis(data, [], today, null, f)!;
    expect(r.title).toBe('Hay algo que corregir');
    expect(r.findings[0]!.short).toBe('La pierna se queda atrás');
  });

  it('con % de grasa estima masa magra: en definición pierde músculo y lo avisa', () => {
    const data = [...series('weight', ['2026-11-01', 80], ['2026-12-01', 77]), ...series('body_fat', ['2026-11-01', 20], ['2026-12-01', 20])];
    const lean = bodyAnalysis(data, ['fat_loss'], today, null, f)!.findings.find((x) => x.id === 'lean-loss')!;
    expect(labels(lean)).toEqual(['Magra −2,4 kg:bad', 'Grasa −0,6 kg:good']);
    expect(lean.text).toMatch(/Estimado con tu % de grasa/);
    expect(lean.todo).toMatch(/proteína/i);
  });

  it('en volumen, si la grasa sube más que el músculo, propone recortar', () => {
    const data = [...series('weight', ['2026-11-01', 70], ['2026-12-01', 72]), ...series('body_fat', ['2026-11-01', 14], ['2026-12-01', 16])];
    expect(bodyAnalysis(data, ['hypertrophy'], today, null, f)!.findings.find((x) => x.id === 'fat-gain')!.todo).toMatch(/200 kcal/);
  });

  it('perdiendo grasa bien y con marcas al alza: vas muy bien', () => {
    const data = [...series('weight', ['2026-11-01', 80], ['2026-12-01', 78.4]), ...series('waist', ['2026-11-01', 86], ['2026-12-01', 84])];
    const r = bodyAnalysis(data, ['fat_loss'], today, gym({ chest: 20, quads: 20, hamstrings: 10 }, 'up'), f)!;
    expect(r.title).toBe('Vas muy bien');
    expect(labels(r.findings.find((x) => x.id === 'weight')!)).toContain('Marcas al alza:good');
  });

  it('en volumen, la cintura que sube a la vez que el peso se señala', () => {
    const data = [...series('weight', ['2026-11-01', 70], ['2026-12-01', 71]), ...series('waist', ['2026-11-01', 80], ['2026-12-01', 82])];
    const r = bodyAnalysis(data, ['hypertrophy'], today, null, f)!;
    expect(r.findings[0]!.short).toBe('La cintura sube');
    expect(labels(r.findings[0]!)).toEqual(['Cintura +2 cm:bad']);
  });

  it('sin tendencia aún dice cuándo volver a medirse; si hace mucho, lo pide', () => {
    expect(bodyAnalysis(series('weight', ['2026-12-05', 80]), [], today, null, f)!.findings[0]!.todo).toMatch(/2026-12-19/);
    expect(bodyAnalysis(series('weight', ['2026-09-01', 80], ['2026-10-01', 79]), [], today, null, f)!.title).toBe('Toca medirse');
  });
});
