/**
 * Captura las pantallas de «Primeros pasos» (onboarding + recorrido guiado) y
 * actualiza design/screens.json.
 *
 * Uso (con la app servida en http://localhost:4174, p. ej. `npx vite preview --port 4174`):
 *   node design/capture-onboarding.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 *
 * Mismo formato que el resto de capturas: iPhone 14 Pro (393×852 @2x), es-ES, modo oscuro.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE = process.env.ATHERA_URL ?? 'http://localhost:4174';
const root = process.cwd();
const dir = (name) => path.join(root, 'design', name);
const FLOW = 'Primeros pasos';

const SCREENS = [
  ['onboarding-welcome', 'Bienvenida', 'Atlas, el coach, presenta la promesa en una frase. Sin cuentas: los datos se quedan en el dispositivo.'],
  ['onboarding-install', 'Instálala primero', 'Según dónde se abre: vídeo en Safari, pasos en otros navegadores de iPhone, «ábrela en Safari» dentro de Instagram y similares, botón nativo o menú en Android, «ábrela en el móvil» en el ordenador.'],
  ['onboarding-value-plan', 'Demo · Qué toca hoy', 'Antes del gym: Atlas te prepara la semana y la sesión de hoy a un toque.'],
  ['onboarding-value-memory', 'Demo · Última vez', 'Durante: la sesión anterior aparece al apuntar y Atlas propone cuánto subir.'],
  ['onboarding-value-body-locked', 'Demo · Tu cuerpo (toca)', 'Después: la demo jugable. «Siguiente» queda bloqueado hasta que tocas un músculo; un pulso indica dónde.'],
  ['onboarding-value-body', 'Demo · Tu cuerpo', 'Al tocar, su nivel de carga y cuándo estará listo; ya se puede seguir.'],
  ['onboarding-value-habit', 'Demo · Volver cada semana', 'La semana entera: anillos y una medalla que se gira con el dedo.'],
  ['onboarding-name', 'Nombre, pesos y figura', 'Lo único que se pregunta: tu nombre, en qué unidad apuntas los pesos del gym y tu figura para el mapa muscular.'],
  ['onboarding-ready', '¿Cómo empezamos?', 'Crear la semana con Atlas (que pregunta objetivos, nivel y días una sola vez), ver un ejemplo o empezar sin plan.'],
  ['tour-intro', 'Recorrido · Empieza', 'Atlas avisa: lo justo en 30 segundos.'],
  ['tour-today', 'Recorrido · Hoy', 'El foco late sobre la sesión de hoy; cada paso lleva su número y su icono.'],
  ['tour-week', 'Recorrido · Semana y logros', 'Los anillos y la próxima medalla.'],
  ['tour-progress', 'Recorrido · Progreso', 'El recorrido abre Progreso de verdad y señala la figura.'],
  ['tour-profile', 'Recorrido · Perfil', 'Abre Perfil y señala racha, entrenos y medallas.'],
  ['tour-end', 'Recorrido · A entrenar', 'De vuelta en el inicio, Atlas anima a empezar.'],
];
const meta = new Map(SCREENS.map(([id, title, description]) => [id, { title, description }]));

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const browser = await chromium.launch();
const context = await browser.newContext({
  userAgent: IPHONE_UA,
  viewport: { width: 393, height: 852 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'es-ES',
  timezoneId: 'Europe/Madrid',
  colorScheme: 'dark',
});
const page = await context.newPage();
const settle = () => page.waitForTimeout(700);
const shots = [];

async function shot(id) {
  await settle();
  const file = path.join(dir('screens'), `${id}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  fs.copyFileSync(file, path.join(dir('screens-full'), `${id}.jpg`));
  shots.push(id);
  console.log('✓', id);
}

const click = (name) => page.getByRole('button', { name, exact: true }).click();

await page.goto(`${BASE}/bienvenida`);
await shot('onboarding-welcome');
await click('Empezar');
await page.waitForTimeout(2200);
await shot('onboarding-install');
await click('Seguir en Safari por ahora');
await shot('onboarding-value-plan');
await click('Siguiente');
await shot('onboarding-value-memory');
await click('Siguiente');
await shot('onboarding-value-body-locked');
await page.getByRole('group', { name: /Figura de ejemplo/ }).getByRole('button', { name: 'Pectoral' }).first().dispatchEvent('click');
await shot('onboarding-value-body');
await click('Siguiente');
await page.waitForTimeout(1600);
await shot('onboarding-value-habit');
await click('Me interesa');
await page.getByLabel('Tu nombre').fill('Mario');
await page.getByLabel('Tu nombre').blur();
await shot('onboarding-name');
await click('Continuar');
await shot('onboarding-ready');
await click('Empezar sin plan');
const tour = page.getByRole('dialog');
await tour.waitFor();
await shot('tour-intro');
const nextStep = async () => {
  await tour.getByRole('button', { name: 'Siguiente' }).click();
  await page.waitForTimeout(900);
};
await nextStep();
await shot('tour-today');
await nextStep();
await shot('tour-week');
await nextStep();
await nextStep();
await nextStep();
await shot('tour-progress');
await nextStep();
await nextStep();
await shot('tour-profile');
await nextStep();
await shot('tour-end');
await browser.close();

// Sustituye las pantallas de «Primeros pasos» en el manifiesto, manteniendo el resto.
const manifestPath = dir('screens.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const size = { width: 786, height: 1704 };
const fresh = shots.map((id) => ({ id, ...meta.get(id), flow: FLOW, viewport: size, full: size }));
const removed = manifest.filter((s) => s.flow === FLOW && !shots.includes(s.id)).map((s) => s.id);
for (const id of removed) {
  for (const folder of ['screens', 'screens-full', 'screens-figma']) fs.rmSync(path.join(dir(folder), `${id}.jpg`), { force: true });
}
const next = [...fresh, ...manifest.filter((s) => s.flow !== FLOW)];
fs.writeFileSync(manifestPath, `${JSON.stringify(next, null, 2)}\n`);
console.log(`screens.json: ${fresh.length} pantallas en «${FLOW}»${removed.length ? `, retiradas: ${removed.join(', ')}` : ''}`);
