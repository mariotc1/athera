import type { FatigueLevel } from '@/domain/coach/recoveryEstimates';

/**
 * Código de color de la carga de un músculo, el mismo en toda la app (la figura de Progreso,
 * «¿Qué entrenas hoy?»…): rojo muy cargado, naranja cargado, ámbar casi listo y lima listo.
 */
export const LEVEL_COLOR: Record<FatigueLevel, string> = {
  high: 'var(--danger)',
  moderate: 'var(--warning)',
  light: 'color-mix(in oklab, var(--warning) 45%, var(--level-ready))',
  // Fijo, no el acento: con otra paleta el código de color seguiría leyéndose igual.
  ready: 'var(--level-ready)',
};
