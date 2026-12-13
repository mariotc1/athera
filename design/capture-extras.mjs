/**
 * Captura las pantallas que no cubren los demás scripts: inicio con el entreno hecho, otro día del
 * plan, mover y duplicar una sesión, la progresión de un ejercicio, el detalle de una serie, las
 * medidas, los datos, la guía de instalación y «Acerca de».
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-extras.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'home-done': ['Inicio · Hecho por hoy', 'Tras entrenar: la semana marca el día y Atlas reconoce el trabajo.'],
  'plan-day': ['Plan · Otro día', 'Cualquier día de la semana en un toque, con su sesión y su acción.'],
  'plan-move-sheet': ['Mover sesión', 'Fechas alternativas con conflictos y avisos de recuperación.'],
  'plan-duplicate-sheet': ['Duplicar sesión', 'Elegir otro día para una copia de la sesión.'],
  'exercise-progress': ['Progreso por ejercicio', 'Evolución de carga y repeticiones de un ejercicio concreto.'],
  'active-set-detail': ['Detalles de la serie', 'Tipo de serie, RIR y notas sin salir del entreno.'],
  'profile-measurements': ['Medidas corporales', 'Evolución de peso y perímetros con gráfica.'],
  'profile-measurement-sheet': ['Añadir medida', 'Registro manual con fecha y valor.'],
  'profile-data': ['Datos', 'Copia de seguridad, restauración y almacenamiento local.'],
  'profile-install-guide': ['Instalar ATHÉRA', 'Instrucciones honestas de instalación en iPhone y iPad.'],
  'profile-about': ['Acerca de ATHÉRA', 'Versión, filosofía local-first y privacidad de los datos.'],
};

const { browser, page, shots, shot, btn, onboard, logYesterday } = await openPhone();
await onboard('Ver un plan de ejemplo');
await logYesterday(['Press de banca con barra', 'Remo con barra'], { daysAgo: 3, weight: 60 });
await logYesterday(['Press de banca con barra', 'Remo con barra'], {
  daysAgo: 0,
  weight: 62.5,
  // A mitad del registro: el detalle de una serie.
  onFirstSet: async () => {
    await page.getByRole('button', { name: /Abrir detalles/ }).first().click();
    await shot('active-set-detail');
    await page.keyboard.press('Escape');
  },
});

await page.goto(`${BASE}/`);
await shot('home-done');
await page.goto(`${BASE}/progreso/ejercicio/bench-press-barbell`);
await shot('exercise-progress');

// Otro día del plan (la semana que viene, lunes) y su sesión: mover y duplicar.
await page.goto(`${BASE}/plan`);
await page.getByRole('button', { name: 'Semana siguiente' }).click();
await page.getByRole('tab', { name: /^Lunes/ }).click();
await shot('plan-day');
await page.locator('a[href^="/plan/sesion/"]').first().click();
await page.waitForURL(/sesion/);
await btn('Mover').click();
await shot('plan-move-sheet');
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
await btn('Duplicar en otro día').click();
await shot('plan-duplicate-sheet');
await page.keyboard.press('Escape');

// Medidas: dos registros para que haya gráfica.
await page.goto(`${BASE}/perfil/medidas`);
for (const [date, value] of [['2026-11-15', '78,4'], ['2026-12-01', '77,6']]) {
  await btn('Añadir').first().click();
  await page.locator('#m-value').fill(value);
  await page.locator('#m-date').fill(date);
  if (date === '2026-12-01') await shot('profile-measurement-sheet');
  await btn('Guardar').click();
  await page.waitForTimeout(400);
}
await shot('profile-measurements');

await page.goto(`${BASE}/perfil/datos`);
await shot('profile-data');
await page.goto(`${BASE}/perfil/ajustes`);
await page.getByRole('button', { name: 'Instalar la aplicación' }).click();
await shot('profile-install-guide');
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
await page.getByRole('button', { name: 'Acerca de ATHÉRA' }).click();
await shot('profile-about');
await browser.close();

const flow = (ids) => shots.filter((id) => ids.includes(id));
updateManifest('Inicio', flow(['home-done']), SCREENS);
updateManifest('Plan semanal · Tu semana', flow(['plan-day', 'plan-move-sheet', 'plan-duplicate-sheet']), SCREENS);
updateManifest('Progreso', flow(['exercise-progress']), SCREENS);
updateManifest('Entrenar', flow(['active-set-detail']), SCREENS);
updateManifest('Perfil', flow(['profile-measurements', 'profile-measurement-sheet', 'profile-data', 'profile-install-guide', 'profile-about']), SCREENS);
