/**
 * Captura las pantallas principales en tema claro.
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-light.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'light-welcome': ['Claro · Bienvenida', 'Gris cálido suave en lugar de blanco: no deslumbra. El lima de marca en el botón, con texto oscuro.'],
  'light-home': ['Claro · Inicio', 'Tarjetas un punto más claras que el fondo, separadas por luz y una sombra fina; medallas bloqueadas en gris perla.'],
  'light-plan': ['Claro · Plan', 'Botones, día activo y sesiones en lima; textos y enlaces de acento en verde profundo para que se lean.'],
  'light-progress': ['Claro · Progreso', 'La figura en trazo con los colores de carga, sobre el gris cálido.'],
  'light-atlas': ['Claro · Atlas', 'Pestaña activa en lima, objetivos en verde profundo y barras de recuperación.'],
  'light-exercise': ['Claro · Ficha de ejercicio', 'La ilustración en trazo oscuro sobre el halo lima.'],
  'light-workout': ['Claro · Entreno', 'Campos en gris suave y «Finalizar» en lima.'],
};

const { browser, page, shot, shots, onboard, logYesterday } = await openPhone({ colorScheme: 'light' });
await page.goto(`${BASE}/bienvenida`);
await shot('light-welcome');
await onboard('Ver un plan de ejemplo');
await logYesterday(['Press de banca con barra', 'Remo con barra', 'Sentadilla con barra'], { weight: 60 });
for (const [id, path] of [['light-home', '/'], ['light-plan', '/plan'], ['light-progress', '/progreso'], ['light-atlas', '/coach']]) {
  await page.goto(`${BASE}${path}`);
  await shot(id);
}
await page.goto(`${BASE}/ejercicios`);
await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('press de banca con barra');
await page.locator('a[href^="/ejercicios/"]').first().click();
await shot('light-exercise');
await page.goto(`${BASE}/`);
await page.getByRole('button', { name: /Empezar/ }).first().click();
await shot('light-workout');
await browser.close();

updateManifest('Tema claro', shots, SCREENS);
