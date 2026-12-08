/**
 * Captura Progreso rediseñado: vacío y con historial en dos periodos (para la comparación).
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-progress.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'progress-empty': ['Progreso · Sin datos', 'Atlas explica qué aparecerá aquí y lleva a la acción: nada de cifras inventadas.'],
  progress: ['Progreso', 'El volumen del periodo como cifra principal, su variación real frente al periodo anterior y la evolución semanal.'],
  'progress-detail': ['Progreso · Grupos y actividad', 'Series efectivas por grupo (con su metodología) y calendario de actividad.'],
  'progress-exercises': ['Progreso · Ejercicios y récords', 'Cada ejercicio con su última mejor serie y los récords recientes.'],
};

const { browser, page, shots, shot, onboard, logYesterday } = await openPhone();
await onboard('Empezar sin plan');
await page.goto(`${BASE}/progreso`);
await shot('progress-empty');

// Periodo anterior (hace 12 días, más ligero) y periodo actual (ayer, más pesado).
await logYesterday(['Press de banca con barra', 'Sentadilla con barra'], { daysAgo: 12, weight: 50 });
await logYesterday(['Press de banca con barra', 'Sentadilla con barra', 'Remo con barra'], { weight: 62.5 });

await page.goto(`${BASE}/progreso`);
await shot('progress');
await page.getByRole('region', { name: 'Series efectivas por grupo' }).evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70 }));
await shot('progress-detail');
await page.getByText('Tus ejercicios').evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70 }));
await shot('progress-exercises');
await browser.close();

updateManifest('Progreso', shots, SCREENS);
