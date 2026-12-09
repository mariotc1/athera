import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { workoutService, WorkoutInProgressError } from '@/services/workoutService';
import { restTimerService, remainingMs, isRunning } from '@/services/restTimerService';
import { planService } from '@/services/planService';
import { scheduleService } from '@/services/scheduleService';
import { exerciseRepository, recordRepository, scheduleRepository, workoutRepository } from '@/db/repositories';
import { seedLibrary } from '@/db/seed/seedLibrary';
import { db } from '@/db/database';
import { resetDb } from '@/test/db';

async function lib(...ids: string[]) {
  const map = await exerciseRepository.getMany(ids);
  return ids.map((id) => map.get(id)!);
}

async function completeAll(workoutId: string, weightKg: number, reps: number) {
  for (const s of await workoutRepository.listSets(workoutId)) {
    await workoutService.updateSet(s.id, { weightKg, reps });
    await workoutService.setCompleted(s.id, true);
  }
}

describe('entrenamiento activo', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-23T10:00:00'));
    await resetDb();
    await seedLibrary(true);
  });
  afterEach(() => vi.useRealTimers());

  it('inicia un entreno planificado con snapshot y marca la sesión en curso', async () => {
    await planService.createPlan({ name: 'P', splitType: 'custom' }, [
      { weekday: 0, name: 'Empuje', kind: 'strength', groups: ['chest'], estimatedMin: 40, exercises: [{ key: 'a', exerciseId: 'bench-press-barbell', sets: 3, repsMin: 6, repsMax: 10, restSec: 150 }] },
    ]);
    await scheduleService.ensureWeek('2026-11-23', '2026-11-23');
    const [session] = await scheduleRepository.listByDate('2026-11-23');
    const w = await workoutService.startFromSession(session!.id);
    expect((await scheduleRepository.get(session!.id))?.status).toBe('in_progress');
    const exercises = await workoutRepository.listExercises(w.id);
    expect(exercises[0]!.snapshot.nameEs).toBe('Press de banca con barra');
    expect(exercises[0]!.restSec).toBe(150);
    expect(await workoutRepository.listSets(w.id)).toHaveLength(3);
    await expect(workoutService.startFree()).rejects.toBeInstanceOf(WorkoutInProgressError);
  });

  it('persiste cada serie y permite reanudar tras "recargar"', async () => {
    const w = await workoutService.startFree('Libre', await lib('back-squat'));
    const [first] = await workoutRepository.listSets(w.id);
    await workoutService.updateSet(first!.id, { weightKg: 100, reps: 5, rir: 2 });
    await workoutService.setCompleted(first!.id, true);

    // Simula un cierre de la app: se cierra la conexión y se reabre.
    db.close();
    await db.open();
    const resumed = await workoutService.getInProgress();
    expect(resumed?.id).toBe(w.id);
    const sets = await workoutRepository.listSets(w.id);
    expect(sets[0]).toMatchObject({ weightKg: 100, reps: 5, rir: 2, completed: true });
  });

  it('al completar una serie vacía aplica la sugerencia sin pisar lo escrito', async () => {
    const w = await workoutService.startFree('Libre', await lib('back-squat'));
    const [a, b, c] = await workoutRepository.listSets(w.id);
    await workoutService.updateSet(a!.id, { weightKg: 100, reps: 5 });
    await workoutService.setCompleted(a!.id, true);
    await workoutService.updateSet(c!.id, { reps: 3 });
    await workoutService.setCompleted(b!.id, true);
    await workoutService.setCompleted(c!.id, true);
    const after = await workoutRepository.listSets(w.id);
    expect(after.find((s) => s.id === b!.id)).toMatchObject({ weightKg: 100, reps: 5, completed: true });
    expect(after.find((s) => s.id === c!.id)).toMatchObject({ weightKg: 100, reps: 3 });
  });

  it('añade, copia, borra series y reordena ejercicios', async () => {
    const w = await workoutService.startFree('Libre', await lib('bench-press-barbell', 'cable-fly'));
    const [we1, we2] = await workoutRepository.listExercises(w.id);
    const s = await workoutService.addSet(we1!.id);
    expect((await workoutRepository.listSetsOfWorkoutExercise(we1!.id)).length).toBe(4);
    await workoutService.deleteSet(s.id);
    expect((await workoutRepository.listSetsOfWorkoutExercise(we1!.id)).length).toBe(3);
    await workoutService.moveExercise(w.id, we2!.id, -1);
    expect((await workoutRepository.listExercises(w.id)).map((e) => e.id)).toEqual([we2!.id, we1!.id]);
    await workoutService.removeExercise(we2!.id);
    expect(await workoutRepository.listExercises(w.id)).toHaveLength(1);
    expect(await workoutRepository.listSetsOfWorkoutExercise(we2!.id)).toHaveLength(0);
  });

  it('finaliza: descarta lo no realizado, completa la sesión y detecta récords frente a la última vez', async () => {
    const first = await workoutService.startFree('Día 1', await lib('bench-press-barbell'));
    await completeAll(first.id, 60, 8);
    const r1 = await workoutService.finish(first.id, { energy: 4 });
    expect(r1.records).toEqual([]); // primera vez: sin récords

    vi.setSystemTime(new Date('2026-11-25T10:00:00'));
    const second = await workoutService.startFree('Día 2', await lib('bench-press-barbell', 'cable-fly'));
    const sets = await workoutRepository.listSets(second.id);
    const [we] = await workoutRepository.listExercises(second.id);
    // Las series empiezan vacías: lo de la última vez es solo una sugerencia.
    expect(sets.filter((s) => s.workoutExerciseId === we!.id).every((s) => s.weightKg === null && s.reps === null && !s.completed)).toBe(true);
    const benchSets = sets.filter((s) => s.workoutExerciseId === we!.id);
    await workoutService.updateSet(benchSets[0]!.id, { weightKg: 65, reps: 6 });
    await workoutService.setCompleted(benchSets[0]!.id, true);
    await workoutService.setCompleted(benchSets[1]!.id, true);
    // Completar sin escribir toma la serie anterior de hoy (65 × 6), no la de la última vez.
    expect(await workoutRepository.getSet(benchSets[1]!.id)).toMatchObject({ weightKg: 65, reps: 6 });

    const { records } = await workoutService.finish(second.id);
    expect(records.map((r) => r.type)).toContain('max_weight');
    const done = await workoutRepository.get(second.id);
    expect(done?.status).toBe('completed');
    expect(done?.durationSec).toBeGreaterThanOrEqual(60);
    const remaining = await workoutRepository.listExercises(second.id);
    expect(remaining.map((e) => e.exerciseId)).toEqual(['bench-press-barbell']); // las aperturas sin series se descartan
    expect(await workoutRepository.listSets(second.id)).toHaveLength(2);
    expect((await recordRepository.listAll()).length).toBe(records.length);
  });

  it('registra a posteriori un entreno libre en su fecha y con la duración indicada', async () => {
    const [bench] = await lib('bench-press-barbell');
    const w = await workoutService.startFree('Ayer', [bench!], { date: '2026-11-21', durationMin: 50 });
    expect(w).toMatchObject({ date: '2026-11-21', loggedAfter: true, durationSec: 3000 });
    await completeAll(w.id, 60, 8);
    // Pasa un rato registrando: no debe afectar a la duración ni a la fecha.
    vi.setSystemTime(new Date('2026-11-23T12:00:00'));
    await workoutService.finish(w.id, undefined, undefined, 55 * 60);
    const saved = await workoutRepository.get(w.id);
    expect(saved).toMatchObject({ status: 'completed', date: '2026-11-21', durationSec: 3300 });
    expect(saved!.endedAt! < '2026-11-22').toBe(true);
    const sets = await workoutRepository.listSets(w.id);
    expect(sets.every((x) => x.completedAt === saved!.endedAt)).toBe(true);
  });

  it('registra una sesión pasada saltada y la marca como completada', async () => {
    await planService.createPlan({ name: 'P', splitType: 'custom' }, [
      { weekday: 6, name: 'Pierna', kind: 'strength', groups: ['quads'], estimatedMin: 40, exercises: [{ key: 'a', exerciseId: 'bench-press-barbell', sets: 2, repsMin: 6, repsMax: 10, restSec: 120 }] },
    ]);
    await scheduleService.ensureWeek('2026-11-16', '2026-11-16');
    const [session] = await scheduleRepository.listByDate('2026-11-22');
    await scheduleRepository.update(session!.id, { status: 'skipped' });
    const w = await workoutService.startFromSession(session!.id, { date: '2026-11-22', durationMin: 40 });
    expect(w.date).toBe('2026-11-22');
    await completeAll(w.id, 50, 10);
    await workoutService.finish(w.id);
    expect((await scheduleRepository.get(session!.id))?.status).toBe('completed');
    expect((await workoutRepository.get(w.id))?.durationSec).toBe(2400);
  });

  it('no permite registrar a posteriori días futuros', async () => {
    await expect(workoutService.startFree('X', [], { date: '2026-11-24', durationMin: 30 })).rejects.toThrow(/días futuros/);
  });

  it('registra un entreno de hoy que acaba de terminar, sin fechas futuras', async () => {
    const [bench] = await lib('bench-press-barbell');
    // Son las 10:00: un entreno de 2 h de hoy empezó a las 8:00.
    const w = await workoutService.startFree('Hoy', [bench!], { date: '2026-11-23', durationMin: 120 });
    expect(w).toMatchObject({ date: '2026-11-23', loggedAfter: true });
    expect(new Date(w.startedAt).getHours()).toBe(8);
    await completeAll(w.id, 60, 8);
    // Tarda 5 minutos en apuntarlo y alarga la duración a 150 min: el final sigue siendo «ahora».
    vi.setSystemTime(new Date('2026-11-23T10:05:00'));
    await workoutService.finish(w.id, undefined, undefined, 150 * 60);
    const saved = (await workoutRepository.get(w.id))!;
    expect(saved).toMatchObject({ status: 'completed', date: '2026-11-23', durationSec: 9000 });
    expect(Date.parse(saved.endedAt!)).toBeLessThanOrEqual(Date.now());
    expect(Date.parse(saved.endedAt!) - Date.parse(saved.startedAt)).toBe(9000 * 1000);
  });

  it('no permite finalizar un entreno vacío', async () => {
    const w = await workoutService.startFree('Vacío', await lib('bench-press-barbell'));
    await expect(workoutService.finish(w.id)).rejects.toThrow(/al menos una serie/);
    expect((await workoutRepository.get(w.id))?.status).toBe('in_progress');
    expect(await workoutRepository.listSets(w.id)).toHaveLength(3); // la transacción no borró nada
  });

  it('registra cardio con métricas manuales', async () => {
    const w = await workoutService.startFree('Carrera', await lib('running'));
    const [we] = await workoutRepository.listExercises(w.id);
    expect(await workoutRepository.listSets(w.id)).toHaveLength(0);
    await workoutService.updateExercise(we!.id, { cardio: { durationSec: 1800, distanceKm: 5.2 } });
    await workoutService.finish(w.id);
    expect((await workoutRepository.getExercise(we!.id))?.cardio).toEqual({ durationSec: 1800, distanceKm: 5.2 });
  });

  it('abandonar sin datos descarta y con datos conserva; la sesión vuelve a planificada', async () => {
    await planService.createPlan({ name: 'P', splitType: 'custom' }, [{ weekday: 0, name: 'A', kind: 'strength', groups: [], estimatedMin: 30, exercises: [] }]);
    await scheduleService.ensureWeek('2026-11-23', '2026-11-23');
    const [session] = await scheduleRepository.listByDate('2026-11-23');
    const w = await workoutService.startFromSession(session!.id);
    expect(await workoutService.abandon(w.id)).toBe('discarded');
    expect(await workoutRepository.get(w.id)).toBeUndefined();
    expect((await scheduleRepository.get(session!.id))?.status).toBe('planned');

    const w2 = await workoutService.startFree('X', await lib('bench-press-barbell'));
    await completeAll(w2.id, 50, 5);
    expect(await workoutService.abandon(w2.id)).toBe('abandoned');
    expect((await workoutRepository.get(w2.id))?.status).toBe('abandoned');
  });

  it('eliminar un entreno recalcula los récords', async () => {
    const a = await workoutService.startFree('A', await lib('bench-press-barbell'));
    await completeAll(a.id, 60, 8);
    await workoutService.finish(a.id);
    vi.setSystemTime(new Date('2026-11-24T10:00:00'));
    const b = await workoutService.startFree('B', await lib('bench-press-barbell'));
    await completeAll(b.id, 70, 8);
    await workoutService.finish(b.id);
    expect((await recordRepository.listAll()).length).toBeGreaterThan(0);
    await workoutService.deleteWorkout(a.id);
    expect(await recordRepository.listAll()).toEqual([]);
  });
});

describe('temporizador de descanso', () => {
  beforeEach(resetDb);

  it('calcula el tiempo restante con timestamps, pausa, reanuda, ajusta y reinicia', async () => {
    const t0 = 1_000_000;
    await restTimerService.start('w', null, 90, t0);
    let s = await restTimerService.get();
    expect(isRunning(s)).toBe(true);
    expect(remainingMs(s, t0 + 30_000)).toBe(60_000);
    // Aunque la pestaña estuviera congelada, el restante se deriva del reloj.
    expect(remainingMs(s, t0 + 200_000)).toBe(0);

    await restTimerService.pause(t0 + 30_000);
    s = await restTimerService.get();
    expect(isRunning(s)).toBe(false);
    expect(remainingMs(s, t0 + 999_999)).toBe(60_000);

    await restTimerService.resume(t0 + 100_000);
    s = await restTimerService.get();
    expect(remainingMs(s, t0 + 110_000)).toBe(50_000);

    await restTimerService.adjust(15, t0 + 110_000);
    expect(remainingMs(await restTimerService.get(), t0 + 110_000)).toBe(65_000);

    await restTimerService.reset(t0 + 120_000);
    expect(remainingMs(await restTimerService.get(), t0 + 120_000)).toBe(105_000);

    await restTimerService.stop();
    expect(await restTimerService.get()).toBeUndefined();
  });
});
