import { z } from 'zod';
import { measurementRepository } from '@/db/repositories';
import type { BodyMeasurement, MeasurementKind } from '@/domain/types';
import { createId, nowIso } from '@/lib/id';

export const MEASUREMENT_LIMITS: Record<MeasurementKind, { min: number; max: number; unit: string }> = {
  weight: { min: 20, max: 400, unit: 'kg' },
  body_fat: { min: 2, max: 70, unit: '%' },
  chest: { min: 40, max: 250, unit: 'cm' },
  waist: { min: 40, max: 250, unit: 'cm' },
  hips: { min: 40, max: 250, unit: 'cm' },
  arm: { min: 10, max: 80, unit: 'cm' },
  thigh: { min: 20, max: 120, unit: 'cm' },
  custom: { min: 0, max: 1000, unit: '' },
};

const input = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida'),
    kind: z.enum(['weight', 'body_fat', 'chest', 'waist', 'hips', 'arm', 'thigh', 'custom']),
    value: z.number().finite(),
    customLabel: z.string().trim().max(40).optional(),
    notes: z.string().trim().max(300).optional(),
  })
  .superRefine((v, ctx) => {
    const l = MEASUREMENT_LIMITS[v.kind];
    if (v.value < l.min || v.value > l.max) ctx.addIssue({ code: 'custom', path: ['value'], message: `Introduce un valor entre ${l.min} y ${l.max} ${l.unit}` });
    if (v.kind === 'custom' && !v.customLabel) ctx.addIssue({ code: 'custom', path: ['customLabel'], message: 'Indica qué mides' });
  });

export type MeasurementInput = z.input<typeof input>;

export const measurementService = {
  /** Valida y guarda. Devuelve los errores por campo si no es válido. */
  async add(data: MeasurementInput): Promise<{ ok: true; measurement: BodyMeasurement } | { ok: false; errors: Record<string, string> }> {
    const parsed = input.safeParse(data);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const i of parsed.error.issues) errors[String(i.path[0])] = i.message;
      return { ok: false, errors };
    }
    const m: BodyMeasurement = { id: createId(), ...parsed.data, customLabel: parsed.data.customLabel || undefined, notes: parsed.data.notes || undefined, createdAt: nowIso() };
    await measurementRepository.put(m);
    return { ok: true, measurement: m };
  },
  /**
   * Una medición con varias medidas a la vez (peso, cintura…), todas del mismo día. Valida todas
   * antes de guardar nada; los errores vuelven por medida (`kind`, o `custom:<nombre>`). Si ese día
   * ya había una medida del mismo tipo, se sustituye: un valor por medida y día.
   */
  async addMany(
    date: string,
    entries: readonly { kind: MeasurementKind; value: number; customLabel?: string }[],
    notes?: string,
  ): Promise<{ ok: true; saved: BodyMeasurement[] } | { ok: false; errors: Record<string, string> }> {
    const errors: Record<string, string> = {};
    const parsed = entries.map((e) => {
      const key = e.kind === 'custom' ? `custom:${e.customLabel?.trim() ?? ''}` : e.kind;
      const r = input.safeParse({ date, ...e, notes });
      if (!r.success) errors[key] = r.error.issues.find((i) => i.path[0] !== 'date')?.message ?? r.error.issues[0]!.message;
      return r.success ? r.data : null;
    });
    if (!entries.length) errors.form = 'Apunta al menos una medida';
    if (Object.keys(errors).length) return { ok: false, errors };
    const existing = await measurementRepository.listAll();
    const now = nowIso();
    const saved = parsed.map((d): BodyMeasurement => {
      const v = d!;
      const label = v.customLabel || undefined;
      const same = existing.find((m) => m.date === v.date && m.kind === v.kind && (v.kind !== 'custom' || m.customLabel === label));
      return { id: same?.id ?? createId(), ...v, customLabel: label, notes: v.notes || undefined, createdAt: same?.createdAt ?? now };
    });
    for (const m of saved) await measurementRepository.put(m);
    return { ok: true, saved };
  },

  delete(id: string): Promise<void> {
    return measurementRepository.delete(id);
  },
};
