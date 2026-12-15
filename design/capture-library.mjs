/**
 * Captura los ejercicios: biblioteca por músculo, grupo con filtro de equipo, búsqueda,
 * ficha con historial y el formulario simplificado de ejercicio propio.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-library.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  library: ['Ejercicios · Por músculo', 'Recientes con tu última marca y una cuadrícula de grupos con su silueta: sin filas de filtros.'],
  'library-group': ['Ejercicios · Grupo', 'Al tocar un grupo: miniatura anatómica en cada ejercicio, equipo y tu última serie; el equipamiento como segundo filtro.'],
  'library-search': ['Ejercicios · Búsqueda', 'La búsqueda recorre toda la biblioteca y muestra músculo, equipo y tu última marca.'],
  'exercise-detail': ['Ejercicio · Ficha', 'La técnica primero y sin desplegar: pasos, consejos y errores en pestañas. Debajo, los músculos en una línea y tu historial (última, mejor y próxima).'],
  'library-form': ['Ejercicio · Nuevo', 'Cuatro decisiones: nombre, qué trabaja, equipo y cómo se apunta. Lo demás en «Más detalles».'],
};
const STALE = ['library-filters'];

const { browser, page, btn, shot, shots, onboard, logYesterday } = await openPhone();
await onboard('Empezar sin plan');
await logYesterday(['Press de banca con barra', 'Remo con barra', 'Sentadilla con barra'], { weight: 60 });

await page.goto(`${BASE}/ejercicios`);
await shot('library');
await page.getByRole('button', { name: /^Pecho,/ }).click();
await shot('library-group');
await page.getByRole('button', { name: 'Volver a todos los grupos' }).click();
await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).click();
await page.keyboard.type('remo');
await shot('library-search');
await page.getByRole('link', { name: /^Remo con barra/ }).first().click();
await page.waitForURL(/ejercicios\/.+/);
await shot('exercise-detail');
await page.goto(`${BASE}/ejercicios`);
await btn('Crear').click();
await page.getByLabel('Nombre').fill('Remo en T');
await btn('Espalda').click();
await btn('Barra').click();
await shot('library-form');
await browser.close();

import fs from 'node:fs';
import path from 'node:path';
const design = path.join(process.cwd(), 'design');
const manifestPath = path.join(design, 'screens.json');
fs.writeFileSync(manifestPath, `${JSON.stringify(JSON.parse(fs.readFileSync(manifestPath, 'utf8')).filter((s) => !STALE.includes(s.id)), null, 2)}\n`);
for (const id of STALE) for (const dir of ['screens', 'screens-full', 'screens-figma']) fs.rmSync(path.join(design, dir, `${id}.jpg`), { force: true });
updateManifest('Biblioteca', shots, SCREENS);
