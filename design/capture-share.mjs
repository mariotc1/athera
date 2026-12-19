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
  'share-workout': ['Compartir · Entreno', 'Vista previa de la historia (1080 × 1920): qué es de un vistazo, músculos por carga, repeticiones, tiempo y series. Se comparte con la hoja nativa y el enlace a la app.'],
  'share-photogym': ['Compartir · Photo Gym', 'Sticker transparente en alta resolución para poner encima de tu foto del gimnasio: aquí, «Cuerpo», con cómo quedó cada músculo. Dos tarjetas para elegir formato, seis plantillas y vista previa sobre foto oscura o clara.'],
  'share-photogym-rings': ['Compartir · Photo Gym anillos', 'Los anillos de la semana en horizontal, con las cifras del entreno a la derecha. PNG transparente, descarga o compartir por plantilla.'],
  'share-week': ['Compartir · Semana', 'Desde el final del resumen semanal: días entrenados frente a tu objetivo, músculos de la semana, horas en el gym y medallas o récords.'],
  'share-month': ['Compartir · Mes', 'Desde el final del historial: el calendario del mes encendido, horas en el gym, series y medallas.'],
};

const { browser, page, shots, shot, onboard, logYesterday } = await openPhone();
await onboard('Ver un plan de ejemplo');
await logYesterday(['Sentadilla con barra', 'Prensa de piernas', 'Press de banca con barra'], { daysAgo: 3, weight: 60 });
await logYesterday(['Press de banca con barra', 'Press militar con barra', 'Remo con barra'], { daysAgo: 2, weight: 50 });
await logYesterday(['Sentadilla con barra', 'Peso muerto rumano', 'Remo con barra'], { weight: 70 });

async function save(name, alt = 'Vista previa') {
  const img = page.locator(`img[alt^="${alt}"]`);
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
await page.getByRole('button', { name: 'Compartir este entreno' }).click();
await save('workout');
await shot('share-workout');
// Photo Gym: cada plantilla, transparente, para poner encima de una foto.
await page.getByRole('radio', { name: /Photo Gym/ }).click();
for (const [label, id] of [['Cuerpo', 'body'], ['Horizontal', 'horizontal'], ['Anillos', 'rings-row'], ['Anillos ↕', 'rings'], ['Compacta', 'compact'], ['Minimal', 'minimal']]) {
  await page.getByRole('radiogroup', { name: 'Plantilla' }).getByRole('radio', { name: label, exact: true }).click();
  await page.waitForTimeout(900);
  await save(`photogym-${id}`, 'Photo Gym');
  if (id === 'body') await shot('share-photogym');
  if (id === 'rings-row') await shot('share-photogym-rings');
}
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
