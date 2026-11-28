import { beforeEach, describe, expect, it } from 'vitest';
import { exerciseService } from '@/services/exerciseService';
import { exerciseRepository, workoutRepository } from '@/db/repositories';
import { seedLibrary } from '@/db/seed/seedLibrary';
import { resetDb } from '@/test/db';
import type { CustomExerciseInput } from '@/domain/schemas';

const input: CustomExerciseInput = {
  nameEs: 'Remo en T',
  nameEn: 'T-bar Row',
  category: 'back',
  type: 'weight_reps',
  primaryMuscles: ['upper_back'],
  secondaryMuscles: ['biceps'],
  equipment: ['barbell'],
  movementPattern: 'horizontal_pull',
  difficulty: 'intermediate',
  defaultRestSec: 120,
  instructions: ['Tira hacia el pecho', ''],
};

describe('ejercicios personalizados', () => {
  beforeEach(async () => {
    await resetDb();
    await seedLibrary(true);
  });

  it('crea con validación y limpia líneas vacías', async () => {
    const e = await exerciseService.createCustom(input);
    expect(e.source).toBe('custom');
    expect(e.instructions).toEqual(['Tira hacia el pecho']);
    await expect(exerciseService.createCustom({ ...input, nameEs: 'x' })).rejects.toThrow();
    await expect(exerciseService.createCustom({ ...input, secondaryMuscles: ['upper_back'] })).rejects.toThrow();
  });

  it('no permite editar ni borrar ejercicios de la biblioteca', async () => {
    await expect(exerciseService.updateCustom('back-squat', input)).rejects.toThrow();
    await expect(exerciseService.removeCustom('back-squat')).rejects.toThrow();
  });

  it('borra si no tiene historial y archiva si lo tiene, preservando el snapshot histórico', async () => {
    const unused = await exerciseService.createCustom(input);
    expect(await exerciseService.removeCustom(unused.id)).toBe('deleted');
    expect(await exerciseRepository.get(unused.id)).toBeUndefined();

    const used = await exerciseService.createCustom(input);
    await workoutRepository.putExercise({
      id: 'we1', workoutId: 'w1', exerciseId: used.id, order: 0, restSec: 90, createdAt: '',
      snapshot: { nameEs: 'Remo en T', primaryMuscles: ['upper_back'], secondaryMuscles: [], category: 'back', equipment: ['barbell'], type: 'weight_reps' },
    });
    await exerciseService.updateCustom(used.id, { ...input, nameEs: 'Remo en T (landmine)' });
    expect(await exerciseService.removeCustom(used.id)).toBe('archived');
    expect((await exerciseRepository.get(used.id))?.archived).toBe(true);
    expect((await exerciseRepository.listActive()).some((e) => e.id === used.id)).toBe(false);
    expect((await workoutRepository.getExercise('we1'))?.snapshot.nameEs).toBe('Remo en T');
  });
});
