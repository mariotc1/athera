/**
 * Captura el inicio rediseñado y el registro de entrenos pasados con datos reales
 * generados desde la propia interfaz (plan de ejemplo + entrenos registrados).
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-home.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE = process.env.ATHERA_URL ?? 'http://localhost:4174';
const design = path.join(process.cwd(), 'design');
const FLOW = 'Día a día';

const SCREENS = {
  'home-empty': ['Inicio · Sin plan', 'Primera visita sin plan: una sola acción principal para montar la semana en un minuto.'],
  home: ['Inicio', 'Fondo negro con halo volt, anillos de la semana con datos reales, la sesión de hoy y Atlas con tu referencia a superar.'],
  'home-done': ['Inicio · Hecho por hoy', 'Tras entrenar: anillos avanzados, Atlas reconoce el trabajo y la semana marca el día completado.'],
  'home-light': ['Inicio · Tema claro', 'La misma jerarquía en tema claro, con el halo de marca más suave.'],
  'log-past-sheet': ['Registrar entreno pasado', 'Para quien no usa el móvil al entrenar: día, duración y qué hiciste, en una hoja.'],
  'log-past-workout': ['Registro a posteriori', 'La pantalla de entreno en modo registro: sin cronómetro ni descansos, con la fecha del día elegido.'],
};

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 393, height: 852 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'es-ES',
  timezoneId: 'Europe/Madrid',
  colorScheme: 'dark',
});
const page = await context.newPage();
const shots = [];
async function shot(id) {
  await page.waitForTimeout(900);
  const file = path.join(design, 'screens', `${id}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  fs.copyFileSync(file, path.join(design, 'screens-full', `${id}.jpg`));
  shots.push(id);
  console.log('✓', id);
}
const btn = (name, exact = true) => page.getByRole('button', { name, exact });

async function onboard(choice) {
  await page.goto(`${BASE}/bienvenida`);
  await btn('Empezar').click();
  await btn('Saltar').click();
  await page.getByLabel('Tu nombre').fill('Mario');
  await btn('Continuar').click();
  await btn('Ganar masa muscular').click();
  await btn('Continuar').click();
  await page.getByRole('button', { name: /Entreno con regularidad/ }).click();
  await page.getByRole('radio', { name: '4 días' }).click();
  await btn('Continuar').click();
  await btn('Completar serie').click();
  await btn('Continuar').click();
  await btn(choice).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Saltar' }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
}

/** Completa todas las series pendientes con un peso y reps dados, ejercicio a ejercicio. */
async function completeAll(weight, reps) {
  await btn('Finalizar').waitFor();
  await page.waitForTimeout(400);
  for (let guard = 0; guard < 40; guard++) {
    const pending = page.getByRole('button', { name: 'Completar serie', exact: true });
    if ((await pending.count()) === 0) break;
    const next = pending.first();
    if (await next.isDisabled()) {
      // Serie vacía: el botón cuelga directamente de su fila; escribe como lo haría el usuario.
      const row = next.locator('xpath=..');
      await row.getByLabel('Peso (kg)', { exact: true }).click();
      await page.keyboard.type(String(weight));
      await row.getByLabel('Repeticiones', { exact: true }).click();
      await page.keyboard.type(String(reps));
      await page.waitForTimeout(250);
    }
    await next.click();
    await page.waitForTimeout(150);
  }
  // Detiene el temporizador de descanso para que no tape la captura.
  const stop = page.getByRole('button', { name: /Descartar descanso|Cerrar descanso|Omitir descanso/ });
  if (await stop.count()) await stop.first().click();
}

async function finish() {
  await btn('Finalizar').click();
  await btn('Guardar entrenamiento').click();
  await page.waitForURL(/resumen/);
}

// 1. Sin plan.
await onboard('Empezar sin plan');
await shot('home-empty');

/** Registra un entreno de ayer desde el inicio con los ejercicios indicados. */
async function logYesterday(exercises, { shots: capture = false } = {}) {
  await page.goto(`${BASE}/`);
  await btn('¿Entrenaste sin el móvil? Regístralo').click();
  if (capture) await shot('log-past-sheet');
  await btn('Otro entreno', false).click();
  await page.waitForURL(/entrenamiento/);
  await btn('Añadir ejercicio').first().click();
  for (const name of exercises) {
    await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill(name);
    await page.getByRole('button', { name: new RegExp(`^${name}`) }).first().click();
  }
  await page.getByRole('button', { name: /Añadir \d+ ejercicio/ }).click();
  await page.waitForTimeout(400);
  if (capture) {
    const first = page.getByRole('button', { name: 'Completar serie', exact: true }).first();
    const row = first.locator('xpath=..');
    await row.getByLabel('Peso (kg)', { exact: true }).click();
    await page.keyboard.type('60');
    await row.getByLabel('Repeticiones', { exact: true }).click();
    await page.keyboard.type('8');
    await page.waitForTimeout(250);
    await first.click();
    await shot('log-past-workout');
  }
  await completeAll(60, 8);
  await finish();
}

// 2. Registrar ayer sin el móvil (desde el inicio).
await logYesterday(['Press de banca con barra', 'Remo con barra'], { shots: true });

// 3. Perfil limpio con el plan de ejemplo y un entreno de ayer que sirve de referencia para hoy.
await page.evaluate(() => new Promise((r) => { const req = indexedDB.deleteDatabase('athera'); req.onsuccess = req.onerror = req.onblocked = () => r(null); }));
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
const light = page.getByRole('tab', { name: 'Claro' });
if (await light.count()) await light.click();
await page.goto(`${BASE}/`);
await shot('home-light');
await browser.close();

// Manifiesto: sustituye/añade estas pantallas al flujo «Día a día», delante del resto.
const manifestPath = path.join(design, 'screens.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const size = { width: 786, height: 1704 };
const fresh = shots.map((id) => ({ id, title: SCREENS[id][0], flow: FLOW, description: SCREENS[id][1], viewport: size, full: size }));
const ids = new Set(shots);
const rest = manifest.filter((s) => !ids.has(s.id));
const firstDaily = rest.findIndex((s) => s.flow === FLOW);
rest.splice(firstDaily === -1 ? rest.length : firstDaily, 0, ...fresh);
fs.writeFileSync(manifestPath, `${JSON.stringify(rest, null, 2)}\n`);
console.log(`screens.json: ${fresh.length} pantallas en «${FLOW}»`);
