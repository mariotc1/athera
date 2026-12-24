import { expect, test } from '@playwright/test';
import { onboard } from './helpers';

test('navegación principal y tema oscuro', async ({ page }) => {
  await onboard(page, 'demo');
  for (const [label, heading] of [
    ['Inicio', /Hola|Buen/],
    ['Plan', 'Plan'],
    ['Progreso', 'Progreso'],
    ['Atlas', 'Atlas'],
    ['Perfil', 'Lucía'],
  ] as const) {
    await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: label }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    // Ninguna pestaña desborda en horizontal.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), label).toBeLessThanOrEqual(0);
  }
  // La apariencia se cambia de un toque con el sol / luna del perfil y, con más opciones, en Ajustes.
  await page.getByRole('button', { name: /Cambiar a modo (claro|oscuro)/ }).click();
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await page.getByRole('radiogroup', { name: 'Tema' }).getByRole('radio', { name: 'Oscuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  // Sin desbordamiento horizontal.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('color de la app: una paleta se aplica en claro y oscuro, sobrevive a recargar y Lima lo deja como estaba', async ({ page }) => {
  await onboard(page, 'demo');
  await page.goto('/perfil/ajustes');
  const fill = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent-fill').trim());
  const lima = await fill();
  await page.getByRole('radiogroup', { name: 'Color de la app' }).getByRole('radio', { name: 'Rosa palo' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'rosa');
  expect(await fill()).toBe('#f4b6c8');
  // Antes de que cargue React ya se pinta con la paleta (sin parpadeo).
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'rosa');
  expect(await fill()).toBe('#f4b6c8');
  await page.getByRole('radiogroup', { name: 'Tema' }).getByRole('radio', { name: 'Claro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim())).toBe('#a63a62');
  // De vuelta a Lima no queda ninguna variable sobrescrita.
  await page.getByRole('radiogroup', { name: 'Tema' }).getByRole('radio', { name: 'Oscuro' }).click();
  await page.getByRole('radiogroup', { name: 'Color de la app' }).getByRole('radio', { name: 'Lima' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'lima');
  expect(await fill()).toBe(lima);
  expect(await page.evaluate(() => document.documentElement.style.length)).toBe(0);
});

test('funciona sin conexión tras la primera carga', async ({ page, context }) => {
  await onboard(page, 'skip');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  // Sin aviso fijo: un wifi tachado en el inicio y, al tocarlo, Atlas lo explica.
  await page.getByRole('button', { name: 'Sin conexión' }).click();
  await expect(page.getByText('Estás sin conexión')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Progreso' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Progreso' })).toBeVisible();
  await context.setOffline(false);
});

test('objetivos: los anillos llevan a tus objetivos y se añade uno propio', async ({ page }) => {
  await onboard(page, 'demo');
  await page.getByRole('link', { name: /^Tu semana./ }).click();
  await expect(page).toHaveURL(/\/objetivos/);
  await page.getByRole('button', { name: 'Añade tu primer objetivo' }).click();
  await page.getByRole('radio', { name: /Sesiones de cardio/ }).click();
  await page.getByRole('button', { name: 'Añadir objetivo' }).click();
  await expect(page.getByText('Objetivo añadido')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Tus objetivos' })).toContainText('sesiones de cardio');
});

test('logros: la colección muestra las medallas con sus cinco niveles', async ({ page }) => {
  await onboard(page, 'skip');
  await page.getByRole('link', { name: /Tus logros/ }).click();
  await expect(page).toHaveURL(/\/perfil\/logros/);
  await expect(page.getByRole('region', { name: 'Tu colección' })).toContainText('/40');
  await page.getByRole('button', { name: /Constancia/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Titanio');
  await page.keyboard.press('Escape');
  // Volver regresa a donde estabas (el inicio), no al perfil.
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('medidas: una medición guarda varias medidas de una vez y el perfil las resume', async ({ page }) => {
  await onboard(page, 'skip');
  await page.goto('/perfil/medidas');
  await page.getByRole('button', { name: 'Medirme' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('button', { name: 'Guardar' })).toBeDisabled();
  await sheet.getByLabel('Peso corporal (kg)', { exact: true }).click();
  await page.keyboard.type('78,4');
  await sheet.getByLabel('Cintura (cm)', { exact: true }).click();
  await page.keyboard.type('84');
  await expect(sheet.getByLabel('Peso corporal (kg)', { exact: true })).toHaveValue('78,4');
  await sheet.getByRole('button', { name: 'Guardar 2 medidas' }).click();
  await expect(page.getByText('2 medidas guardadas')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Cintura/ })).toBeVisible();
  await page.goto('/perfil');
  await expect(page.getByRole('link', { name: 'Tus medidas' })).toContainText('78,4');
});
