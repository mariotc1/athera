import { expect, type Page } from '@playwright/test';

/**
 * Completa el onboarding y cierra el recorrido guiado.
 * - `demo`: carga el plan de ejemplo.
 * - `manual`: empieza sin plan y crea un plan vacío en el plan semanal.
 * - `skip`: empieza sin plan.
 */
export async function onboard(page: Page, path: 'manual' | 'demo' | 'skip' = 'skip', name = 'Lucía') {
  await page.goto('/');
  await completeOnboarding(page, path, name);
}

/** Recorre el onboarding desde la pantalla de bienvenida ya abierta. */
export async function completeOnboarding(page: Page, path: 'manual' | 'demo' | 'skip' = 'skip', name = 'Lucía') {
  await expect(page).toHaveURL(/bienvenida/);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Saltar' }).click();
  await page.getByLabel('Tu nombre').fill(name);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Ganar masa muscular' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: /Entreno con regularidad/ }).click();
  await page.getByRole('radio', { name: '3 días' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Completar serie' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: path === 'demo' ? 'Ver un plan de ejemplo' : 'Empezar sin plan' }).click();
  // El onboarding guarda las preferencias antes de navegar: esperamos a que termine.
  await expect(page).not.toHaveURL(/bienvenida/);
  await page.getByRole('dialog').getByRole('button', { name: 'Saltar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  if (path === 'manual') {
    await page.goto('/plan');
    await page.getByRole('button', { name: /A mi manera/ }).click();
    await expect(page).toHaveURL(/plan\/semanal/);
  }
}

/** Crea una sesión puntual para hoy con los ejercicios indicados (búsqueda por nombre). */
export async function createSessionToday(page: Page, name: string, exercises: string[]) {
  // Fecha local del navegador (la app guarda los días como yyyy-MM-dd locales).
  const today = await page.evaluate(() => new Date().toLocaleDateString('sv-SE'));
  await page.goto(`/plan/editor?date=${today}`);
  await page.getByLabel('Nombre', { exact: true }).fill(name);
  await page.getByRole('button', { name: 'Añadir ejercicios' }).click();
  for (const ex of exercises) {
    await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill(ex);
    await page.getByRole('button', { name: new RegExp(`^${ex}`) }).first().click();
  }
  await page.getByRole('button', { name: /Añadir \d+ ejercicio/ }).click();
  await page.getByRole('button', { name: 'Guardar sesión' }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
}
