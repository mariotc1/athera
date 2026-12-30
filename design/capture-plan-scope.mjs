/**
 * Captura los cambios puntuales: al guardar una sesión del plan, la hoja que pregunta si es solo
 * ese día o todo el plan; la sesión marcada «Cambiada solo este día» con «Volver a la del plan», y
 * la marca en Plan.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-plan-scope.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'plan-scope-sheet': ['Guardar · ¿Dónde?', 'Al guardar una sesión que viene del plan: solo ese día (tu plan sigue igual) o todos esos días (cambia tu plan). Dos opciones grandes que dicen qué pasa.'],
  'plan-scope-session': ['Sesión cambiada solo ese día', 'La excepción se ve y se deshace de un toque: «Volver a la del plan».'],
  'plan-scope-list': ['Plan · Cambio puntual', 'En la semana, la sesión cambiada lleva «Solo este día».'],
};

const { browser, page, shots, shot, onboard } = await openPhone();
await onboard('Ver un plan de ejemplo');
const d = new Date();
d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7);
const week = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
await page.goto(`${BASE}/plan?semana=${week}`);
await page.locator('a[href^="/plan/sesion/"]').first().click();
await page.getByRole('link', { name: 'Editar sesión' }).click();
await page.getByLabel('Nombre', { exact: true }).fill('Empuje ligero');
await page.getByRole('button', { name: 'Guardar sesión' }).click();
await page.getByRole('dialog', { name: '¿Dónde guardas los cambios?' }).waitFor();
await shot('plan-scope-sheet');
await page.getByRole('button', { name: /^Solo el/ }).click();
await page.getByText('Cambiada solo este día').waitFor();
await page.waitForTimeout(2500);
await shot('plan-scope-session');
await page.goto(`${BASE}/plan?semana=${week}`);
await shot('plan-scope-list');
await browser.close();

updateManifest('Plan semanal · Tu semana', shots, SCREENS);
