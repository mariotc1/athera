import { expect, test } from '@playwright/test';
import { onboard } from './helpers';

// PNG de 1 × 1 px: basta para comprobar que la foto se reduce, se guarda y se ve.
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test('la ficha enseña la ilustración del movimiento', async ({ page }) => {
  await onboard(page, 'skip');
  await page.goto('/ejercicios');
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('press de banca con barra');
  await page.getByRole('link', { name: /^Press de banca con barra/ }).first().click();
  await expect(page.locator('main .ill-frame').first()).toBeVisible();
  const ok = await page.evaluate(async () => (await fetch('/ill/0042-2.svg')).ok);
  expect(ok).toBe(true);
});

test('un ejercicio propio lleva tu foto o la ilustración que elijas', async ({ page }) => {
  await onboard(page, 'skip');
  await page.goto('/ejercicios');
  await page.getByRole('button', { name: 'Crear' }).click();
  await page.getByLabel('Nombre').fill('Remo Meadows');
  const form = page.getByRole('dialog');
  await form.getByRole('button', { name: 'Espalda', exact: true }).click();
  await form.getByRole('button', { name: 'Barra', exact: true }).click();
  await page.getByLabel('Hacer o subir una foto').setInputFiles({ name: 'remo.png', mimeType: 'image/png', buffer: PIXEL });
  await expect(page.getByRole('button', { name: 'Quitar imagen' })).toBeVisible();
  await page.getByRole('button', { name: 'Crear ejercicio' }).click();

  // Al crearlo se abre su ficha, ya con la foto.
  await expect(page).toHaveURL(/ejercicios\/custom-/);
  await expect(page.locator('main img[src^="data:image/jpeg"]').first()).toBeVisible();

  // Cambiarla por una ilustración del catálogo.
  await page.getByRole('button', { name: 'Editar' }).click();
  await page.getByRole('button', { name: 'Ilustración' }).click();
  await page.getByRole('textbox', { name: 'Buscar ilustración' }).fill('remo en t');
  await page.getByRole('button', { name: /Remo en T/ }).first().click();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.locator('main .ill-frame').first()).toBeVisible();
  await expect(page.locator('main img[src^="data:image/jpeg"]')).toHaveCount(0);
});
