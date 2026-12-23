/**
 * Captura el color de la app: el selector en Ajustes, la hoja de perfil y el inicio con cada
 * paleta (oscuro) y dos en claro, con un entreno real para que los anillos tengan datos.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-palettes.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const PALETTES = [
  ['rosa', 'Rosa palo'],
  ['lavanda', 'Lavanda'],
  ['oceano', 'Océano'],
  ['coral', 'Coral'],
  ['amarillo', 'Amarillo'],
  ['menta', 'Menta'],
  ['acero', 'Acero'],
];

const SCREENS = {
  'settings-palette': ['Ajustes · Color de la app', 'Ocho paletas cerradas en una fila, con el nombre de la elegida. Se aplica al momento: toda la pantalla hace de vista previa.'],
  'settings-profile': ['Ajustes · Tu perfil', 'Nombre, experiencia, figura del mapa y objetivos en su propia hoja; en Ajustes, una sola fila.'],
  ...Object.fromEntries(
    PALETTES.map(([id, label]) => [
      `palette-${id}`,
      [`Color · ${label}`, 'Botones, anillos, halo y Atlas toman la paleta; el código de colores del cuerpo, las medallas y el logo no cambian.'],
    ]),
  ),
  'palette-light-rosa': ['Color · Rosa palo en claro', 'Cada paleta está ajustada también para el tema claro: tinta profunda para los textos y el relleno pastel en los botones.'],
  'palette-light-menta': ['Color · Menta en claro', 'Los fondos pierden el matiz verdoso de Lima para no teñir la paleta elegida.'],
};

const pick = async (page, label) => {
  await page.goto(`${BASE}/perfil/ajustes`);
  await page.getByRole('radiogroup', { name: 'Color de la app' }).getByRole('radio', { name: label, exact: true }).click();
  await page.waitForTimeout(400);
};

const dark = await openPhone();
await dark.onboard('Ver un plan de ejemplo');
await dark.logYesterday(['Press de banca con barra', 'Jalón al pecho', 'Sentadilla con barra']);
await pick(dark.page, 'Rosa palo');
await dark.shot('settings-palette');
await dark.page.getByRole('button', { name: /Mario/ }).first().click();
await dark.shot('settings-profile');
await dark.page.keyboard.press('Escape');
for (const [id, label] of PALETTES) {
  await pick(dark.page, label);
  await dark.page.goto(`${BASE}/`);
  await dark.shot(`palette-${id}`);
}
await dark.browser.close();

const light = await openPhone({ colorScheme: 'light' });
await light.onboard('Ver un plan de ejemplo');
await light.logYesterday(['Press de banca con barra', 'Jalón al pecho', 'Sentadilla con barra']);
for (const [id, label] of [['rosa', 'Rosa palo'], ['menta', 'Menta']]) {
  await pick(light.page, label);
  await light.page.goto(`${BASE}/`);
  await light.shot(`palette-light-${id}`);
}
await light.browser.close();

updateManifest('Color de la app', [...dark.shots, ...light.shots], SCREENS);
