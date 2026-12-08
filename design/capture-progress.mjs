/**
 * Captura Progreso: resumen, cuerpo (mapa muscular) e historial como tres vistas de la misma
 * pestaña, más el entreno activo con las sugerencias de la última vez.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-progress.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'progress-empty': ['Progreso · Sin datos', 'Atlas explica qué aparecerá aquí y lleva a la acción: nada de cifras inventadas.'],
  progress: ['Progreso · Resumen', 'Una cifra protagonista con su variación real; volumen, sesiones, series y tiempo se eligen tocando su casilla y la gráfica semanal cambia con ellos.'],
  'progress-body': ['Progreso · Cuerpo', 'El mapa muscular a un toque: calor por series efectivas y ranking de músculos trabajados.'],
  'progress-body-detail': ['Progreso · Detalle de músculo', 'Hoja con último entreno, sesiones, series, intervalo orientativo y ejercicios recientes.'],
  history: ['Progreso · Historial', 'Calendario con intensidad, el día elegido y la lista de entrenos; los filtros esperan en una hoja.'],
  'active-sets': ['Entreno · Sugerencias', 'Las series empiezan vacías con lo de la última vez en gris: tocar ✓ lo aplica, escribir lo sustituye.'],
};
const STALE = ['progress-detail', 'progress-exercises', 'progress-anatomy'];

const { browser, page, shots, btn, shot, onboard, logYesterday } = await openPhone();
await onboard('Empezar sin plan');
await page.goto(`${BASE}/progreso`);
await shot('progress-empty');

// Periodo anterior (hace 12 días, más ligero) y periodo actual (ayer, más pesado).
await logYesterday(['Press de banca con barra', 'Sentadilla con barra'], { daysAgo: 12, weight: 50 });
await logYesterday(['Press de banca con barra', 'Sentadilla con barra', 'Remo con barra'], { weight: 62.5 });

await page.goto(`${BASE}/progreso`);
await shot('progress');
await page.getByRole('tab', { name: 'Cuerpo' }).click();
await page.waitForURL(/anatomia/);
await page.getByRole('tab', { name: '30 días' }).click();
await shot('progress-body');
await page.getByRole('button', { name: /^Cuádriceps \d/ }).click();
await shot('progress-body-detail');
await page.keyboard.press('Escape');
await page.getByRole('tab', { name: 'Historial' }).click();
await page.waitForURL(/historial/);
await shot('history');

// Entreno nuevo con un ejercicio ya hecho: las series muestran la sugerencia.
await page.goto(`${BASE}/entrenamiento?libre=1`);
await btn('Añadir ejercicio').first().click();
await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('Press de banca con barra');
await page.getByRole('button', { name: /^Press de banca con barra/ }).first().click();
await page.getByRole('button', { name: /Añadir 1 ejercicio/ }).click();
await page.waitForTimeout(300);
await btn('Completar serie').first().click();
await btn('Saltar descanso').click();
await shot('active-sets');
await browser.close();

const design = path.join(process.cwd(), 'design');
const manifestPath = path.join(design, 'screens.json');
fs.writeFileSync(manifestPath, `${JSON.stringify(JSON.parse(fs.readFileSync(manifestPath, 'utf8')).filter((s) => !STALE.includes(s.id)), null, 2)}\n`);
for (const id of STALE) for (const dir of ['screens', 'screens-full', 'screens-figma']) fs.rmSync(path.join(design, dir, `${id}.jpg`), { force: true });

updateManifest('Progreso', shots.filter((id) => id !== 'active-sets'), SCREENS);
updateManifest('Entrenar', ['active-sets'], SCREENS);
