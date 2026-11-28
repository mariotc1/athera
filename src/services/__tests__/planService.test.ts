import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { planService } from '@/services/planService';
import { scheduleService } from '@/services/scheduleService';
import { scheduleRepository } from '@/db/repositories';
import { seedLibrary } from '@/db/seed/seedLibrary';
import { demoPlanTemplates } from '@/db/seed/demoPlan';
import { resetDb } from '@/test/db';
import { todayKey, weekStartOf, addDaysKey, weekdayOf } from '@/domain/dates';
import type { SessionDraft } from '@/services/scheduleService';
import type { Weekday } from '@/domain/types';

const draft = (name: string): SessionDraft => ({ name, kind: 'strength', groups: ['chest'], exercises: [], estimatedMin: 45 });

// Fijamos "hoy" como lunes para que toda la semana sea futura.
const MONDAY = '2026-11-23';
const week = weekStartOf(MONDAY);

describe('planes y semana materializada', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-23T10:00:00'));
    await resetDb();
    await seedLibrary(true);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('materializa la semana desde las plantillas sin duplicar', async () => {
    await planService.createPlan({ name: 'Test', splitType: 'custom' }, [
      { ...draft('Lunes'), weekday: 0 },
      { ...draft('Jueves'), weekday: 3 },
    ]);
    await scheduleService.ensureWeek(week, MONDAY);
    await scheduleService.ensureWeek(week, MONDAY);
    const sessions = await scheduleRepository.listByWeek(week);
    expect(sessions.map((s) => [s.date, s.name])).toEqual([
      ['2026-11-23', 'Lunes'],
      ['2026-11-26', 'Jueves'],
    ]);
  });

  it('no genera sesiones en días pasados de la semana', async () => {
    vi.setSystemTime(new Date('2026-11-25T10:00:00'));
    await planService.createPlan({ name: 'Test', splitType: 'custom' }, [
      { ...draft('Lunes'), weekday: 0 },
      { ...draft('Viernes'), weekday: 4 },
    ]);
    await scheduleService.ensureWeek(week, '2026-11-25');
    const sessions = await scheduleRepository.listByWeek(week);
    expect(sessions.map((s) => s.name)).toEqual(['Viernes']);
  });

  it('propaga cambios del plan conservando ids y respetando sesiones personalizadas', async () => {
    const plan = await planService.createPlan({ name: 'Test', splitType: 'custom' }, [
      { ...draft('A'), weekday: 0 },
      { ...draft('B'), weekday: 2 },
    ]);
    await scheduleService.ensureWeek(week, MONDAY);
    const [a, b] = await scheduleRepository.listByWeek(week);
    await scheduleService.updateSession(b!.id, { ...draft('B editada'), estimatedMin: 30 });

    const { planRepository } = await import('@/db/repositories');
    const templates = await planRepository.listTemplates(plan.id);
    for (const t of templates) await planRepository.putTemplate({ ...t, name: `${t.name}2` });
    await scheduleService.resyncFromToday(MONDAY);

    const after = await scheduleRepository.listByWeek(week);
    expect(after.find((s) => s.id === a!.id)?.name).toBe('A2');
    expect(after.find((s) => s.id === b!.id)?.name).toBe('B editada');
    expect(after).toHaveLength(2);
  });

  it('mueve una sesión dejando trazabilidad y sin recrearla en la fecha original', async () => {
    await planService.createPlan({ name: 'Test', splitType: 'custom' }, [{ ...draft('A'), weekday: 0 }]);
    await scheduleService.ensureWeek(week, MONDAY);
    const [a] = await scheduleRepository.listByWeek(week);
    const moved = await scheduleService.moveSession(a!.id, '2026-11-25');
    await scheduleService.resyncFromToday(MONDAY);
    const after = await scheduleRepository.listByWeek(week);
    expect(after.find((s) => s.id === a!.id)).toMatchObject({ status: 'moved', movedTo: '2026-11-25' });
    expect(after.find((s) => s.id === moved.id)).toMatchObject({ status: 'planned', movedFrom: '2026-11-23', date: '2026-11-25' });
    expect(after.filter((s) => s.status === 'planned')).toHaveLength(1);
  });

  it('cancelar, saltar, restaurar y eliminar', async () => {
    await planService.createPlan({ name: 'Test', splitType: 'custom' }, [{ ...draft('A'), weekday: 0 }]);
    await scheduleService.ensureWeek(week, MONDAY);
    const [a] = await scheduleRepository.listByWeek(week);
    await scheduleService.setStatus(a!.id, 'skipped');
    expect((await scheduleRepository.get(a!.id))?.status).toBe('skipped');
    await scheduleService.restore(a!.id);
    expect((await scheduleRepository.get(a!.id))?.status).toBe('planned');
    await scheduleService.deleteSession(a!.id);
    await scheduleService.resyncFromToday(MONDAY);
    // Se conserva como cancelada para que la sincronización no la recree.
    const after = await scheduleRepository.listByWeek(week);
    expect(after).toHaveLength(1);
    expect(after[0]!.status).toBe('cancelled');

    const oneOff = await scheduleService.createOneOff('2026-11-27', draft('Puntual'));
    await scheduleService.deleteSession(oneOff.id);
    expect(await scheduleRepository.get(oneOff.id)).toBeUndefined();
  });

  it('cambiar de plan activo sustituye las sesiones futuras no personalizadas', async () => {
    await planService.createPlan({ name: 'Uno', splitType: 'custom' }, [{ ...draft('Uno-L'), weekday: 0 }]);
    await scheduleService.ensureWeek(week, MONDAY);
    await planService.createPlan({ name: 'Dos', splitType: 'custom' }, [{ ...draft('Dos-M'), weekday: 1 }]);
    await scheduleService.resyncFromToday(MONDAY);
    const names = (await scheduleRepository.listByWeek(week)).map((s) => s.name);
    // resyncFromToday usa la fecha real si no se indica: aquí se pasa explícitamente.
    expect(names).toContain('Dos-M');
    expect(names).not.toContain('Uno-L');
  });

  it('el plan de ejemplo es válido y se marca como demo', async () => {
    const plan = await planService.createPlan({ name: 'Plan de ejemplo', splitType: 'push_pull_legs', origin: 'demo', isDemo: true }, demoPlanTemplates());
    const today = todayKey();
    const ws = weekStartOf(today);
    await scheduleService.ensureWeek(ws, today);
    const sessions = await scheduleRepository.listByWeek(ws);
    expect(sessions.every((s) => s.isDemo)).toBe(true);
    expect(sessions.every((s) => s.date >= today)).toBe(true);
    await planService.adoptDemoPlan(plan.id);
    expect((await scheduleRepository.listByWeek(ws)).every((s) => !s.isDemo)).toBe(true);
    expect(demoPlanTemplates().every((t) => t.exercises.length > 0 && t.estimatedMin > 0)).toBe(true);
  });

  it('duplica y mueve plantillas', async () => {
    const plan = await planService.createPlan({ name: 'Test', splitType: 'custom' }, [{ ...draft('A'), weekday: 0 }]);
    const { planRepository } = await import('@/db/repositories');
    const [tpl] = await planRepository.listTemplates(plan.id);
    await planService.duplicateTemplate(tpl!.id, 3 as Weekday);
    await planService.moveTemplate(tpl!.id, 1 as Weekday);
    const days = (await planRepository.listTemplates(plan.id)).map((t) => t.weekday);
    expect(days).toEqual([1, 3]);
    expect(weekdayOf(addDaysKey(MONDAY, 1))).toBe(1);
  });
});
