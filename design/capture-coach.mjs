/**
 * Captura Atlas (la pestaña del coach): sin datos y, con historial real, sus tres preguntas.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-coach.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'coach-empty': ['Atlas · Sin datos', 'Las tres preguntas que responderá con tus datos y un botón al plan: nada de consejos inventados.'],
  coach: ['Atlas · ¿Qué hago hoy?', 'Tres pestañas compactas con su resumen (sesión de hoy, cuántas cosas van a más, cuántos ajustes). Debajo, lo que toca superar y cada músculo con su barra de recuperación.'],
  'coach-progress': ['Atlas · ¿Cómo voy?', 'Lo que va a más, con la semana como contexto. Cada observación se despliega para ver sus datos.'],
  'coach-early': ['Atlas · Con pocos datos', 'Con un solo entreno no presume de «todo en orden»: dice cuántos entrenos le faltan para opinar.'],
  'coach-info': ['Atlas · Cómo piensa', 'De dónde salen sus respuestas y por qué fiarse: tus datos, criterios de entrenador, pruebas en cada consejo y nada sale del móvil.'],
  'coach-improve': ['Atlas · ¿Qué mejoro?', 'Solo lo que ajustar, en una línea cada cosa; al tocarla, qué significa, los datos y la acción.'],
};

const { browser, page, shots, shot, onboard, logYesterday } = await openPhone();
await onboard('Ver un plan de ejemplo');
await page.goto(`${BASE}/coach`);
await shot('coach-empty');

await logYesterday(['Sentadilla con barra', 'Prensa de piernas', 'Press de banca con barra'], { daysAgo: 9, weight: 60 });
await page.goto(`${BASE}/coach`);
await page.getByRole('tablist', { name: 'Pregúntale a Atlas' }).getByRole('tab', { name: /¿Qué mejoro\?/ }).click();
await page.waitForTimeout(400);
await shot('coach-early');
await logYesterday(['Sentadilla con barra', 'Prensa de piernas', 'Press de banca con barra'], { daysAgo: 2, weight: 65 });
await logYesterday(['Sentadilla con barra', 'Peso muerto rumano', 'Remo con barra'], { weight: 70 });

await page.goto(`${BASE}/coach`);
await shot('coach');
await page.getByRole('button', { name: 'Cómo piensa Atlas' }).click();
await page.waitForTimeout(500);
await shot('coach-info');
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
const tabs = page.getByRole('tablist', { name: 'Pregúntale a Atlas' });
await tabs.getByRole('tab', { name: /¿Cómo voy\?/ }).click();
await page.getByRole('region', { name: 'Respuesta de Atlas' }).locator('h2').waitFor();
await page.locator('button[aria-expanded]').first().click();
await page.waitForTimeout(400);
await shot('coach-progress');
await tabs.getByRole('tab', { name: /¿Qué mejoro\?/ }).click();
await page.waitForTimeout(300);
const rows = page.locator('button[aria-expanded]');
if (await rows.count()) await rows.first().click();
await page.waitForTimeout(400);
await shot('coach-improve');
await browser.close();

updateManifest('Coach', shots, SCREENS);
