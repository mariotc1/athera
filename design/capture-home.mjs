/**
 * Captura el inicio rediseñado y el registro de entrenos pasados con datos reales
 * generados desde la propia interfaz (plan de ejemplo + entrenos registrados).
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-home.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'home-empty': ['Inicio · Sin plan', 'Primera visita sin plan: una sola acción principal para montar la semana en un minuto.'],
  home: ['Inicio', 'Fondo negro con halo volt, anillos de la semana con datos reales, la sesión de hoy y Atlas con tu referencia a superar.'],
  'home-done': ['Inicio · Hecho por hoy', 'Tras entrenar: anillos avanzados, Atlas reconoce el trabajo y la semana marca el día completado.'],
  'home-light': ['Inicio · Tema claro', 'La misma jerarquía en tema claro, con el halo de marca más suave.'],
  'log-past-sheet': ['Registrar entreno pasado', 'Para quien no usa el móvil al entrenar: día, duración y qué hiciste, en una hoja.'],
  'log-past-workout': ['Registro a posteriori', 'La pantalla de entreno en modo registro: sin cronómetro ni descansos, con la fecha del día elegido.'],
};

const { browser, page, shots, btn, shot, onboard, completeAll, finish, logYesterday, resetData } = await openPhone();

// 1. Sin plan.
await onboard('Empezar sin plan');
await shot('home-empty');

// 2. Registrar ayer sin el móvil (desde el inicio).
await logYesterday(['Press de banca con barra', 'Remo con barra'], { onSheet: () => shot('log-past-sheet'), onFirstSet: () => shot('log-past-workout') });

// 3. Perfil limpio con el plan de ejemplo y un entreno de ayer que sirve de referencia para hoy.
await resetData();
await onboard('Ver un plan de ejemplo');
await logYesterday(['Press de banca con barra', 'Jalón al pecho', 'Sentadilla con barra', 'Hip thrust con barra', 'Press de pecho en máquina']);
await page.goto(`${BASE}/`);
await shot('home');

// 4. Entrenar hoy y volver al inicio.
const start = btn('Empezar');
if (await start.count()) {
  await start.click();
  await page.waitForURL(/entrenamiento/);
  await completeAll(60, 8);
  await finish();
  await page.goto(`${BASE}/`);
  await shot('home-done');
}

// 5. Tema claro.
await page.emulateMedia({ colorScheme: 'light' });
await page.evaluate(() => localStorage.setItem('athera-theme', 'light'));
await page.goto(`${BASE}/perfil/ajustes`);
const light = page.getByRole('radiogroup', { name: 'Tema' }).getByRole('radio', { name: 'Claro' });
if (await light.count()) await light.click();
await page.goto(`${BASE}/`);
await shot('home-light');
await browser.close();

updateManifest('Inicio', shots, SCREENS);
