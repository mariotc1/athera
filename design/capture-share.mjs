/**
 * Captura las tarjetas para compartir: la hoja con la vista previa y cada imagen a tamaño real
 * (1080 × 1920) en design/share-cards/.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-share.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'share-cards');
fs.mkdirSync(out, { recursive: true });

const SCREENS = {
  'share-workout': ['Compartir · Entreno', 'Vista previa de la historia (1080 × 1920): músculos trabajados, tiempo, series y volumen. Se comparte con la hoja nativa (Instagram, WhatsApp…).'],
  'share-week': ['Compartir · Semana', 'Desde el resumen semanal: días entrenados, músculos de la semana, horas en el gym y medallas o récords.'],
  'share-month': ['Compartir · Mes', 'Desde el historial: el calendario del mes encendido, horas, días activos, volumen y racha.'],
};

const { browser, page, shots, shot, onboard, logYesterday } = await openPhone();
await onboard('Ver un plan de ejemplo');
await logYesterday(['Sentadilla con barra', 'Prensa de piernas', 'Press de banca con barra'], { daysAgo: 3, weight: 60 });
await logYesterday(['Press de banca con barra', 'Press militar con barra', 'Remo con barra'], { daysAgo: 2, weight: 50 });
await logYesterday(['Sentadilla con barra', 'Peso muerto rumano', 'Remo con barra'], { weight: 70 });

async function save(name) {
  const img = page.locator('img[alt^="Vista previa"]');
  await img.waitFor();
  await page.waitForTimeout(300);
  const b64 = await img.evaluate(async (el) => {
    const blob = await (await fetch(el.src)).blob();
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (const x of buf) s += String.fromCharCode(x);
    return btoa(s);
  });
  fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(b64, 'base64'));
}

await page.goto(`${BASE}/historial`);
await page.locator('a[href^="/historial/"]').first().click();
await page.getByRole('button', { name: 'Compartir entreno' }).click();
await save('workout');
await shot('share-workout');
await page.keyboard.press('Escape');

await page.goto(`${BASE}/semana`);
await page.getByRole('button', { name: 'Compartir mi semana' }).click();
await save('week');
await shot('share-week');
await page.keyboard.press('Escape');

await page.goto(`${BASE}/historial`);
await page.getByRole('button', { name: /^Compartir mi / }).click();
await save('month');
await shot('share-month');
await browser.close();

updateManifest('Compartir', shots, SCREENS);
