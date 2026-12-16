/**
 * Ilustraciones de técnica: dos posturas (inicio y final) por ejercicio, adaptadas de Everkinetic
 * y servidas por la propia app (public/ill, ver scripts/import-illustrations.mjs). La referencia
 * vive en `Exercise.imageRef` como `ek:NNNN`.
 */
export const ILLUSTRATION_CREDIT = {
  author: 'Everkinetic',
  license: 'CC BY-SA 4.0',
  url: 'https://github.com/everkinetic/data',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/deed.es',
} as const;

/** Las dos posturas de una ilustración, o null si la referencia no es una ilustración conocida. */
export function illustrationFrames(imageRef: string | null | undefined): [start: string, end: string] | null {
  const m = imageRef?.match(/^ek:(\d{4})$/);
  return m ? [`/ill/${m[1]}-1.svg`, `/ill/${m[1]}-2.svg`] : null;
}
