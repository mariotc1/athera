/**
 * Captura el plan rediseñado (selector de día + agenda) con el plan de ejemplo y un
 * entreno registrado ayer.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-plan.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  plan: ['Plan · Hoy', 'Tira de días seleccionable y solo el día elegido en grande: ejercicios y una acción principal.'],
  'plan-day': ['Plan · Otro día', 'Cualquier día de la semana en un toque, sin scroll; el análisis queda compacto debajo.'],
  'plan-free': ['Plan · Entreno fuera del plan', 'Un entreno libre o registrado a posteriori también cuenta y aparece en su día.'],
  'plan-rest': ['Plan · Descanso', 'Un día libre se presenta como descanso, con opción discreta de añadir una sesión.'],
  'plan-analysis': ['Plan · Análisis', 'Cifras clave y avisos siempre visibles; el desglose por grupo muscular, plegado.'],
};

const { browser, page, shots, shot, onboard, logYesterday } = await openPhone();
await onboard('Ver un plan de ejemplo');
await logYesterday(['Press de banca con barra', 'Remo con barra']);

await page.goto(`${BASE}/plan`);
await shot('plan');

// Siguiente día con sesión y primer día de descanso, leídos de la tira de días.
const tabs = page.getByRole('tab', { name: /^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo)/ });
const count = await tabs.count();
let current = -1;
for (let i = 0; i < count; i++) if ((await tabs.nth(i).getAttribute('aria-selected')) === 'true') current = i;
for (let i = current + 1; i < count; i++) {
  if (!(await tabs.nth(i).getAttribute('aria-label')).endsWith('descanso')) {
    await tabs.nth(i).click();
    await shot('plan-day');
    break;
  }
}
// El lunes tiene el entreno registrado ayer (si «ayer» cae en esta semana).
if (current > 0) {
  await tabs.nth(current - 1).click();
  await shot('plan-free');
}
for (let i = 0; i < count; i++) {
  if ((await tabs.nth(i).getAttribute('aria-label')).endsWith('descanso')) {
    await tabs.nth(i).click();
    await shot('plan-rest');
    break;
  }
}
await page.getByRole('button', { name: 'Frecuencia y series por grupo' }).click();
await page.getByRole('region', { name: 'Análisis de la semana' }).scrollIntoViewIfNeeded();
await shot('plan-analysis');
await browser.close();

updateManifest('Día a día', shots, SCREENS);
