/**
 * Captura la semana de descarga: la propuesta de Atlas en el inicio, la hoja que la explica, el
 * inicio con la descarga aceptada y Plan con las sesiones aligeradas. El historial de 6 semanas se
 * carga directamente en la base de datos (hace falta el servidor de desarrollo).
 *
 * Uso (con la app servida en http://localhost:4174):
 *   node design/capture-deload.mjs
 *   node design/build-board.mjs && node design/build-figma-auto.mjs
 */
import { BASE, openPhone, updateManifest } from './capture-lib.mjs';

const SCREENS = {
  'deload-proposal': ['Descarga · Propuesta', 'Solo cuando toca (bloque constante y una segunda señal de fatiga): Atlas la propone en el sitio de sus consejos, con los motivos en píldoras y las fechas.'],
  'deload-sheet': ['Descarga · La propuesta', 'Por qué ahora (con sus pruebas), qué cambia esa semana y que al acabar vuelve tu plan solo. Aceptar o «ahora no».'],
  'deload-accepted': ['Descarga · Aceptada', 'Atlas recuerda cuándo empieza y cuándo vuelve tu plan; su hoja permite terminarla antes.'],
  'deload-plan': ['Descarga · Plan', 'Las sesiones de esa semana se aligeran solas (menos series, menos minutos); la semana tipo no cambia.'],
};

const { browser, page, shots, shot, onboard } = await openPhone();
const snap = (_page, n) => shot(`deload-${n}`);
// Lunes de esta semana y de la siguiente (las fechas del historial y de la descarga dependen de hoy).
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const monday = new Date();
monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
const nextMonday = new Date(monday);
nextMonday.setDate(monday.getDate() + 7);
await onboard('Ver un plan de ejemplo');
await page.evaluate(async (base) => {
  const { db } = await import('/src/db/database.ts');
  const rows = [];
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  let i = 0;
  for (let w = 1; w <= 6; w++) for (const d of [0, 2, 4]) {
    const date = add(base, -7 * w + d);
    rows.push({ id: `seed-${i}`, name: 'Entreno', date, status: 'completed', kind: 'strength', startedAt: `${date}T18:00:00.000Z`, endedAt: `${date}T19:00:00.000Z`, durationSec: 3600, feedback: { energy: i % 3 === 0 ? 4 : 2 }, createdAt: '', updatedAt: '' });
    i++;
  }
  await db.workouts.bulkPut(rows);
}, iso(monday));
await page.goto(`${BASE}/`); await snap(page, 'proposal');
await page.getByRole('button', { name: /propone una semana de descarga/ }).click(); await snap(page, 'sheet');
await page.getByRole('button', { name: 'Aceptar', exact: true }).click(); await page.waitForTimeout(800);
await page.goto(`${BASE}/`); await snap(page, 'accepted');
await page.goto(`${BASE}/plan?semana=${iso(nextMonday)}`); await snap(page, 'plan');
await browser.close();

updateManifest('Semana de descarga', shots, SCREENS);
