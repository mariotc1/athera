/**
 * Vibración háptica cuando el navegador la soporta (Android/Chrome).
 * Safari en iOS no expone `navigator.vibrate`; la llamada se ignora sin error.
 */
export function haptic(kind: 'light' | 'medium' | 'success' | 'warning' = 'light'): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  const patterns = { light: 8, medium: 16, success: [10, 40, 18], warning: [30, 50, 30] } as const;
  try {
    navigator.vibrate(patterns[kind] as number | number[]);
  } catch {
    /* sin soporte */
  }
}

export function vibrate(pattern: number | number[]): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* sin soporte */
  }
}
