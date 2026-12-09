/**
 * Veredicto de Atlas al terminar un entreno: una sola idea, basada en datos reales.
 * Prioridad: récords > comparación con la sesión anterior equivalente > primera vez.
 * Nunca culpabiliza: un día flojo también cuenta.
 */
export type SummaryVerdict =
  | { kind: 'records'; count: number }
  | { kind: 'more' | 'less'; pct: number }
  | { kind: 'same' }
  | { kind: 'first' }
  | { kind: 'done' };

/** Por debajo de este cambio de volumen se considera «igual» (ruido normal entre sesiones). */
export const SAME_THRESHOLD_PCT = 3;

export function summaryVerdict({ records, volumeKg, previousVolumeKg }: { records: number; volumeKg: number; previousVolumeKg: number | null }): SummaryVerdict {
  if (records > 0) return { kind: 'records', count: records };
  if (!volumeKg) return { kind: 'done' };
  if (previousVolumeKg === null || previousVolumeKg <= 0) return { kind: 'first' };
  const pct = Math.round(((volumeKg - previousVolumeKg) / previousVolumeKg) * 100);
  if (Math.abs(pct) < SAME_THRESHOLD_PCT) return { kind: 'same' };
  return { kind: pct > 0 ? 'more' : 'less', pct: Math.abs(pct) };
}
