/**
 * Captura «Cambiar ejercicio» durante el entreno: alternativas para el mismo músculo.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-swap.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'active-replace': ['Entreno · Cambiar ejercicio', 'Máquina ocupada: desde el menú del ejercicio, alternativas para el mismo músculo, primero las que ya conoces y las que trabajan igual. Con buscador y deshacer.'],
};

const { browser, page, shots, btn, shot, onboard, logYesterday } = await openPhone();
await onboard('Ver un plan de ejemplo');
await logYesterday(['Remo con mancuerna a una mano'], { daysAgo: 3 });
await page.goto(`${BASE}/`);
await btn('Empezar').click();
await page.waitForURL(/entrenamiento/);
await page.waitForTimeout(800);
await page.getByRole('button', { name: 'Opciones de Remo con barra' }).click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: 'Cambiar' }).click();
await page.waitForTimeout(600);
await shot('active-replace');
await browser.close();

updateManifest('Entrenar', shots, SCREENS);
