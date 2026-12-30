import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deloadService } from '@/services/deloadService';
import { planService } from '@/services/planService';
import { scheduleService } from '@/services/scheduleService';
import { planRepository, scheduleRepository } from '@/db/repositories';
import { resetDb } from '@/test/db';

const sets = async (date: string) => (await scheduleRepository.listByDate(date))[0]?.exercises.map((e) => e.sets);

describe('semana de descarga y cambios puntuales en el plan', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-30T10:00:00'));
    await resetDb();
    // Lunes y miércoles, 4 y 3 series.
    await planService.createPlan({ name: 'P', splitType: 'custom' }, [
      { weekday: 0, name: 'Empuje', kind: 'strength', groups: ['chest'], estimatedMin: 60, exercises: [{ key: 'a', exerciseId: 'bench', sets: 4, repsMin: 6, repsMax: 10, restSec: 150 }, { key: 'b', exerciseId: 'fly', sets: 3, repsMin: 10, repsMax: 12, restSec: 60 }] },
      { weekday: 2, name: 'Tirón', kind: 'strength', groups: ['back'], estimatedMin: 50, exercises: [{ key: 'c', exerciseId: 'row', sets: 3, repsMin: 8, repsMax: 12, restSec: 90 }] },
    ]);
    for (const w of ['2027-01-04', '2027-01-11']) await scheduleService.ensureWeek(w, '2026-12-30');
  });
  afterEach(() => vi.useRealTimers());

  it('aligera solo las sesiones de su semana, sin tocar el plan, y la siguiente vuelve sola', async () => {
    await deloadService.accept({ from: '2027-01-04', to: '2027-01-10' });
    expect(await sets('2027-01-04')).toEqual([2, 2]);
    expect(await sets('2027-01-06')).toEqual([2]);
    expect((await scheduleRepository.listByDate('2027-01-04'))[0]!.estimatedMin).toBe(40);
    // La semana siguiente, como siempre.
    expect(await sets('2027-01-11')).toEqual([4, 3]);
    // El plan (semana tipo) no ha cambiado.
    const plan = await planRepository.getActive();
    const templates = await planRepository.listTemplates(plan!.id);
    expect(templates.find((t) => t.weekday === 0)!.exercises.map((e) => e.sets)).toEqual([4, 3]);
  });

  it('terminarla antes devuelve el plan normal', async () => {
    const d = await deloadService.accept({ from: '2027-01-04', to: '2027-01-10' });
    await deloadService.cancel(d.id, '2026-12-30');
    expect(await sets('2027-01-04')).toEqual([4, 3]);
    // Sin haber empezado, cuenta como un «ahora no».
    expect((await deloadService.history())[0]!.status).toBe('declined');
  });

  it('rechazarla no toca nada', async () => {
    await deloadService.decline({ from: '2027-01-04', to: '2027-01-10' });
    expect(await sets('2027-01-04')).toEqual([4, 3]);
  });

  it('un cambio puntual se puede deshacer y la sesión vuelve a seguir el plan', async () => {
    const [s] = await scheduleRepository.listByDate('2027-01-04');
    await scheduleService.updateSession(s!.id, { name: 'Empuje corto', kind: 'strength', groups: ['chest'], exercises: [{ key: 'a', exerciseId: 'bench', sets: 1, repsMin: 6, repsMax: 10, restSec: 150 }], estimatedMin: 15 });
    expect((await scheduleRepository.get(s!.id))!.customized).toBe(true);
    await scheduleService.revertToPlan(s!.id);
    const back = (await scheduleRepository.get(s!.id))!;
    expect(back).toMatchObject({ customized: false, name: 'Empuje', estimatedMin: 60 });
    expect(back.exercises.map((e) => e.sets)).toEqual([4, 3]);
  });
});
