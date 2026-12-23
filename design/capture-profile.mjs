/**
 * Captura Perfil, objetivos y logros: el perfil centrado en ti (cuerpo, objetivos y medallas),
 * los ajustes tras el engranaje, tus objetivos de la semana, la colección de medallas y la
 * celebración al ganar una (récord batido en el segundo entreno).
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-profile.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'medal-charge': ['Nueva medalla · Se viene…', 'Al terminar: la pantalla se oscurece, crece el halo del nivel y la medalla gira en silueta.'],
  'medal-reveal': ['Nueva medalla · Revelación', 'Giro, onda, partículas y vibración; el nivel, la familia y lo conseguido.'],
  'home-goals': ['Inicio · Tu semana y tus logros', 'Los anillos y la medalla que persigues, lado a lado y del mismo tamaño, con una sola cifra; el detalle, a un toque.'],
  goals: ['Tus objetivos', 'Los anillos en grande, los fijos (días y minutos) y hasta cuatro objetivos propios.'],
  'goals-add': ['Nuevo objetivo', 'Fuerza, cardio o un músculo concreto, y cuántas veces a la semana.'],
  achievements: ['Logros', 'Ocho medallas que suben de bronce a titanio; cuánto falta para el siguiente nivel.'],
  'achievement-tiers': ['Logro · Niveles', 'Los cinco niveles de una medalla, lo que pide cada uno y cuándo lo conseguiste.'],
  profile: ['Perfil', 'Tú en una línea: avatar, nombre y, a la derecha, descargar (solo en la web), sol / luna y ajustes; racha, entrenos y medallas en tres píldoras. Luego tu cuerpo, tus objetivos y tus medallas.'],
  'streak-celebration': ['Racha · Celebración', 'Con el entreno que cumple tu objetivo de la semana: prende la llama, el número de semanas sube y la cadena suma un eslabón.'],
  'profile-avatar': ['Tu avatar', 'Tu inicial, Atlas, un icono o una foto tuya, sobre uno de los colores de la app. Se guarda al tocar.'],
  settings: ['Ajustes', 'Casi sin scroll: tú en una fila (nombre, experiencia, figura y objetivos en su hoja), la apariencia en una tarjeta con tema, color de la app (ocho paletas cerradas) e icono, y el resto en filas que dicen lo que tienes puesto.'],
  'settings-training': ['Ajustes · Entrenamiento', 'Unidades, días, descanso, altura, sonido y avisos, en su propia hoja.'],
};

const { browser, page, shots, shot, btn, onboard, logYesterday } = await openPhone();
await onboard('Ver un plan de ejemplo');
await logYesterday(['Press de banca con barra', 'Remo con barra'], { daysAgo: 2, weight: 60 });
// Segundo entreno con más peso: récords → medalla.
await logYesterday(['Press de banca con barra', 'Remo con barra'], { daysAgo: 1, weight: 70 });
await page.waitForTimeout(500);
await page.screenshot({ path: `${process.cwd()}/design/screens/medal-charge.jpg`, type: 'jpeg', quality: 88 });
(await import('node:fs')).copyFileSync(`${process.cwd()}/design/screens/medal-charge.jpg`, `${process.cwd()}/design/screens-full/medal-charge.jpg`);
shots.push('medal-charge');
await page.getByRole('button', { name: /Seguir|Siguiente/ }).waitFor();
await shot('medal-reveal');

await page.goto(`${BASE}/`);
await page.getByRole('link', { name: /^Tu semana./ }).scrollIntoViewIfNeeded();
await shot('home-goals');
await page.goto(`${BASE}/objetivos`);
await shot('goals');
await btn('Añade tu primer objetivo', false).click();
await page.getByRole('radio', { name: /Un músculo/ }).click();
await shot('goals-add');
await page.keyboard.press('Escape');
await page.goto(`${BASE}/perfil/logros`);
await shot('achievements');
await page.getByRole('button', { name: /Récords/ }).click();
await shot('achievement-tiers');
await page.keyboard.press('Escape');
await page.goto(`${BASE}/perfil`);
await shot('profile');
await page.getByRole('button', { name: 'Cambiar avatar' }).click();
await page.getByRole('radio', { name: 'Mancuerna' }).click();
await page.getByRole('radio', { name: 'Lavanda' }).click();
await shot('profile-avatar');
await page.keyboard.press('Escape');
await page.goto(`${BASE}/perfil/ajustes`);
await shot('settings');
await page.getByRole('button', { name: /Entrenamiento y unidades/ }).click();
await shot('settings-training');
await page.keyboard.press('Escape');

// Racha: el objetivo es justo un día más de los ya entrenados esta semana (los dos entrenos de
// antes caen en esta semana o no según el día), así el entreno de hoy lo cumple y salta la celebración.
const weekday = (new Date().getDay() + 6) % 7;
const target = Math.min(2, weekday) + 1;
await page.goto(`${BASE}/objetivos`);
for (let i = 0; i < 6; i++) {
  const value = Number(await page.getByRole('group', { name: 'días a la semana' }).locator('span').filter({ hasText: /^\d+$/ }).first().textContent());
  if (value <= target) break;
  await page.getByRole('button', { name: 'Reducir días a la semana' }).click();
  await page.waitForTimeout(250);
}
await logYesterday(['Sentadilla con barra'], { daysAgo: 0 });
await page.getByRole('dialog', { name: /^Racha de/ }).waitFor();
await page.waitForTimeout(1800);
await shot('streak-celebration');
await browser.close();

updateManifest('Perfil', shots, SCREENS);
