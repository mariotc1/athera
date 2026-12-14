import { describe, expect, it } from 'vitest';
import { bodyInsight, desiredDirection, summarize, toneOf } from '../bodyTrend';
import type { BodyMeasurement, MeasurementKind } from '../types';

const m = (kind: MeasurementKind, date: string, value: number): BodyMeasurement => ({ id: `${kind}-${date}`, kind, date, value, createdAt: `${date}T08:00:00.000Z` });
const fmt = (v: number) => `${v.toFixed(1)} kg`;

describe('bodyTrend', () => {
  it('lee la dirección deseada según el objetivo', () => {
    expect(desiredDirection('weight', ['fat_loss'])).toBe(-1);
    expect(desiredDirection('weight', ['hypertrophy'])).toBe(1);
    expect(desiredDirection('weight', ['fat_loss', 'hypertrophy'])).toBe(0);
    expect(desiredDirection('waist', ['hypertrophy'])).toBe(-1);
    expect(desiredDirection('arm', ['health'])).toBe(0);
  });

  it('ignora cambios dentro del ruido de medida', () => {
    expect(toneOf('weight', 0.1, ['hypertrophy'])).toBe('neutral');
    expect(toneOf('weight', 0.6, ['hypertrophy'])).toBe('good');
    expect(toneOf('weight', 0.6, ['fat_loss'])).toBe('bad');
    expect(toneOf('arm', 1, ['hypertrophy'])).toBe('good');
  });

  it('resume la serie con cambios y días desde la última', () => {
    const s = summarize([m('waist', '2026-11-01', 84), m('waist', '2026-11-15', 83), m('waist', '2026-12-01', 82)], ['fat_loss'], '2026-12-05')!;
    expect(s.sincePrevious).toBe(-1);
    expect(s.sinceFirst).toBe(-2);
    expect(s.tone).toBe('good');
    expect(s.daysSinceLast).toBe(4);
  });

  it('pide otra medida si solo hay una, y avisa si hace mucho', () => {
    expect(bodyInsight([m('weight', '2026-12-01', 80)], [], '2026-12-02', 'Peso corporal', fmt)!.text).toMatch(/Primera medida/);
    expect(bodyInsight([m('weight', '2026-09-01', 80)], [], '2026-12-02', 'Peso corporal', fmt)!.text).toMatch(/Toca medirse/);
  });

  it('valora el ritmo de peso según el objetivo', () => {
    const cutGood = bodyInsight([m('weight', '2026-11-01', 80), m('weight', '2026-11-29', 78.4)], ['fat_loss'], '2026-11-30', 'Peso corporal', fmt)!;
    expect(cutGood.tone).toBe('good');
    const cutFast = bodyInsight([m('weight', '2026-11-01', 80), m('weight', '2026-11-15', 77)], ['fat_loss'], '2026-11-16', 'Peso corporal', fmt)!;
    expect(cutFast.tone).toBe('bad');
    const bulkFast = bodyInsight([m('weight', '2026-11-01', 70), m('weight', '2026-11-15', 72)], ['hypertrophy'], '2026-11-16', 'Peso corporal', fmt)!;
    expect(bulkFast.tone).toBe('bad');
    const bulkGood = bodyInsight([m('weight', '2026-11-01', 70), m('weight', '2026-11-29', 70.8)], ['hypertrophy'], '2026-11-30', 'Peso corporal', fmt)!;
    expect(bulkGood.tone).toBe('good');
  });

  it('no habla de tendencia con menos de dos semanas entre medidas', () => {
    expect(bodyInsight([m('arm', '2026-11-25', 35), m('arm', '2026-12-01', 36)], ['hypertrophy'], '2026-12-02', 'Brazo', fmt)!.text).toMatch(/pronto/);
  });
});
