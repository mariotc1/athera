import { beforeEach, describe, expect, it } from 'vitest';
import { measurementService } from '@/services/measurementService';
import { measurementRepository } from '@/db/repositories';
import { resetDb } from '@/test/db';

describe('medidas corporales', () => {
  beforeEach(resetDb);
  it('valida rangos y etiqueta de medidas personalizadas', async () => {
    expect((await measurementService.add({ date: '2026-11-20', kind: 'weight', value: 5 })).ok).toBe(false);
    const custom = await measurementService.add({ date: '2026-11-20', kind: 'custom', value: 30 });
    expect(custom.ok ? null : custom.errors.customLabel).toMatch(/Indica/);
    expect((await measurementService.add({ date: '2026-11-20', kind: 'weight', value: 78.4 })).ok).toBe(true);
    expect((await measurementService.add({ date: '2026-11-10', kind: 'weight', value: 79 })).ok).toBe(true);
    expect((await measurementRepository.listByKind('weight')).map((m) => m.value)).toEqual([79, 78.4]);
  });

  it('guarda varias medidas de una vez, todas o ninguna, y una por medida y día', async () => {
    const bad = await measurementService.addMany('2026-11-20', [
      { kind: 'weight', value: 78 },
      { kind: 'waist', value: 5 },
    ]);
    expect(bad.ok ? null : Object.keys(bad.errors)).toEqual(['waist']);
    expect(await measurementRepository.listAll()).toHaveLength(0);

    expect((await measurementService.addMany('2026-11-20', [{ kind: 'weight', value: 78 }, { kind: 'waist', value: 82 }, { kind: 'custom', value: 38, customLabel: 'Gemelo' }])).ok).toBe(true);
    // Repetir el mismo día sustituye en lugar de duplicar.
    expect((await measurementService.addMany('2026-11-20', [{ kind: 'weight', value: 77.6 }])).ok).toBe(true);
    const all = await measurementRepository.listAll();
    expect(all).toHaveLength(3);
    expect(all.find((m) => m.kind === 'weight')!.value).toBe(77.6);
    expect((await measurementService.addMany('2026-11-20', [])).ok).toBe(false);
  });
});
