import { expect, test } from '@playwright/test';
import { onboard } from './helpers';

test('navegación principal y tema oscuro', async ({ page }) => {
  await onboard(page, 'demo');
  for (const [label, heading] of [
    ['Inicio', /Hola|Buen/],
    ['Plan', 'Plan'],
    ['Progreso', 'Progreso'],
    ['Coach', 'Coach'],
    ['Perfil', 'Perfil'],
  ] as const) {
    await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: label }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    // Ninguna pestaña desborda en horizontal.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), label).toBeLessThanOrEqual(0);
  }
  await page.getByRole('tab', { name: 'Oscuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  // Sin desbordamiento horizontal.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('funciona sin conexión tras la primera carga', async ({ page, context }) => {
  await onboard(page, 'skip');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Sin conexión')).toBeVisible();
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Progreso' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Progreso' })).toBeVisible();
  await context.setOffline(false);
});
