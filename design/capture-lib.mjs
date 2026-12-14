/**
 * Utilidades compartidas por los scripts de captura: navegador iPhone 14 Pro
 * (393×852 @2x, es-ES, modo oscuro), pasos habituales y actualización de screens.json.
 * Requiere la app servida en ATHERA_URL (por defecto http://localhost:4174).
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

export const BASE = process.env.ATHERA_URL ?? 'http://localhost:4174';
const design = path.join(process.cwd(), 'design');

export async function openPhone({ userAgent } = {}) {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
    colorScheme: 'dark',
    ...(userAgent ? { userAgent } : {}),
  });
  const page = await context.newPage();
  const shots = [];
  const btn = (name, exact = true) => page.getByRole('button', { name, exact });

  async function shot(id) {
    await page.waitForTimeout(900);
    const file = path.join(design, 'screens', `${id}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
    fs.copyFileSync(file, path.join(design, 'screens-full', `${id}.jpg`));
    shots.push(id);
    console.log('✓', id);
  }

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
      // El botón cuelga directamente de su fila. Las series vacías se escriben como lo haría el
      // usuario (si no, se completarían con la sugerencia de la última vez).
      const row = next.locator('xpath=..');
      if ((await row.getByLabel('Peso (kg)', { exact: true }).inputValue()) === '') {
        await row.getByLabel('Peso (kg)', { exact: true }).click();
        await page.keyboard.type(String(weight));
        await row.getByLabel('Repeticiones', { exact: true }).click();
        await page.keyboard.type(String(reps));
        await page.waitForTimeout(250);
      }
      await next.click();
      await page.waitForTimeout(150);
    }
  }

  async function finish() {
    await btn('Finalizar').click();
    await btn('Guardar entrenamiento').click();
    await page.waitForURL(/resumen/);
  }

  /** Registra un entreno de ayer desde el inicio. `onReady` permite capturar a mitad del registro. */
  async function logYesterday(exercises, { onSheet, onFirstSet, daysAgo = 1, weight = 60 } = {}) {
    await page.goto(`${BASE}/`);
    await btn('¿Entrenaste sin el móvil? Regístralo').click();
    await page.getByRole('radiogroup', { name: 'Día del entreno' }).getByRole('radio').nth(daysAgo).click();
    if (onSheet) await onSheet();
    await btn('Otro entreno', false).click();
    await page.waitForURL(/entrenamiento/);
    await btn('Añadir ejercicio').first().click();
    for (const name of exercises) {
      await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill(name);
      await page.getByRole('button', { name: new RegExp(`^${name}`) }).first().click();
    }
    await page.getByRole('button', { name: /Añadir \d+ ejercicio/ }).click();
    await page.waitForTimeout(400);
    if (onFirstSet) {
      const first = page.getByRole('button', { name: 'Completar serie', exact: true }).first();
      const row = first.locator('xpath=..');
      await row.getByLabel('Peso (kg)', { exact: true }).click();
      await page.keyboard.type('60');
      await row.getByLabel('Repeticiones', { exact: true }).click();
      await page.keyboard.type('8');
      await page.waitForTimeout(250);
      await first.click();
      await onFirstSet();
    }
    await completeAll(weight, 8);
    await finish();
  }

  async function resetData() {
    await page.evaluate(
      () =>
        new Promise((r) => {
          const req = indexedDB.deleteDatabase('athera');
          req.onsuccess = req.onerror = req.onblocked = () => r(null);
        }),
    );
  }

  return { browser, page, shots, btn, shot, onboard, completeAll, finish, logYesterday, resetData };
}

/**
 * Sustituye o añade las capturas en screens.json dentro de `flow`, delante de las pantallas
 * que ya tenía ese flujo. `meta` es { id: [título, descripción] }.
 */
export function updateManifest(flow, shots, meta) {
  const manifestPath = path.join(design, 'screens.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const size = { width: 786, height: 1704 };
  const fresh = shots.map((id) => ({ id, title: meta[id][0], flow, description: meta[id][1], viewport: size, full: size }));
  const ids = new Set(shots);
  const rest = manifest.filter((s) => !ids.has(s.id));
  const first = rest.findIndex((s) => s.flow === flow);
  rest.splice(first === -1 ? rest.length : first, 0, ...fresh);
  fs.writeFileSync(manifestPath, `${JSON.stringify(rest, null, 2)}\n`);
  console.log(`screens.json: ${fresh.length} pantallas en «${flow}»`);
}
