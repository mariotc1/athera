import { describe, expect, it } from 'vitest';
import { summaryVerdict } from '@/domain/workoutSummary';

describe('veredicto del resumen', () => {
  it('los récords mandan sobre cualquier comparación', () => {
    expect(summaryVerdict({ records: 2, volumeKg: 100, previousVolumeKg: 500 })).toEqual({ kind: 'records', count: 2 });
  });
  it('compara el volumen con la sesión anterior equivalente', () => {
    expect(summaryVerdict({ records: 0, volumeKg: 1120, previousVolumeKg: 1000 })).toEqual({ kind: 'more', pct: 12 });
    expect(summaryVerdict({ records: 0, volumeKg: 850, previousVolumeKg: 1000 })).toEqual({ kind: 'less', pct: 15 });
    expect(summaryVerdict({ records: 0, volumeKg: 1020, previousVolumeKg: 1000 })).toEqual({ kind: 'same' });
  });
  it('sin sesión anterior es la primera referencia; sin volumen (cardio) solo se celebra', () => {
    expect(summaryVerdict({ records: 0, volumeKg: 800, previousVolumeKg: null })).toEqual({ kind: 'first' });
    expect(summaryVerdict({ records: 0, volumeKg: 0, previousVolumeKg: 900 })).toEqual({ kind: 'done' });
  });
});
