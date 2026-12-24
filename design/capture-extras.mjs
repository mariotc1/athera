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
  'profile-measurements': ['Tu cuerpo', 'Sin scroll. Atlas cruza peso, % de grasa (masa magra estimada), cintura y perímetros por zona con tus series reales: aquí detecta que el tren superior crece, el muslo baja y apenas entrenas pierna, y propone cómo corregirlo. Debajo, tus medidas y «Nueva medición» a mano.'],
  'profile-measure-detail': ['Tu cuerpo · Una medida', 'Al tocar una casilla: valor, cambio, evolución y cada registro (con borrar), en una hoja.'],
  'profile-measurement-sheet': ['Nueva medición', 'Todas tus medidas en filas con la última en gris como referencia: rellenas solo lo que mediste y se guarda de una vez. Al tocar una fila te dice cómo medirla; al escribir, cuánto cambió.'],
  'profile-body': ['Perfil · Tu cuerpo', 'Tus tres medidas principales con su cambio y su mini tendencia, el veredicto de Atlas en una línea y «Medir» a un toque.'],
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

// Tu cuerpo: el gymbro que se salta pierna. Objetivo ganar músculo, entrenos de tren superior y
// medidas donde suben peso, brazo y pecho mientras el muslo baja: Atlas lo cruza y lo dice.
await logYesterday(['Press militar con barra', 'Remo con barra', 'Curl con barra'], { daysAgo: 2 });
await page.goto(`${BASE}/perfil/ajustes`);
await page.getByRole('button', { name: /Mario/ }).first().click();
const gain = page.getByRole('dialog').getByRole('button', { name: 'Ganar masa muscular' });
if ((await gain.getAttribute('aria-pressed')) !== 'true') await gain.click();
await page.keyboard.press('Escape');
await page.goto(`${BASE}/perfil/medidas`);
const SESSIONS = [
  ['2026-11-01', { 'Peso corporal (kg)': '75', 'Brazo (cm)': '36', 'Muslo (cm)': '58', 'Pecho (cm)': '100', 'Cintura (cm)': '81' }],
  ['2026-11-22', { 'Peso corporal (kg)': '75,6', 'Brazo (cm)': '36,8', 'Muslo (cm)': '56,5' }],
  [null, { 'Peso corporal (kg)': '76,2', 'Brazo (cm)': '37,5', 'Muslo (cm)': '54,7', 'Pecho (cm)': '101,5', 'Cintura (cm)': '81' }],
];
for (const [date, values] of SESSIONS) {
  await page.getByRole('button', { name: /^(Medirme|Nueva medición)$/ }).first().click();
  const sheet = page.getByRole('dialog');
  if (date) {
    await sheet.getByRole('button', { name: 'Otro día' }).click();
    await sheet.getByLabel('Fecha').fill(date);
  }
  for (const [label, value] of Object.entries(values)) await sheet.getByLabel(label, { exact: true }).fill(value);
  if (!date) {
    await sheet.getByLabel('Grasa corporal (%)', { exact: true }).focus();
    await shot('profile-measurement-sheet');
  }
  await sheet.getByRole('button', { name: /^Guardar/ }).click();
  await page.waitForTimeout(600);
}
await page.waitForTimeout(1500);
await shot('profile-measurements');
await page.getByRole('button', { name: /^Muslo/ }).click();
await shot('profile-measure-detail');
await page.keyboard.press('Escape');
await page.goto(`${BASE}/perfil`);
await shot('profile-body');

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
updateManifest('Perfil', flow(['profile-measurements', 'profile-measure-detail', 'profile-measurement-sheet', 'profile-body', 'profile-data', 'profile-install-guide', 'profile-about']), SCREENS);
