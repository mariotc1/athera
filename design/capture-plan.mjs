/**
 * Captura Plan completo: sin semana (los dos caminos), crear mi plan a mano (semana vacía,
 * «¿Qué entrenas?», editor con la propuesta de Atlas y ajuste de un ejercicio), el plan de
 * ejemplo explicado por Atlas y el día a día con la semana tipo.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-plan.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'plan-start': ['Plan · Sin semana', 'Dos caminos inequívocos: con Atlas o a mi manera. Debajo, Atlas ofrece un ejemplo para aprender.'],
  'plan-weekly-empty': ['Crear mi plan · Semana vacía', 'Siete días en columna; Atlas explica en una línea cómo se empieza.'],
  'plan-new-session': ['Crear mi plan · ¿Qué entrenas?', 'Al tocar un día libre: puntos de partida en lugar de un formulario en blanco.'],
  'plan-editor-new': ['Sesión nueva', 'El nombre hace de título; si no hay ejercicios, Atlas propone unos para esos grupos.'],
  'plan-editor-blank': ['Sesión en blanco', 'Todo a la vista: tipo, grupos, ejercicios, duración en una línea y nota.'],
  'plan-editor': ['Sesión con ejercicios', 'Lo importante primero: ejercicios y duración. Tipo, grupos y notas, en «Más detalles».'],
  'plan-weekly-filled': ['Crear mi plan · Con sesiones', 'El nombre se cambia tocándolo; abajo, siempre a la vista, guardar y lo justo.'],
  'plan-editor-exercise': ['Ajustar un ejercicio', 'Series, repeticiones y descanso en su hoja, con subir, bajar y quitar.'],
  'plan-demo': ['Plan · Ejemplo', 'El plan de ejemplo como aprendizaje: Atlas explica qué se ve y ofrece quedárselo o quitarlo.'],
  plan: ['Plan · Hoy', 'La semana y el día elegido primero; la biblioteca, con nombre, arriba.'],
  'plan-day': ['Plan · Otro día', 'Cualquier día de la semana en un toque.'],
  'plan-free': ['Plan · Entreno fuera del plan', 'Un entreno libre o registrado a posteriori también cuenta y aparece en su día.'],
  'plan-rest': ['Plan · Descanso', 'Solo un día de descanso ofrece añadir una sesión: en un día con sesión sería ruido.'],
  'plan-add-sheet': ['Plan · ¿Qué entrenas?', 'Desde un descanso: por defecto solo ese día; repetirla cada semana hay que elegirlo.'],
  'plan-week-card': ['Plan · Tu semana y Atlas', 'La semana que se repite, de un vistazo, y el análisis contado por Atlas.'],
  'plan-session': ['Sesión', 'Qué incluye y la acción que toca; «Editar» con nombre en vez de un lápiz suelto.'],
  'plan-weekly': ['Tu semana tipo', 'Editar la semana: cada día con su sesión o su descanso; la gestión de planes, abajo.'],
};

const { browser, page, shots, shot, btn, onboard, logYesterday } = await openPhone();
await onboard('Empezar sin plan');

// Sin semana: los dos caminos.
await page.goto(`${BASE}/plan`);
await shot('plan-start');

// A mi manera: semana vacía → ¿Qué entrenas? → Atlas propone → ajustar un ejercicio.
await page.getByRole('button', { name: /A mi manera/ }).click();
await page.waitForURL(/semanal/);
await shot('plan-weekly-empty');
await btn('Añadir sesión el Lunes').click();
await shot('plan-new-session');
await page.getByRole('button', { name: 'Empezar en blanco' }).click();
await page.waitForURL(/editor/);
await shot('plan-editor-blank');
await page.goBack();
await page.waitForURL(/semanal/);
await btn('Añadir sesión el Lunes').click();
await page.getByRole('button', { name: /^Empuje/ }).click();
await page.waitForURL(/editor/);
await shot('plan-editor-new');
await btn('Proponer ejercicios').click();
await shot('plan-editor');
await page.getByRole('button', { name: /^Ajustar / }).first().click();
await shot('plan-editor-exercise');
await btn('Listo').click();
await btn('Guardar sesión').click();
await page.waitForURL(/semanal/);
await shot('plan-weekly-filled');

// Se quita este plan para ver el ejemplo como aprendizaje.
await page.getByRole('button', { name: 'Eliminar plan', exact: true }).click();
await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar plan' }).click();
await page.getByText('Plan eliminado').waitFor();
await page.goto(`${BASE}/plan`);
await btn('Ver un plan de ejemplo').click();
await page.getByText('Esto es un ejemplo.').waitFor();
await shot('plan-demo');
await btn('Usarlo como mío').click();
await page.getByText('Ahora es tu plan', { exact: false }).waitFor();
await logYesterday(['Press de banca con barra', 'Remo con barra']);

await page.goto(`${BASE}/plan`);
await shot('plan');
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
// Un descanso futuro (el domingo que viene) para ver «¿Qué entrenas?».
await page.getByRole('button', { name: 'Semana siguiente' }).click();
await page.getByRole('tab', { name: /^Domingo/ }).click();
await page.getByRole('button', { name: /^Añadir sesión el/ }).click();
await shot('plan-add-sheet');
await page.keyboard.press('Escape');
await page.goto(`${BASE}/plan`);
await page.getByRole('link', { name: /Editar mi semana tipo/ }).waitFor();
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await shot('plan-week-card');
await page.getByRole('link', { name: /Editar mi semana tipo/ }).click();
await page.waitForURL(/semanal/);
await shot('plan-weekly');
await page.goto(`${BASE}/plan`);
// Si hoy es descanso, se abre el primer día con sesión (de la semana que viene si hace falta).
if ((await page.locator('a[href^="/plan/sesion/"]').count()) === 0) {
  await page.getByRole('button', { name: 'Semana siguiente' }).click();
  const withSession = page.getByRole('tab', { name: /^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo)/ });
  for (let i = 0; i < (await withSession.count()); i++) {
    if (!(await withSession.nth(i).getAttribute('aria-label')).endsWith('descanso')) {
      await withSession.nth(i).click();
      break;
    }
  }
}
await page.locator('a[href^="/plan/sesion/"]').first().click();
await page.waitForURL(/sesion/);
await shot('plan-session');
await browser.close();

// Secciones del Figma: empezar, la semana del día a día y crear a mi manera.
const START = ['plan-start', 'plan-demo'];
const MANUAL = ['plan-weekly-empty', 'plan-new-session', 'plan-editor-blank', 'plan-editor-new', 'plan-editor', 'plan-editor-exercise', 'plan-weekly-filled'];
updateManifest('Plan semanal · Empezar', shots.filter((id) => START.includes(id)), SCREENS);
updateManifest('Plan semanal · A mi manera', shots.filter((id) => MANUAL.includes(id)), SCREENS);
updateManifest('Plan semanal · Tu semana', shots.filter((id) => !START.includes(id) && !MANUAL.includes(id)), SCREENS);
