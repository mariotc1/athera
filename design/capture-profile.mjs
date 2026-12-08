/**
 * Captura el perfil rediseñado con datos reales.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-profile.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  profile: ['Perfil', 'Identidad con tus tres cifras (racha, entrenos y logros) y los ajustes agrupados.'],
};

const { browser, page, shots, shot, onboard, logYesterday } = await openPhone();
await onboard('Ver un plan de ejemplo');
await logYesterday(['Press de banca con barra', 'Remo con barra']);
await page.goto(`${BASE}/perfil`);
await shot('profile');
await browser.close();

updateManifest('Perfil', shots, SCREENS);
