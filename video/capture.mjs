/**
 * Graba el material de los vídeos desde la app real (servida en http://localhost:4174):
 * capturas fijas a 3× (1179 × 2556) y clips de interacción como capturas encadenadas a 3× (≈ 23 fps),
 * con la posición y el momento de cada toque para dibujarlo en el vídeo. Con las zonas seguras de un
 * iPhone (isla y barra de inicio) para que la app se coloque como en el móvil.
 *
 * Uso (desde la raíz): npx tsx video/seed.ts && node video/capture.mjs
 * Salida: video/public/footage/{stills,clips}/…
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE } from '../design/capture-lib.mjs';
import { openRecorder } from './recorder.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'public', 'footage');

const { browser, page, btn, onboard, still, clip } = await openRecorder(out);

// Usuario con plan de ejemplo y cuatro semanas de historial sintético.
await onboard('Ver un plan de ejemplo');
await page.goto(`${BASE}/perfil/datos`);
await page.getByLabel('Archivo de copia').setInputFiles(path.join(here, 'footage', 'seed-backup.json'));
await btn('Añadir a mis datos').click();
await page.waitForTimeout(1200);

// Fijas
await page.goto(`${BASE}/`);
await still('home');
await page.goto(`${BASE}/coach`);
await still('atlas');
await page.getByRole('tab', { name: /¿Cómo voy\?/ }).click();
await page.locator('button[aria-expanded]').first().click();
await still('atlas-progress');
await page.goto(`${BASE}/progreso`);
await still('body');
await page.goto(`${BASE}/progreso/ejercicios`);
await still('exercises');
await page.goto(`${BASE}/ejercicios`);
await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('press de banca con barra');
await page.locator('a[href^="/ejercicios/"]').first().click();
await still('exercise');
await page.goto(`${BASE}/historial`);
await still('history');
await page.goto(`${BASE}/semana`);
await still('week');

// Clip: Atlas va cambiando de mensaje en el inicio.
await page.goto(`${BASE}/`);
await page.waitForTimeout(1500);
// Sin scroll: la tarjeta ya se ve entera y así nada se mete bajo la barra de estado.
await clip('atlas-rotate', async () => {
  await page.waitForTimeout(16_500);
});

// Clip: empezar la sesión de hoy, apuntar una serie y descansar viendo lo siguiente.
await page.goto(`${BASE}/`);
await page.waitForTimeout(1200);
await clip('set-rest', async (tap) => {
  await page.waitForTimeout(900);
  await tap(page.getByRole('button', { name: /^Empezar/ }).first(), { pause: 500 });
  await page.waitForTimeout(1800);
  const first = page.getByRole('button', { name: 'Completar serie', exact: true }).first();
  const row = first.locator('xpath=..');
  const weight = row.getByLabel('Peso (kg)', { exact: true });
  if ((await weight.inputValue()) === '') {
    await tap(weight, { pause: 300 });
    await page.keyboard.type('32,5', { delay: 120 });
    await tap(row.getByLabel('Repeticiones', { exact: true }), { pause: 300 });
    await page.keyboard.type('9', { delay: 120 });
    await page.waitForTimeout(500);
  }
  await tap(first, { pause: 700 });
  await page.waitForTimeout(4200);
});

// Clip: completar el resto, terminar y ver las medallas.
for (let guard = 0; guard < 40; guard++) {
  const pending = page.getByRole('button', { name: 'Completar serie', exact: true });
  if ((await pending.count()) === 0) break;
  const next = pending.first();
  const row = next.locator('xpath=..');
  for (const [label, value] of [['Peso (kg)', '30'], ['Repeticiones', '10'], ['Segundos', '45']]) {
    const field = row.getByLabel(label, { exact: true });
    if ((await field.count()) && (await field.inputValue()) === '') {
      await field.click();
      await page.keyboard.type(value);
    }
  }
  await page.waitForTimeout(200);
  await next.click();
  await page.waitForTimeout(150);
}
await clip('finish', async (tap) => {
  await page.waitForTimeout(600);
  await tap(btn('Finalizar'));
  await page.waitForTimeout(900);
  await tap(btn('Guardar entrenamiento'));
  await page.waitForTimeout(4500);
  // Racha y medallas: cada celebración se cierra con su botón, como lo haría el usuario.
  for (let i = 0; i < 6; i++) {
    const dialog = page.getByRole('dialog').first();
    if (!(await dialog.count())) break;
    const cta = dialog.getByRole('button').last();
    await tap(cta, { pause: 1600 });
    await page.waitForTimeout(2600);
  }
});

// La tarjeta del entreno de pierna de ayer (duración real y el cuerpo cargado) a tamaño real.
const y = new Date(Date.now() - 86_400_000);
const yKey = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
await page.goto(`${BASE}/historial?fecha=${yKey}`);
await page.locator('a[href^="/historial/"]').first().click();
await page.getByRole('button', { name: 'Compartir este entreno' }).click();
const img = page.locator('img[alt^="Vista previa"]');
await img.waitFor();
await page.waitForTimeout(600);
const b64 = await img.evaluate(async (el) => {
  const blob = await (await fetch(el.src)).blob();
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (const x of buf) s += String.fromCharCode(x);
  return btoa(s);
});
fs.writeFileSync(path.join(out, 'stills', 'share-card.png'), Buffer.from(b64, 'base64'));
console.log('✓ still share-card');
await page.keyboard.press('Escape');

// Ilustraciones de técnica (las dos posturas) para animarlas a gran tamaño en el vídeo.
fs.mkdirSync(path.join(out, 'ill'), { recursive: true });
for (const f of ['0042-1.svg', '0042-2.svg', '0122-1.svg', '0122-2.svg'])
  fs.copyFileSync(path.join(here, '..', 'public', 'ill', f), path.join(out, 'ill', f));
fs.copyFileSync(path.join(here, '..', 'public', 'logo-dark.webp'), path.join(out, 'logo.webp'));

await browser.close();
