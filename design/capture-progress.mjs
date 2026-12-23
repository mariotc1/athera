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
  'progress-empty': ['Progreso · Cuerpo sin datos', 'Delante y detrás a la vez, ya tocables; Atlas explica qué aparecerá al registrar.'],
  'progress-body': ['Progreso · Cuerpo', 'Figura que se gira con el dedo (al entrar da un giro de muestra), coloreada por carga real: muy cargado, cargado, casi listo y listo, con cuántos hay de cada. Debajo, lo que se recupera con su barra y las horas que faltan.'],
  'progress-body-turning': ['Progreso · Girando', 'La figura a mitad de giro, siguiendo el dedo.'],
  'progress-body-female': ['Progreso · Figura femenina', 'La misma vista con la figura femenina, elegida en el inicio o en Ajustes.'],
  'progress-body-detail': ['Progreso · Detalle de músculo', 'Cuánto lleva recuperado y cuándo estará listo; qué sesión lo cargó, con qué ejercicios y si fue principal o secundario; y su volumen de 7 días frente al rango habitual.'],
  progress: ['Progreso · Ejercicios', 'Arriba, lo que más ha subido con su curva; chips por grupo (Recientes por defecto) y una lupa. Cada fila: icono de tendencia (sube, igual o baja), nombre en dos líneas si hace falta, la última vez y el cambio en grande.'],
  'history-detail': ['Historial · Detalle', 'Cifras del entreno en una fila, sensaciones en chips y cada ejercicio con su mejor serie y sus series compactas.'],
  history: ['Progreso · Historial', 'Sin ruido: el mes una vez, dos cifras (entrenos del mes y del año), el calendario con los días entrenados encendidos y, al tocar un día, su entreno. Abre en el último día entrenado.'],
  'home-start-sheet': ['Empezar · ¿Qué entrenas hoy?', 'Cada grupo dice si está listo o cuándo lo estará y abre el buscador ya filtrado; libre, cardio y registrar debajo.'],
  'active-picker': ['Entreno · Buscador filtrado', 'Al elegir un grupo, el buscador se abre solo con ese grupo activo. Cada ejercicio lleva su (i) de técnica.'],
  'active-picker-technique': ['Entreno · Técnica sin salir', 'La (i) abre la técnica en una hoja: músculos en miniatura y pasos, consejos y errores en pestañas.'],
  'finish-sheet': ['Entreno · Terminar', 'Repaso de lo hecho, aviso de series pendientes y una sola pregunta útil: cómo acabas. Atlas dice qué hará con la respuesta.'],
  'active-empty': ['Entreno libre · Vacío', 'Atlas pregunta qué toca y enseña qué grupos están listos y cuáles descansan antes de elegir.'],
  'active-menu': ['Entreno · Opciones del ejercicio', 'Tres acciones a un toque (técnica, ordenar arrastrando y quitar), el descanso con − / + y una nota de una línea.'],
  'active-abandon': ['Entreno · Salir', 'La ✕ junto a Finalizar: Atlas explica qué pasa según lo que llevas; con series hechas propone guardarlas antes que perderlas.'],
  'active-rest': ['Entreno · Descanso', 'Cuenta atrás en anillo, ±15 s y pausa. Encima, lo que viene: el siguiente ejercicio en movimiento, la serie que toca y su peso.'],
  'workout-summary': ['Entreno · Resumen', 'Atlas celebra con datos: récords o comparación con la sesión anterior, cifras en una fila y el objetivo de la próxima vez.'],
  'active-sets': ['Entreno · Sugerencias', 'Las series empiezan vacías con lo de la última vez en gris: tocar ✓ lo aplica, escribir lo sustituye. El ✓ late si escribes y no lo marcas; la primera vez, Atlas lo explica. Desliza una serie a la izquierda para borrarla.'],
};
const STALE = ['progress-detail', 'progress-exercises', 'progress-anatomy', 'progress-body-back'];

const { browser, page, shots, btn, shot, onboard, logYesterday } = await openPhone();
await onboard('Empezar sin plan');
await page.goto(`${BASE}/progreso`);
await shot('progress-empty');

await logYesterday(['Press de banca con barra', 'Sentadilla con barra'], { daysAgo: 4, weight: 50 });
await logYesterday(['Press de banca con barra', 'Remo con barra', 'Remo en máquina', 'Jalón al pecho', 'Remo sentado en polea', 'Curl con barra'], { weight: 62.5 });

await page.goto(`${BASE}/progreso`);
await shot('progress-body');
{
  const box = await page.locator('section[aria-label="Tu cuerpo hoy"] .touch-pan-y').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 95, box.y + box.height / 2, { steps: 10 });
  await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(process.cwd(), 'design', 'screens', 'progress-body-turning.jpg'), type: 'jpeg', quality: 88 });
  fs.copyFileSync(path.join(process.cwd(), 'design', 'screens', 'progress-body-turning.jpg'), path.join(process.cwd(), 'design', 'screens-full', 'progress-body-turning.jpg'));
  shots.push('progress-body-turning');
  await page.mouse.up();
  await page.goto(`${BASE}/progreso`);
}
await page.locator('section[aria-label="En recuperación"] li button').first().click();
await shot('progress-body-detail');
await page.keyboard.press('Escape');
await page.goto(`${BASE}/perfil/ajustes`);
await page.getByRole('button', { name: /Mario/ }).first().click();
await page.getByRole('tab', { name: 'Mujer' }).click();
await page.keyboard.press('Escape');
await page.waitForTimeout(600);
await page.goto(`${BASE}/progreso`);
await shot('progress-body-female');
await page.goto(`${BASE}/perfil/ajustes`);
await page.getByRole('button', { name: /Mario/ }).first().click();
await page.getByRole('tab', { name: 'Hombre' }).click();
await page.keyboard.press('Escape');
await page.waitForTimeout(600);
await page.goto(`${BASE}/progreso`);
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
await page.getByRole('button', { name: /^Técnica de Press de banca con barra/ }).click();
await shot('active-picker-technique');
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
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
await page.getByRole('button', { name: /^Opciones de / }).first().click();
await shot('active-menu');
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
await page.getByRole('button', { name: 'Abandonar el entrenamiento' }).click();
await shot('active-abandon');
await btn('Seguir entrenando').click();
await page.waitForTimeout(300);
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

const TRAIN = ['home-start-sheet', 'active-picker', 'active-picker-technique', 'active-empty', 'active-sets', 'active-rest', 'active-menu', 'active-abandon', 'finish-sheet', 'workout-summary'];
updateManifest('Progreso', shots.filter((id) => !TRAIN.includes(id)), SCREENS);
updateManifest('Entrenar', TRAIN, SCREENS);
