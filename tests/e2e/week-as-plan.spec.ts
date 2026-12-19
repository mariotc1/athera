import { expect, test, type Page } from '@playwright/test';
import { onboard } from './helpers';

/** Registra un entreno de hace `daysAgo` días desde el inicio, con una serie de un ejercicio. */
async function logPast(page: Page, daysAgo: number, exercise: string) {
  await page.goto('/');
  await page.getByRole('button', { name: '¿Entrenaste sin el móvil? Regístralo' }).click();
  await page.getByRole('radiogroup', { name: 'Día del entreno' }).getByRole('radio').nth(daysAgo).click();
  await page.getByRole('button', { name: /Otro entreno/ }).click();
  await expect(page).toHaveURL(/entrenamiento/);
  await page.getByRole('button', { name: 'Añadir ejercicio' }).first().click();
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill(exercise);
  await page.getByRole('button', { name: new RegExp(`^${exercise}`) }).first().click();
  await page.getByRole('button', { name: /Añadir \d+ ejercicio/ }).click();
  await page.getByLabel('Peso (kg)').first().fill('50');
  await page.getByLabel('Repeticiones').first().fill('10');
  await page.getByRole('button', { name: 'Completar serie' }).first().click();
  await page.getByRole('button', { name: 'Finalizar', exact: true }).click();
  await page.getByRole('button', { name: 'Guardar entrenamiento' }).click();
  await expect(page).toHaveURL(/resumen/);
}

test('el domingo, «Tu semana con Atlas» resume la semana y propone guardarla como plan', async ({ page }) => {
  // Domingo 13 de diciembre de 2026 a mediodía.
  await page.clock.install({ time: new Date('2026-12-13T12:00:00') });
  await onboard(page, 'skip');
  await logPast(page, 1, 'Sentadilla con barra');
  await logPast(page, 2, 'Press de banca con barra');

  await page.goto('/');
  // Atlas lo anuncia en el inicio y con un punto en Atlas.
  await expect(page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: /resumen semanal nuevo/ })).toBeVisible();
  await page.getByRole('link', { name: /se acabó la semana/ }).click();
  await expect(page).toHaveURL(/\/semana/);
  await expect(page.getByRole('region', { name: 'Veredicto de Atlas' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Para la próxima' })).toContainText('Te faltó 1 día para tu objetivo de 3.');

  await page.getByRole('button', { name: 'Guardar como mi plan' }).click();
  await page.getByLabel('Nombre del plan').fill('Mi semana base');
  await page.getByRole('button', { name: 'Guardar mi plan' }).click();
  await expect(page).toHaveURL(/plan\/semanal/);
  await expect(page.getByRole('heading', { level: 1, name: /Mi semana base/ })).toBeVisible();
  await expect(page.locator('li', { hasText: 'VIE' }).getByRole('link')).toBeVisible();
  await expect(page.locator('li', { hasText: 'SÁB' }).getByRole('link')).toBeVisible();

  // Con plan, la revisión ya no propone guardar la semana.
  await page.goto('/semana');
  await expect(page.getByRole('region', { name: 'Veredicto de Atlas' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Guardar como mi plan' })).toHaveCount(0);
});

test('visto, el resumen deja de anunciarse; con un entreno nuevo vuelve actualizado', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-13T12:00:00') });
  await onboard(page, 'skip');
  await logPast(page, 1, 'Sentadilla con barra');
  await page.goto('/');
  await page.getByRole('link', { name: /se acabó la semana/ }).click();
  await expect(page.getByRole('region', { name: 'Veredicto de Atlas' })).toBeVisible();

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: /se acabó la semana/ })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: /resumen semanal/ })).toHaveCount(0);

  // El domingo por la noche entrena otra vez: el resumen vuelve, actualizado.
  await logPast(page, 0, 'Remo con barra');
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Has sumado un entreno más/ })).toBeVisible();
});

test('entre semana el inicio no muestra la revisión, pero Atlas la tiene siempre', async ({ page }) => {
  // Miércoles 9 de diciembre de 2026.
  await page.clock.install({ time: new Date('2026-12-09T12:00:00') });
  await onboard(page, 'skip');
  await logPast(page, 1, 'Remo con barra');
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: /se acabó la semana/ })).toHaveCount(0);
  await page.goto('/coach');
  await page.getByRole('link', { name: /Tu resumen semanal/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tu semana' })).toBeVisible();
});

test('al terminar una sesión del plan que cambiaste, Atlas pregunta si la guarda así', async ({ page }) => {
  await onboard(page, 'manual');
  const today = await page.evaluate(() => ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][new Date().getDay()]);
  await page.getByRole('button', { name: `Añadir sesión el ${today}` }).click();
  await page.getByRole('button', { name: /^Empuje/ }).click();
  await page.getByRole('button', { name: 'Proponer ejercicios' }).click();
  await page.getByRole('button', { name: 'Guardar sesión' }).click();
  await page.getByRole('button', { name: 'Guardar mi semana' }).click();

  // Solo se hace el primer ejercicio: el resto queda «quitado».
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByLabel('Peso (kg)').first().fill('60');
  await page.getByLabel('Repeticiones').first().fill('8');
  await page.getByRole('button', { name: 'Completar serie' }).first().click();
  await page.getByRole('button', { name: 'Finalizar', exact: true }).click();
  await page.getByRole('button', { name: 'Guardar entrenamiento' }).click();
  await expect(page).toHaveURL(/resumen/);
  await expect(page.getByText(/quitaste/)).toBeVisible();
  await page.getByRole('button', { name: 'Guardar en mi plan' }).click();
  await expect(page.getByText(/actualizada para los próximos/)).toBeVisible();

  await page.goto('/plan/semanal');
  await expect(page.getByRole('link', { name: /Empuje/ })).toContainText('1 ejercicio');
});

test('el entreno y el mes se comparten como imagen generada en el móvil', async ({ page }) => {
  await onboard(page, 'skip');
  await logPast(page, 1, 'Sentadilla con barra');
  // Desde el resumen del entreno: vista previa real y, sin hoja nativa, descarga.
  await page.getByRole('button', { name: 'Compartir mi entreno' }).click();
  const preview = page.getByRole('img', { name: /Vista previa/ });
  await expect(preview).toBeVisible();
  expect(await preview.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([1080, 1920]);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Compartir$|Descargar imagen/ }).click();
  expect((await download).suggestedFilename()).toMatch(/^athera-\d{4}-\d{2}-\d{2}\.png$/);

  // Photo Gym: cada plantilla se previsualiza y se descarga como PNG transparente.
  await page.getByRole('radio', { name: /Photo Gym/ }).click();
  await page.getByRole('radiogroup', { name: 'Plantilla' }).getByRole('radio', { name: 'Cuerpo', exact: true }).click();
  const sticker = page.getByRole('img', { name: /Photo Gym body/ });
  await expect(sticker).toBeVisible();
  const png = page.waitForEvent('download');
  await page.getByRole('button', { name: 'PNG' }).click();
  expect((await png).suggestedFilename()).toMatch(/-photogym-body\.png$/);

  await page.goto('/historial');
  await page.getByRole('button', { name: /^Compartir mi / }).click();
  await expect(page.getByRole('img', { name: /Vista previa/ })).toBeVisible();
});
