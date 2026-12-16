import { beforeEach, describe, expect, it } from 'vitest';
import { LIBRARY_EXERCISES } from '@/db/seed/exercises';
import { seedLibrary } from '@/db/seed/seedLibrary';
import { exerciseRepository } from '@/db/repositories';
import { EQUIPMENT, EXERCISE_CATEGORIES } from '@/domain/types';
import { resetDb } from '@/test/db';
import { ILLUSTRATIONS } from '@/db/seed/illustrations';
import { illustrationFrames } from '@/domain/illustration';

/** Archivos de ilustración que se publican con la app. */
const SHIPPED = new Set(Object.keys(import.meta.glob('/public/ill/*.{svg,png}')));

describe('biblioteca integrada', () => {
  it('tiene identificadores únicos y nombres no vacíos', () => {
    const ids = LIBRARY_EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of LIBRARY_EXERCISES) {
      expect(e.nameEs.length).toBeGreaterThan(2);
      expect(e.instructions.length).toBeGreaterThan(0);
    }
  });

  it('cubre todas las categorías y equipamientos', () => {
    for (const c of EXERCISE_CATEGORIES) expect(LIBRARY_EXERCISES.some((e) => e.category === c)).toBe(true);
    for (const eq of EQUIPMENT) expect(LIBRARY_EXERCISES.some((e) => e.equipment.includes(eq))).toBe(true);
  });

  it('no repite un músculo como primario y secundario', () => {
    for (const e of LIBRARY_EXERCISES) {
      const overlap = e.secondaryMuscles.filter((m) => e.primaryMuscles.includes(m));
      expect(overlap, e.id).toEqual([]);
      if (e.type !== 'cardio') expect(e.primaryMuscles.length, e.id).toBeGreaterThan(0);
    }
  });

  it('cada ilustración apunta a un ejercicio de la biblioteca y a sus dos posturas en public/ill', () => {
    const ids = new Set(LIBRARY_EXERCISES.map((e) => e.id));
    for (const [id, ref] of Object.entries(ILLUSTRATIONS)) {
      expect(ids.has(id), id).toBe(true);
      const frames = illustrationFrames(ref);
      expect(frames, id).not.toBeNull();
      for (const f of frames!) expect(SHIPPED.has(`/public${f}`), f).toBe(true);
    }
    expect(LIBRARY_EXERCISES.filter((e) => e.imageRef).length).toBe(Object.keys(ILLUSTRATIONS).length);
  });

  it('los ejercicios de cardio declaran su actividad', () => {
    for (const e of LIBRARY_EXERCISES.filter((x) => x.type === 'cardio')) expect(e.cardioActivity, e.id).toBeDefined();
  });
});

describe('siembra de la biblioteca', () => {
  beforeEach(resetDb);

  it('siembra una vez y conserva los favoritos al re-sembrar', async () => {
    await seedLibrary();
    expect((await exerciseRepository.listActive()).length).toBe(LIBRARY_EXERCISES.length);
    await exerciseRepository.setFavorite('back-squat', true);
    await seedLibrary(true);
    expect(await exerciseRepository.isFavorite('back-squat')).toBe(true);
    expect((await exerciseRepository.listActive()).length).toBe(LIBRARY_EXERCISES.length);
  });
});
