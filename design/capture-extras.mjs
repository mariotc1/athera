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
  'exercise-progress': ['Progreso por ejercicio', 'Arriba lo que toca superar la próxima vez; tres cifras (mejor serie real, sesiones, 1RM estimado en segundo plano); la gráfica; y cada sesión con sus series en una línea. La técnica, a un toque.'],
  'active-set-detail': ['Detalles de la serie', 'Tipo de serie, RIR y notas sin salir del entreno.'],
  'profile-measurements': ['Tu cuerpo', 'Todas tus medidas de un vistazo, en verde si van a favor de tu objetivo y en ámbar si van en contra; la evolución de la elegida, la lectura de Atlas y un único botón para apuntar.'],
  'profile-measurement-sheet': ['Apuntar medida', 'El número grande parte de tu última medida: se ajusta con − / +, se ve al momento cuánto cambia; hoy, ayer u otro día, y cómo medirse bien.'],
  'profile-data': ['Datos', 'Copia de seguridad, restauración y almacenamiento local.'],
  'profile-install-guide': ['Descarga ATHÉRA', 'Desde el botón de descarga del perfil (solo en la web): eliges el icono y un mini vídeo enseña el paso a paso de Safari en iPhone.'],
  'profile-about': ['Acerca de ATHÉRA', 'Versión, filosofía local-first y privacidad de los datos.'],
};

// Como un iPhone con Safari, para que la descarga enseñe el paso a paso de iOS.
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const { browser, page, shots, shot, btn, onboard, logYesterday } = await openPhone({ userAgent: IPHONE_UA });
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

// Tu cuerpo: peso, cintura y brazo con varias medidas, para que haya tendencia y lectura de Atlas.
await page.goto(`${BASE}/perfil/medidas`);
const ENTRIES = [
  ['Cintura', '2026-11-01', '82'],
  ['Cintura', '2026-12-01', '81,5'],
  ['Brazo', '2026-11-01', '35'],
  ['Brazo', '2026-12-01', '35,5'],
  ['Peso corporal', '2026-11-01', '76,2'],
  ['Peso corporal', '2026-11-15', '76,6'],
  ['Peso corporal', null, '77'],
];
for (const [kind, date, value] of ENTRIES) {
  await page.getByRole('button', { name: /^Apuntar / }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: kind, exact: true }).click();
  await page.locator('#m-value').fill(value);
  if (date) {
    await sheet.getByRole('button', { name: 'Otro día' }).click();
    await page.locator('#m-date').fill(date);
  } else {
    await shot('profile-measurement-sheet');
  }
  await btn('Guardar').click();
  await page.waitForTimeout(500);
}
await page.waitForTimeout(1500);
await shot('profile-measurements');

await page.goto(`${BASE}/perfil/datos`);
await shot('profile-data');
await page.goto(`${BASE}/perfil`);
await page.getByRole('button', { name: 'Descargar la app' }).click();
// El vídeo en el paso 3: la hoja de Compartir con «Añadir a pantalla de inicio».
await page.getByRole('tab', { name: /^Paso 3/ }).click();
await page.waitForTimeout(1400);
await shot('profile-install-guide');
await page.keyboard.press('Escape');
await page.goto(`${BASE}/perfil/ajustes`);
await page.getByRole('button', { name: /Acerca de ATHÉRA/ }).click();
await shot('profile-about');
await browser.close();

const flow = (ids) => shots.filter((id) => ids.includes(id));
updateManifest('Inicio', flow(['home-done']), SCREENS);
updateManifest('Plan semanal · Tu semana', flow(['plan-day', 'plan-move-sheet', 'plan-duplicate-sheet']), SCREENS);
updateManifest('Progreso', flow(['exercise-progress']), SCREENS);
updateManifest('Entrenar', flow(['active-set-detail']), SCREENS);
updateManifest('Perfil', flow(['profile-measurements', 'profile-measurement-sheet', 'profile-data', 'profile-install-guide', 'profile-about']), SCREENS);
