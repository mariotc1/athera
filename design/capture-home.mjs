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
  home: ['Inicio', 'La sesión de hoy en una sola fila: la figura con sus músculos, nombre y grupos, y un único ▶. Los ejercicios, al tocarla. Así Atlas cabe entero sin scroll.'],
  'home-week-past': ['Inicio · Semana pasada', 'La tira de la semana se desliza, sin nada a la vista que lo anuncie: los números de los días dicen qué semana es. La primera vez, un amago de deslizar lo insinúa.'],
  'home-week-next': ['Inicio · Próxima semana', 'A la derecha, lo planificado. Al volver de una sesión o de un entreno, la tira sigue en la semana que estabas viendo.'],
  'session-future': ['Sesión de otro día', 'Una sesión futura se mira, se edita o se mueve, pero no se empieza: «Podrás empezarla el lunes 28».'],
  'home-done': ['Inicio · Hecho por hoy', 'Tras entrenar: la misma fila con el check, la siguiente sesión y un + discreto para entrenar más; Atlas reconoce el trabajo.'],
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

// 3b. La tira de la semana se desliza: la pasada (con un entreno) y la siguiente.
await logYesterday(['Remo con barra', 'Jalón al pecho'], { daysAgo: 8, weight: 55 });
await page.goto(`${BASE}/`);
const strip = page.getByLabel('Semanas: desliza para ver otras');
await strip.evaluate((el) => el.scrollBy({ left: -el.clientWidth }));
await page.waitForTimeout(800);
await shot('home-week-past');
await strip.evaluate((el) => el.scrollBy({ left: el.clientWidth }));
await page.waitForTimeout(800);
await strip.evaluate((el) => el.scrollBy({ left: el.clientWidth }));
await page.waitForTimeout(800);
await shot('home-week-next');
// Un día de la semana siguiente con sesión: se mira, no se empieza; al volver, la tira sigue ahí.
await strip.locator('[aria-hidden="false"] button[aria-label*="planificado"]').first().click();
await page.waitForURL(/plan\/sesion/);
await page.waitForTimeout(400);
await shot('session-future');
await page.getByRole('button', { name: 'Volver' }).first().click();
await page.waitForURL(`${BASE}/`);
await page.waitForTimeout(500);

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
