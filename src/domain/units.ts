import type { WeightUnit } from './types';

export const KG_PER_LB = 0.45359237;

export function kgToUnit(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kg / KG_PER_LB;
}

export function unitToKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : value * KG_PER_LB;
}

/**
 * Redondeo de presentación a centésimas: respeta lo que apuntas (75,3 kg se queda en 75,3; en cada
 * gimnasio hay discos distintos) y solo quita el ruido de convertir entre kg y lb.
 */
export function roundForDisplay(value: number, _unit: WeightUnit): number {
  return Math.round(value * 100) / 100;
}

/** Redondea un peso en kg al múltiplo de 0,5 más cercano para evitar ruido de conversión. */
export function normalizeKg(kg: number): number {
  return Math.round(kg * 1000) / 1000;
}
