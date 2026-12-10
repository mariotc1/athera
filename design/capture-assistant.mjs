/**
 * Captura «Planifica tu semana con Atlas»: las siete preguntas (con estados límite), la creación
 * animada y el resultado con la explicación y una sesión abierta.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-assistant.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'assistant-goal': ['Atlas · Objetivo', 'Atlas pregunta en un globo; la respuesta del onboarding llega marcada y Atlas explica qué hará con ella.'],
  'assistant-days': ['Atlas · Días', 'Una sola pregunta: los días que vas a entrenar. Atajos para que Atlas los reparta.'],
  'assistant-days-seven': ['Atlas · Siete días', 'Estado límite: si marcas los siete, Atlas avisa de que dejará uno de descanso.'],
  'assistant-time': ['Atlas · Tiempo', 'Una cifra grande y cinco opciones; Atlas traduce el tiempo a ejercicios por sesión.'],
  'assistant-place': ['Atlas · Dónde', 'Gimnasio, casa o sin material, en lugar de una lista de equipamiento.'],
  'assistant-focus': ['Atlas · Prioridades', 'Tocas los músculos en la figura; se encienden y Atlas confirma.'],
  'assistant-focus-full': ['Atlas · Máximo de prioridades', 'Estado límite: con tres prioridades Atlas explica por qué no admite más.'],
  'assistant-cardio': ['Atlas · Cardio', 'Días de cardio con el recomendado para tu objetivo marcado como «Ideal».'],
  'assistant-limits': ['Atlas · Molestias', 'Rodillas, zona lumbar u hombros en lugar de patrones de movimiento.'],
  'assistant-building': ['Atlas · Creando', 'Atlas monta la semana: los días se rellenan con el plan real y los pasos llevan sus cifras.'],
  'assistant-result': ['Atlas · Tu semana', 'La semana de un vistazo, el resumen y cada sesión editable en el sitio.'],
  'assistant-why': ['Atlas · Por qué así', 'Atlas explica la distribución en mensajes, a demanda.'],
};
const STALE = ['assistant-step1', 'assistant-step4', 'assistant-step7'];

const { browser, page, btn, shot, shots, onboard } = await openPhone();
await onboard('Empezar sin plan');
await btn('Con Atlas').click();
await page.waitForURL(/asistente/);
const next = () => btn('Continuar').click();
const settle = () => page.waitForTimeout(700);

await btn('Perder grasa', false).click();
await settle();
await shot('assistant-goal');
await next();
await settle();
await shot('assistant-days');
for (const d of ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']) {
  const b = page.getByRole('button', { name: d, exact: true });
  if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click();
}
await shot('assistant-days-seven');
await btn('4 días').click();
await next();
await settle();
await shot('assistant-time');
await next();
await settle();
await btn('En el gimnasio', false).click();
await shot('assistant-place');
await next();
await settle();
for (const g of ['Glúteos', 'Pecho']) await page.getByRole('button', { name: g, exact: true }).last().click();
await shot('assistant-focus');
await page.getByRole('button', { name: 'Espalda', exact: true }).last().click();
await page.getByRole('button', { name: 'Hombros', exact: true }).last().click();
await shot('assistant-focus-full');
await next();
await settle();
await shot('assistant-cardio');
await next();
await settle();
await btn('Rodillas').click();
await shot('assistant-limits');
await btn('Crear mi semana').click();
await page.waitForTimeout(1000);
await page.screenshot({ path: path.join(process.cwd(), 'design', 'screens', 'assistant-building.jpg'), type: 'jpeg', quality: 88 });
fs.copyFileSync(path.join(process.cwd(), 'design', 'screens', 'assistant-building.jpg'), path.join(process.cwd(), 'design', 'screens-full', 'assistant-building.jpg'));
shots.push('assistant-building');
await btn('Guardar mi semana').waitFor();
await shot('assistant-result');
await page.getByRole('button', { name: /¿Por qué así/ }).click();
await page.waitForTimeout(900);
await shot('assistant-why');
await browser.close();

const design = path.join(process.cwd(), 'design');
const manifestPath = path.join(design, 'screens.json');
fs.writeFileSync(manifestPath, `${JSON.stringify(JSON.parse(fs.readFileSync(manifestPath, 'utf8')).filter((s) => !STALE.includes(s.id)), null, 2)}\n`);
for (const id of STALE) for (const dir of ['screens', 'screens-full', 'screens-figma']) fs.rmSync(path.join(design, dir, `${id}.jpg`), { force: true });
updateManifest('Asistente', shots, SCREENS);
