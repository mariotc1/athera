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
  ['onboarding-value-plan', 'Valor · Qué toca hoy', 'Dolor «no sé qué hacer en el gym» → plan semanal con la sesión de hoy a un toque.'],
  ['onboarding-value-memory', 'Valor · Última vez', 'Dolor «¿cuánto levanté?» → la sesión anterior aparece al apuntar.'],
  ['onboarding-value-progress', 'Valor · Progreso', 'Dolor «no sé si avanzo» → récords y fuerza con datos reales.'],
  ['onboarding-name', 'Nombre y unidades', 'Pregunta conversacional de Atlas. Una sola decisión por pantalla.'],
  ['onboarding-goal', 'Objetivos', 'Tarjetas grandes multiselección. Alimentan el asistente y el coach.'],
  ['onboarding-level', 'Experiencia', 'Respuesta única que avanza sola: ajusta volumen y descansos.'],
  ['onboarding-week', 'Semana ideal', 'Días por semana y duración: prellenan el asistente de planificación.'],
  ['onboarding-try', 'Pruébalo', 'Simulación interactiva: el usuario apunta su primera serie antes de empezar.'],
  ['onboarding-try-done', 'Serie apuntada', 'Momento «ajá»: serie guardada y descanso en marcha en dos toques.'],
  ['onboarding-ready', 'Todo listo', 'Resumen de respuestas y una acción principal clara: crear mi plan.'],
  ['tour-today', 'Recorrido · Hoy', 'Primera visita al inicio: Atlas señala la sesión de hoy.'],
  ['tour-coach', 'Recorrido · Coach', 'El recorrido explica cada pestaña sobre la app real.'],
];
const meta = new Map(SCREENS.map(([id, title, description]) => [id, { title, description }]));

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
await shot('onboarding-value-plan');
await click('Siguiente');
await shot('onboarding-value-memory');
await click('Siguiente');
await shot('onboarding-value-progress');
await click('Me interesa');
await page.getByLabel('Tu nombre').fill('Mario');
await page.getByLabel('Tu nombre').blur();
await shot('onboarding-name');
await click('Continuar');
await click('Ganar masa muscular');
await click('Ganar fuerza');
await shot('onboarding-goal');
await click('Continuar');
await shot('onboarding-level');
await page.getByRole('button', { name: /Entreno con regularidad/ }).click();
await page.getByRole('radio', { name: '4 días' }).click();
await shot('onboarding-week');
await click('Continuar');
await shot('onboarding-try');
await click('Completar serie');
await page.waitForTimeout(1500);
await shot('onboarding-try-done');
await click('Continuar');
await shot('onboarding-ready');
await click('Empezar sin plan');
await page.getByRole('dialog').waitFor();
await shot('tour-today');
for (let i = 0; i < 3; i++) {
  await page.getByRole('dialog').getByRole('button', { name: 'Siguiente' }).click();
  await settle();
}
await shot('tour-coach');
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
