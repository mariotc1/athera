import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { AtheraDatabase, DB_SCHEMA_VERSION, db } from '@/db/database';
import { preferencesRepository, appStateRepository, planRepository } from '@/db/repositories';
import { resetDb } from '@/test/db';

describe('esquema de base de datos', () => {
  beforeEach(resetDb);

  it('abre con la versión de esquema declarada y todas las tablas', async () => {
    expect(db.verno).toBe(DB_SCHEMA_VERSION);
    const names = db.tables.map((t) => t.name).sort();
    expect(names).toEqual(
      [
        'achievements',
        'appState',
        'bodyMeasurements',
        'exerciseFavorites',
        'exercisePhotos',
        'exerciseSets',
        'exercises',
        'goals',
        'personalRecords',
        'plans',
        'preferences',
        'scheduledSessions',
        'sessionTemplates',
        'weeklySchedules',
        'workoutExercises',
        'workouts',
      ].sort(),
    );
  });

  it('conserva los datos al reabrir una base existente (migración idempotente)', async () => {
    const name = `athera-migration-${Math.random()}`;
    const first = new AtheraDatabase(name);
    await first.open();
    await first.goals.put({ id: 'g1', type: 'active_days', target: 3, active: true, createdAt: '2026-01-01T00:00:00.000Z' });
    first.close();

    const second = new AtheraDatabase(name);
    await second.open();
    expect(await second.goals.get('g1')).toMatchObject({ target: 3 });
    second.close();
    await Dexie.delete(name);
  });
});

describe('migraciones', () => {
  it('v1 → v2: añade las fotos de ejercicios sin tocar los datos existentes', async () => {
    const name = `athera-v1-${Math.random()}`;
    const v1 = new Dexie(name);
    v1.version(1).stores({ exercises: 'id, source, category, *primaryMuscles, *equipment, archived, nameEs', goals: 'id, active' });
    await v1.open();
    await v1.table('goals').put({ id: 'g1', type: 'active_days', target: 4, active: true, createdAt: '2026-01-01T00:00:00.000Z' });
    v1.close();

    const current = new AtheraDatabase(name);
    await current.open();
    expect(current.verno).toBe(2);
    expect(await current.goals.get('g1')).toMatchObject({ target: 4 });
    await current.exercisePhotos.put({ exerciseId: 'custom-1', dataUrl: 'data:image/jpeg;base64,AAAA', updatedAt: '2026-01-01T00:00:00.000Z' });
    expect(await current.exercisePhotos.count()).toBe(1);
    current.close();
    await Dexie.delete(name);
  });
});

describe('repositorios base', () => {
  beforeEach(resetDb);

  it('devuelve preferencias por defecto y persiste cambios parciales', async () => {
    const initial = await preferencesRepository.get();
    expect(initial.weightUnit).toBe('kg');
    expect(initial.onboardingCompleted).toBe(false);

    await preferencesRepository.update({ displayName: 'Lucía', weightUnit: 'lb' });
    const next = await preferencesRepository.get();
    expect(next.displayName).toBe('Lucía');
    expect(next.weightUnit).toBe('lb');
    expect(next.defaultRestSec).toBe(initial.defaultRestSec);
  });

  it('guarda y recupera estado de aplicación', async () => {
    await appStateRepository.set('k', { a: 1 });
    expect(await appStateRepository.get<{ a: number }>('k')).toEqual({ a: 1 });
    await appStateRepository.remove('k');
    expect(await appStateRepository.get('k')).toBeUndefined();
  });

  it('identifica el plan activo y ordena plantillas por día', async () => {
    const now = new Date().toISOString();
    await planRepository.put({ id: 'p1', name: 'A', splitType: 'custom', origin: 'manual', isActive: false, isDemo: false, createdAt: now, updatedAt: now });
    await planRepository.put({ id: 'p2', name: 'B', splitType: 'custom', origin: 'manual', isActive: true, isDemo: false, createdAt: now, updatedAt: now });
    expect((await planRepository.getActive())?.id).toBe('p2');

    const base = { planId: 'p2', order: 0, kind: 'strength' as const, groups: [], exercises: [], estimatedMin: 45, createdAt: now, updatedAt: now };
    await planRepository.bulkPutTemplates([
      { ...base, id: 't3', weekday: 4, name: 'Vie' },
      { ...base, id: 't1', weekday: 0, name: 'Lun' },
    ]);
    expect((await planRepository.listTemplates('p2')).map((t) => t.name)).toEqual(['Lun', 'Vie']);
  });
});
