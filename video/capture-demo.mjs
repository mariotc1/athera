/**
 * Material extra para la demo completa: privacidad al empezar, crear el plan con Atlas, la técnica
 * en movimiento, el cuerpo músculo a músculo, la progresión de un ejercicio y la app sin cobertura.
 *
 * Uso (desde la raíz, con la app en http://localhost:4174): node video/capture-demo.mjs
 * (después de video/seed.ts; complementa a video/capture.mjs).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE } from '../design/capture-lib.mjs';
import { openRecorder } from './recorder.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'public', 'footage');
const { browser, page, btn, onboard, still, clip } = await openRecorder(out);

// Privacidad desde la primera pantalla.
await page.goto(`${BASE}/bienvenida`);
await still('welcome');

// Un usuario nuevo crea su semana con Atlas.
await onboard('Empezar sin plan');
await page.waitForTimeout(800);
await clip('assistant', async (tap) => {
  await page.waitForTimeout(600);
  await tap(btn('Con Atlas'), { pause: 500 });
  await page.waitForURL(/asistente/);
  await page.waitForTimeout(700);
  await tap(btn('Ganar músculo', false), { pause: 500 });
  await tap(btn('Continuar'), { pause: 400 });
  await page.waitForTimeout(700);
  await tap(btn('4 días'), { pause: 400 });
  await tap(btn('Continuar'), { pause: 400 });
  await page.waitForTimeout(700);
  await tap(btn('Continuar'), { pause: 500 });
  await page.waitForTimeout(700);
  await tap(btn('En el gimnasio', false), { pause: 400 });
  await tap(btn('Continuar'), { pause: 400 });
  await page.waitForTimeout(700);
  await tap(page.getByRole('button', { name: 'Pecho', exact: true }).last(), { pause: 400 });
  await tap(page.getByRole('button', { name: 'Espalda', exact: true }).last(), { pause: 300 });
  await tap(btn('Continuar'), { pause: 400 });
  await page.waitForTimeout(700);
  await tap(btn('Continuar'), { pause: 400 });
  await page.waitForTimeout(700);
  await tap(btn('Crear mi semana'), { pause: 500 });
  await btn('Guardar mi semana').waitFor();
  await page.waitForTimeout(2200);
});
await btn('Guardar mi semana').click();
await page.waitForTimeout(1500);
await still('plan');

// Historial sintético para el resto.
await page.goto(`${BASE}/perfil/datos`);
await page.getByLabel('Archivo de copia').setInputFiles(path.join(here, 'footage', 'seed-backup.json'));
await btn('Añadir a mis datos').click();
await page.waitForTimeout(1200);
// Sin el aviso de la importación encima.
await page.goto(`${BASE}/perfil/datos`);
await page.waitForTimeout(800);
await still('data');

// Biblioteca y técnica en movimiento.
await page.goto(`${BASE}/ejercicios`);
await page.getByRole('button', { name: /^Pecho,/ }).click();
await still('library');
await page.goto(`${BASE}/ejercicios`);
await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('sentadilla con barra');
await page.locator('a[href^="/ejercicios/"]').first().click();
await page.waitForTimeout(1200);
await clip('technique', async () => {
  await page.waitForTimeout(6500);
});

// El cuerpo músculo a músculo.
await page.goto(`${BASE}/progreso`);
await page.waitForTimeout(1500);
await clip('muscle', async (tap) => {
  await page.waitForTimeout(900);
  // Sobre el músculo de una pierna (el centro del grupo cae entre las dos).
  await tap(page.locator('svg[aria-label="Vista anterior"] g[aria-label="Cuádriceps"] path').filter({ visible: true }).first(), { pause: 500 });
  await page.waitForTimeout(3500);
});
await page.keyboard.press('Escape');

// Progresión de un ejercicio.
await page.goto(`${BASE}/progreso/ejercicio/bench-press-barbell`);
await still('progression');

// Sin cobertura: el inicio lo indica y Atlas lo explica.
await page.goto(`${BASE}/`);
await page.waitForTimeout(1200);
await clip('offline', async (tap) => {
  await page.waitForTimeout(700);
  await page.context().setOffline(true);
  await page.waitForTimeout(1500);
  await tap(page.getByRole('button', { name: 'Sin conexión' }), { pause: 600 });
  await page.waitForTimeout(3800);
});
await page.context().setOffline(false);
await browser.close();
