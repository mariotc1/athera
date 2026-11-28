import { describe, expect, it } from 'vitest';
import { filterExercises, normalizeText } from '@/domain/exerciseSearch';
import { LIBRARY_EXERCISES } from '@/db/seed/exercises';
import type { Exercise } from '@/domain/types';

const all: Exercise[] = LIBRARY_EXERCISES.map((e) => ({ ...e, source: 'library', archived: false, createdAt: '', updatedAt: '' }));

describe('búsqueda de ejercicios', () => {
  it('normaliza acentos y mayúsculas', () => {
    expect(normalizeText('  Tríceps POLEA ')).toBe('triceps polea');
  });

  it('busca sin acentos, por alias y por nombre inglés', () => {
    expect(filterExercises(all, { query: 'triceps polea' }).map((e) => e.id)).toContain('triceps-pushdown');
    expect(filterExercises(all, { query: 'lagartijas' }).map((e) => e.id)).toEqual(['push-up']);
    expect(filterExercises(all, { query: 'deadlift' }).map((e) => e.id)).toContain('romanian-deadlift');
  });

  it('prioriza coincidencias al inicio del nombre', () => {
    const r = filterExercises(all, { query: 'press' });
    expect(normalizeText(r[0]!.nameEs).startsWith('press')).toBe(true);
  });

  it('filtra por equipamiento y por grupo muscular', () => {
    const cables = filterExercises(all, { equipment: ['cable'] });
    expect(cables.every((e) => e.equipment.includes('cable'))).toBe(true);
    const shoulders = filterExercises(all, { group: 'shoulders' });
    expect(shoulders.map((e) => e.id)).toContain('lateral-raise-dumbbell');
    expect(shoulders.map((e) => e.id)).not.toContain('back-squat');
    const cardio = filterExercises(all, { group: 'cardio' });
    expect(cardio.every((e) => e.category === 'cardio')).toBe(true);
  });
});
