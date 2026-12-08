/**
 * Captura el coach rediseñado: sin datos y con historial real que genera observaciones.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-coach.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'coach-empty': ['Coach · Sin datos', 'Atlas explica qué analizará y lleva al plan: nada de consejos inventados.'],
  coach: ['Coach', 'Atlas resume en una frase cuántos avisos y buenas noticias hay; filtros por tema en lugar de secciones largas.'],
  'coach-recovery': ['Coach · Tu cuerpo hoy', 'Qué músculos se recuperan y cuándo estarán listos; un toque lleva al mapa de Progreso.'],
};

const { browser, page, shots, shot, onboard, logYesterday } = await openPhone();
await onboard('Ver un plan de ejemplo');
await page.goto(`${BASE}/coach`);
await shot('coach-empty');

await logYesterday(['Sentadilla con barra', 'Prensa de piernas', 'Press de banca con barra'], { daysAgo: 9, weight: 60 });
await logYesterday(['Sentadilla con barra', 'Prensa de piernas', 'Press de banca con barra'], { daysAgo: 2, weight: 65 });
await logYesterday(['Sentadilla con barra', 'Peso muerto rumano', 'Remo con barra'], { weight: 70 });

await page.goto(`${BASE}/coach`);
await shot('coach');
await page.getByText('Tu cuerpo hoy').first().evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 80 }));
await shot('coach-recovery');
await browser.close();

updateManifest('Progreso', shots, SCREENS);
