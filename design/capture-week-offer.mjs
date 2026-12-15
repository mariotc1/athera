/**
 * Captura «Tu semana con Atlas»: el domingo el inicio muestra una fila hacia la revisión
 * semanal; ahí Atlas resume la semana y, sin plan, propone guardarla como plan.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-week-offer.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'home-week-review': ['Inicio · Tu resumen semanal', 'Domingo (o lunes, si el domingo tienes sesión): Atlas te llama una vez y la pestaña Atlas lleva un punto. Visto, desaparece; con un entreno nuevo vuelve actualizado.'],
  'weekly-review': ['Tu semana con Atlas', 'Veredicto, cifras frente a la semana anterior, lo que salió bien, lo que mejorar y un consejo.'],
  'weekly-review-offer': ['Tu semana · ¿Repetimos?', 'Sin plan y con dos entrenos o más, Atlas propone guardar la semana como plan.'],
  'week-offer-sheet': ['Tu semana como plan', 'Las sesiones de la semana, el día que se hicieron; un nombre y a guardar. Después se ajusta como cualquier plan.'],
};

const { browser, page, shots, shot, btn, onboard, logYesterday } = await openPhone();
await page.clock.install({ time: new Date('2026-12-13T12:00:00') });
await onboard('Empezar sin plan');
await logYesterday(['Sentadilla con barra', 'Peso muerto rumano'], { daysAgo: 1 });
await logYesterday(['Press de banca con barra', 'Remo con barra'], { daysAgo: 3 });
await page.goto(`${BASE}/`);
await page.getByRole('link', { name: /se acabó la semana/ }).waitFor();
await page.waitForTimeout(2500);
await shot('home-week-review');
await page.goto(`${BASE}/semana`);
await page.getByRole('region', { name: 'Veredicto de Atlas' }).waitFor();
await page.waitForTimeout(600);
await shot('weekly-review');
await page.getByRole('button', { name: 'Guardar como mi plan' }).scrollIntoViewIfNeeded();
await shot('weekly-review-offer');
await btn('Guardar como mi plan').click();
await shot('week-offer-sheet');
await browser.close();

updateManifest('Inicio', shots.filter((id) => id === 'home-week-review'), SCREENS);
updateManifest('Coach', shots.filter((id) => id !== 'home-week-review'), SCREENS);
