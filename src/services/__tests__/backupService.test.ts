import { beforeEach, describe, expect, it } from 'vitest';
import { backupService } from '@/services/backupService';
import { workoutService } from '@/services/workoutService';
import { exerciseService } from '@/services/exerciseService';
import { planService } from '@/services/planService';
import { exercisePhotoRepository, exerciseRepository, preferencesRepository, workoutRepository } from '@/db/repositories';
import { seedLibrary } from '@/db/seed/seedLibrary';
import { BackupValidationError } from '@/domain/backup';
import { LIBRARY_EXERCISES } from '@/db/seed/exercises';
import { resetDb } from '@/test/db';

const PHOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

async function seedUserData() {
  await preferencesRepository.update({ displayName: 'Ana', onboardingCompleted: true });
  const custom = await exerciseService.createCustom({ nameEs: 'Remo en T', category: 'back', type: 'weight_reps', primaryMuscles: ['upper_back'], equipment: ['barbell'], movementPattern: 'horizontal_pull', difficulty: 'intermediate', defaultRestSec: 90 });
  await planService.createPlan({ name: 'Mi plan', splitType: 'custom' }, [{ weekday: 0, name: 'A', kind: 'strength', groups: ['back'], estimatedMin: 30, exercises: [] }]);
  await exerciseService.setPhoto(custom.id, PHOTO);
  const w = await workoutService.startFree('Espalda', [custom]);
  for (const s of await workoutRepository.listSets(w.id)) {
    await workoutService.updateSet(s.id, { weightKg: 50, reps: 10 });
    await workoutService.setCompleted(s.id, true);
  }
  await workoutService.finish(w.id);
  return { custom, workoutId: w.id };
}

describe('copia de seguridad y restauración', () => {
  beforeEach(async () => {
    await resetDb();
    await seedLibrary(true);
  });

  it('exporta, borra y restaura todos los datos del usuario', async () => {
    const { custom, workoutId } = await seedUserData();
    const backup = JSON.parse(JSON.stringify(await backupService.createBackup()));
    expect(backup.tables.exercises).toHaveLength(1); // solo ejercicios propios
    await backupService.resetAll();
    expect(await workoutRepository.get(workoutId)).toBeUndefined();
    expect((await exerciseRepository.listActive()).length).toBe(LIBRARY_EXERCISES.length);

    const report = await backupService.importBackup(backupService.validate(backup), 'replace');
    expect(report.added).toBeGreaterThan(0);
    expect((await workoutRepository.get(workoutId))?.status).toBe('completed');
    expect(await exerciseRepository.get(custom.id)).toBeDefined();
    expect((await preferencesRepository.get()).displayName).toBe('Ana');
    expect(await workoutRepository.listSets(workoutId)).toHaveLength(3);
    expect((await exercisePhotoRepository.get(custom.id))?.dataUrl).toBe(PHOTO);
  });

  it('en modo combinar detecta duplicados y no sobrescribe', async () => {
    await seedUserData();
    const backup = JSON.parse(JSON.stringify(await backupService.createBackup()));
    const report = await backupService.importBackup(backupService.validate(backup), 'merge');
    expect(report.added).toBe(0);
    expect(report.skippedDuplicates).toBeGreaterThan(0);
  });

  it('rechaza archivos inválidos, corruptos o de versiones futuras sin tocar nada', async () => {
    const { workoutId } = await seedUserData();
    expect(() => backupService.validate({ hola: 1 })).toThrow(BackupValidationError);
    const backup = JSON.parse(JSON.stringify(await backupService.createBackup()));
    expect(() => backupService.validate({ ...backup, schemaVersion: 999 })).toThrow(/más reciente/);
    const corrupt = structuredClone(backup);
    corrupt.tables.exerciseSets[0].reps = 'diez';
    expect(() => backupService.validate(corrupt)).toThrow(/exerciseSets/);
    const orphan = structuredClone(backup);
    orphan.tables.workoutExercises = [];
    expect(() => backupService.validate(orphan)).toThrow(/sin su ejercicio/);
    // Una «foto» que no es una imagen no entra nunca en la base de datos.
    const notImage = structuredClone(backup);
    notImage.tables.exercisePhotos[0].dataUrl = 'javascript:alert(1)';
    expect(() => backupService.validate(notImage)).toThrow(/exercisePhotos/);
    expect((await workoutRepository.get(workoutId))?.status).toBe('completed');
  });

  it('permite deshacer la última importación', async () => {
    const { workoutId } = await seedUserData();
    const empty = JSON.parse(JSON.stringify(await backupService.createBackup()));
    for (const k of Object.keys(empty.tables)) empty.tables[k] = [];
    await backupService.importBackup(backupService.validate(empty), 'replace');
    expect(await workoutRepository.get(workoutId)).toBeUndefined();
    expect(await backupService.hasUndo()).toBe(true);
    await backupService.undoLastImport();
    expect((await workoutRepository.get(workoutId))?.status).toBe('completed');
    expect(await backupService.hasUndo()).toBe(false);
  });
});
