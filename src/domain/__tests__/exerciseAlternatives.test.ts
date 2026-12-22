import { describe, expect, it } from 'vitest';
import { exerciseAlternatives } from '@/domain/exerciseAlternatives';
import type { Exercise } from '@/domain/types';

function ex(id: string, partial: Partial<Exercise> = {}): Exercise {
  return {
    id, source: 'library', nameEs: id, nameEn: id, aliases: [], primaryMuscles: ['chest'], secondaryMuscles: [], category: 'chest', equipment: ['barbell'],
    movementPattern: 'horizontal_push', difficulty: 'intermediate', type: 'weight_reps', instructions: [], tips: [], commonMistakes: [], defaultRestSec: 90,
    archived: false, createdAt: '', updatedAt: '', ...partial,
  } as Exercise;
}

describe('alternativas a un ejercicio', () => {
  const bench = ex('banca');
  const library = [
    bench,
    ex('aperturas', { movementPattern: 'isolation' }),
    ex('press-maquina', { equipment: ['machine'] }),
    ex('press-mancuernas', { equipment: ['dumbbell'] }),
    ex('fondos', { type: 'bodyweight_reps', primaryMuscles: ['chest', 'triceps'], movementPattern: 'vertical_push' }),
    ex('sentadilla', { primaryMuscles: ['quads'], movementPattern: 'squat' }),
    ex('plancha', { type: 'duration' }),
    ex('archivado', { archived: true }),
  ];

  it('mismo músculo y tipo; primero el mismo movimiento y lo que ya has hecho', () => {
    const out = exerciseAlternatives(bench, library, new Map([['press-mancuernas', 4]])).map((e) => e.id);
    expect(out.slice(0, 2)).toEqual(['press-mancuernas', 'press-maquina']);
    expect(out).toContain('fondos');
    expect(out).toContain('aperturas');
    expect(out).not.toContain('banca');
    expect(out).not.toContain('sentadilla');
    expect(out).not.toContain('plancha');
    expect(out).not.toContain('archivado');
  });
});
