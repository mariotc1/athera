import type { WeightUnit } from './types';

export const KG_PER_LB = 0.45359237;

export function kgToUnit(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kg / KG_PER_LB;
}

export function unitToKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : value * KG_PER_LB;
}

/** Redondeo de presentación: kg a 0,25; lb a 0,5. */
export function roundForDisplay(value: number, unit: WeightUnit): number {
  const step = unit === 'kg' ? 0.25 : 0.5;
  return Math.round(value / step) * step;
}

/** Redondea un peso en kg al múltiplo de 0,5 más cercano para evitar ruido de conversión. */
export function normalizeKg(kg: number): number {
  return Math.round(kg * 1000) / 1000;
}
