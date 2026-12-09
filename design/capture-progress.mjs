/**
 * Captura Progreso: Cuerpo (figura girable con el estado de cada músculo), Ejercicios (mejor
 * peso por grupo) e Historial (mes del calendario), más el entreno activo con sugerencias.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-progress.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'progress-empty': ['Progreso · Cuerpo sin datos', 'La figura ya se puede girar y tocar; Atlas explica qué aparecerá al registrar.'],
  'progress-body': ['Progreso · Cuerpo', 'Figura girable con el dedo: rojo recién entrenado, ámbar recuperando, volt listo. Debajo, cuánto le falta a cada músculo.'],
  'progress-body-back': ['Progreso · Cuerpo de espaldas', 'Misma figura girada: la cara posterior con su estado.'],
  'progress-body-detail': ['Progreso · Detalle de músculo', 'En lenguaje claro: hace cuánto lo entrenaste, cuánto suele necesitar y cuándo estará listo.'],
  progress: ['Progreso · Ejercicios', 'Tus ejercicios por grupo muscular con tu mejor peso real, la última vez y si subes o bajas.'],
  'history-detail': ['Historial · Detalle', 'Cifras del entreno en una fila, sensaciones en chips y cada ejercicio con su mejor serie y sus series compactas.'],
  history: ['Progreso · Historial', 'El mes del calendario manda: resumen del mes y sus entrenos; filtros en una hoja.'],
  'home-start-sheet': ['Empezar · ¿Qué entrenas hoy?', 'Cada grupo dice si está listo o cuándo lo estará y abre el buscador ya filtrado; libre, cardio y registrar debajo.'],
  'active-picker': ['Entreno · Buscador filtrado', 'Al elegir un grupo, el buscador se abre solo con ese grupo activo.'],
  'finish-sheet': ['Entreno · Terminar', 'Repaso de lo hecho, aviso de series pendientes y una sola pregunta útil: cómo acabas. Atlas dice qué hará con la respuesta.'],
  'active-empty': ['Entreno libre · Vacío', 'Atlas pregunta qué toca y enseña qué grupos están listos y cuáles descansan antes de elegir.'],
  'active-rest': ['Entreno · Descanso', 'Cuenta atrás en anillo, ajustes de ±15 s y pausa; la cabecera muestra un segmento por ejercicio.'],
  'workout-summary': ['Entreno · Resumen', 'Atlas celebra con datos: récords o comparación con la sesión anterior, cifras en una fila y el objetivo de la próxima vez.'],
  'active-sets': ['Entreno · Sugerencias', 'Las series empiezan vacías con lo de la última vez en gris: tocar ✓ lo aplica, escribir lo sustituye.'],
};
const STALE = ['progress-detail', 'progress-exercises', 'progress-anatomy'];

const { browser, page, shots, btn, shot, onboard, logYesterday } = await openPhone();
await onboard('Empezar sin plan');
await page.goto(`${BASE}/progreso`);
await shot('progress-empty');

await logYesterday(['Press de banca con barra', 'Sentadilla con barra'], { daysAgo: 4, weight: 50 });
await logYesterday(['Press de banca con barra', 'Remo con barra', 'Curl con barra'], { weight: 62.5 });

await page.goto(`${BASE}/progreso`);
await shot('progress-body');
await page.getByRole('button', { name: /^Girar/ }).click();
await shot('progress-body-back');
await page.getByRole('button', { name: /^Girar/ }).click();
await page.locator('section[aria-label="Recuperándose"] button').first().click();
await shot('progress-body-detail');
await page.keyboard.press('Escape');
await page.getByRole('link', { name: 'Ejercicios' }).click();
await page.waitForURL(/ejercicios/);
await shot('progress');
await page.getByRole('link', { name: 'Historial', exact: true }).click();
await page.waitForURL(/historial/);
await shot('history');
await page.locator('a[href^="/historial/"]').first().click();
await page.waitForURL(/historial\/.+/);
await shot('history-detail');

// Empezar desde la hoja: el grupo muestra si está listo y abre el buscador filtrado.
await page.goto(`${BASE}/`);
await btn('o empieza un entreno libre').click();
await shot('home-start-sheet');
await page.getByRole('button', { name: /^Entrenar Pecho/ }).click();
await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).waitFor();
await shot('active-picker');
await page.keyboard.press('Escape');

// Entreno libre vacío: Atlas y el estado del cuerpo.
await shot('active-empty');
await btn('Añadir ejercicio').first().click();
await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('Press de banca con barra');
await page.getByRole('button', { name: /^Press de banca con barra/ }).first().click();
await page.getByRole('button', { name: /Añadir 1 ejercicio/ }).click();
await page.waitForTimeout(300);
await btn('Completar serie').first().click();
await btn('Saltar descanso').click();
await shot('active-sets');
await btn('Completar serie').first().click();
await page.waitForTimeout(2500);
await shot('active-rest');
await btn('Saltar descanso').click();
await btn('Finalizar').click();
await page.getByRole('radio', { name: '2 Cansado' }).click();
await shot('finish-sheet');
await btn('Guardar entrenamiento').click();
await page.waitForURL(/resumen/);
await shot('workout-summary');
await browser.close();

const design = path.join(process.cwd(), 'design');
const manifestPath = path.join(design, 'screens.json');
fs.writeFileSync(manifestPath, `${JSON.stringify(JSON.parse(fs.readFileSync(manifestPath, 'utf8')).filter((s) => !STALE.includes(s.id)), null, 2)}\n`);
for (const id of STALE) for (const dir of ['screens', 'screens-full', 'screens-figma']) fs.rmSync(path.join(design, dir, `${id}.jpg`), { force: true });

const TRAIN = ['home-start-sheet', 'active-picker', 'active-empty', 'active-sets', 'active-rest', 'finish-sheet', 'workout-summary'];
updateManifest('Progreso', shots.filter((id) => !TRAIN.includes(id)), SCREENS);
updateManifest('Entrenar', TRAIN, SCREENS);
