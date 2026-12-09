import { describe, expect, it } from 'vitest';
import { bodyStatus, formatAgo, readyWhen, recoveringMuscles, statusText } from '@/domain/bodyStatus';
import type { RecoveryEstimate } from '@/domain/coach/recoveryEstimates';

const now = new Date('2026-12-08T10:00:00');
const est = (muscle: RecoveryEstimate['muscle'], hoursSince: number, windowHours: number, state: RecoveryEstimate['state']): RecoveryEstimate => ({ muscle, hoursSince, windowHours, state, lastSessionSets: 6, primary: true });

describe('estado del cuerpo', () => {
  const status = bodyStatus([est('quads', 20, 60, 'recent'), est('chest', 30, 45, 'recovering'), est('biceps', 50, 36, 'likely_ready')], now);

  it('clasifica cada músculo y calcula lo que le falta', () => {
    expect(status.get('quads')).toMatchObject({ state: 'recent', hoursLeft: 40 });
    expect(status.get('chest')).toMatchObject({ state: 'recovering', hoursLeft: 15 });
    expect(status.get('biceps')).toMatchObject({ state: 'ready', hoursLeft: 0, readyAt: null });
    expect(status.get('calves')).toMatchObject({ state: 'rested', hoursSince: null });
    expect(status.size).toBe(19);
  });

  it('ordena los que se recuperan por lo que les falta', () => {
    expect(recoveringMuscles(status).map((s) => s.muscle)).toEqual(['quads', 'chest']);
  });

  it('dice cuándo estará listo en lenguaje natural', () => {
    expect(readyWhen(new Date('2026-12-08T13:00:00'), now)).toBe('en unas 3 h');
    expect(readyWhen(new Date('2026-12-08T17:00:00'), now)).toBe('hoy por la tarde');
    expect(readyWhen(new Date('2026-12-08T22:00:00'), now)).toBe('esta noche');
    expect(readyWhen(new Date('2026-12-09T09:00:00'), now)).toBe('mañana por la mañana');
    expect(readyWhen(new Date('2026-12-10T18:00:00'), now)).toBe('el jueves');
  });

  it('explica cada estado sin jerga', () => {
    expect(statusText(status.get('chest')!, now)).toEqual({
      title: 'Le quedan unas 15 h',
      body: 'Lo entrenaste hace 30 h y suele necesitar unas 45 h para recuperarse. Estará listo esta noche.',
    });
    expect(statusText(status.get('biceps')!, now).title).toBe('Listo para entrenar');
    expect(statusText(status.get('calves')!, now).title).toBe('Descansado');
  });

  it('cuenta en horas hasta dos días y después en días', () => {
    expect(formatAgo(30)).toBe('30 h');
    expect(formatAgo(72)).toBe('3 días');
  });
});
