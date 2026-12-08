import { expect, test } from '@playwright/test';
import { onboard } from './helpers';

test('1. onboarding inicial y exploración con plan de ejemplo', async ({ page }) => {
  await onboard(page, 'demo');
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Plan' }).click();
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByText('Ejemplo').first()).toBeVisible();
  // El plan de ejemplo se puede adoptar desde el plan semanal.
  await page.getByRole('link', { name: /Plan de ejemplo/ }).click();
  await page.getByRole('button', { name: 'Usarlo como mío' }).click();
  await expect(page.getByText('Ahora es tu plan')).toBeVisible();
});

test('2-3. crear un plan semanal manual y añadir ejercicios', async ({ page }) => {
  await onboard(page, 'manual');
  await expect(page).toHaveURL(/plan\/semanal/);
  await page.getByRole('button', { name: 'Añadir sesión el Martes' }).click();
  await page.getByLabel('Nombre').fill('Pierna fuerte');
  await page.getByRole('button', { name: 'Añadir ejercicios' }).click();
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('sentadilla con barra');
  await page.getByRole('button', { name: /^Sentadilla con barra/ }).click();
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('prensa');
  await page.getByRole('button', { name: /^Prensa de piernas/ }).click();
  await page.getByRole('button', { name: 'Añadir 2 ejercicios' }).click();
  // Reordenar con controles accesibles.
  await page.getByRole('button', { name: 'Bajar' }).first().click();
  await page.getByRole('button', { name: 'Guardar sesión' }).click();
  await expect(page.getByText('Pierna fuerte')).toBeVisible();
  await page.getByRole('link', { name: /Pierna fuerte/ }).click();
  const names = page.locator('li, div').filter({ hasText: /^(Prensa de piernas|Sentadilla con barra)/ });
  await expect(page.getByText('Prensa de piernas')).toBeVisible();
  expect(await names.count()).toBeGreaterThan(0);
});
