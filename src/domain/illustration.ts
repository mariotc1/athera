/**
 * Ilustraciones de técnica: dos posturas (inicio y final) por ejercicio, adaptadas de Everkinetic
 * y servidas por la propia app (public/ill). La referencia vive en `Exercise.imageRef`:
 * - `ek:NNNN`: dos posturas en SVG (scripts/import-illustrations.mjs);
 * - `ekr:CLAVE`: dos posturas en PNG, y `ekr1:CLAVE` una sola (scripts/import-raster-illustrations.py).
 */
export const ILLUSTRATION_CREDIT = {
  author: 'Everkinetic',
  license: 'CC BY-SA 4.0',
  url: 'https://github.com/everkinetic/data',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/deed.es',
} as const;

/** Formato válido de una referencia de ilustración (lo usan también los esquemas de validación). */
export const ILLUSTRATION_REF = /^(?:ek:\d{4}|ekr1?:[a-z0-9-]{2,40})$/;

/**
 * Las dos posturas de una ilustración (iguales si solo hay una), o null si la referencia no es
 * una ilustración conocida.
 */
export function illustrationFrames(imageRef: string | null | undefined): [start: string, end: string] | null {
  if (!imageRef || !ILLUSTRATION_REF.test(imageRef)) return null;
  const [kind, key] = imageRef.split(':') as [string, string];
  if (kind === 'ek') return [`/ill/${key}-1.svg`, `/ill/${key}-2.svg`];
  if (kind === 'ekr') return [`/ill/${key}-1.png`, `/ill/${key}-2.png`];
  return [`/ill/${key}-1.png`, `/ill/${key}-1.png`];
}
