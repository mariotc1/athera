/**
 * Captura «Guarda esta semana como tu plan»: el domingo, sin plan y con dos entrenos en la
 * semana, Atlas lo propone en el inicio; al aceptar, se revisa y se le pone nombre.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-week-offer.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'home-week-offer': ['Inicio · Guarda tu semana', 'El domingo, sin plan y con dos entrenos, Atlas propone repetir esa semana. «Ahora no» no vuelve a preguntar.'],
  'week-offer-sheet': ['Tu semana como plan', 'Las sesiones de la semana, el día que se hicieron; un nombre y a guardar. Después se ajusta como cualquier plan.'],
};

const { browser, page, shots, shot, btn, onboard, logYesterday } = await openPhone();
await page.clock.install({ time: new Date('2026-12-13T12:00:00') });
await onboard('Empezar sin plan');
await logYesterday(['Sentadilla con barra', 'Peso muerto rumano'], { daysAgo: 1 });
await logYesterday(['Press de banca con barra', 'Remo con barra'], { daysAgo: 3 });
await page.goto(`${BASE}/`);
await page.getByText('Buena semana.').waitFor();
await shot('home-week-offer');
await btn('Guardar como mi plan').click();
await shot('week-offer-sheet');
await browser.close();

updateManifest('Plan semanal · Empezar', shots, SCREENS);
