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
});
