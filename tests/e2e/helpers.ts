import { expect, type Page } from '@playwright/test';

/** Completa el onboarding eligiendo un camino. */
export async function onboard(page: Page, path: 'manual' | 'demo' | 'skip' = 'skip', name = 'Lucía') {
  await page.goto('/');
  await expect(page).toHaveURL(/bienvenida/);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByLabel('¿Cómo te llamas? (opcional)').fill(name);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Ganar masa muscular' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  const choice = {
    manual: 'Crear mi plan desde cero',
    demo: 'Explorar con un plan de ejemplo',
    skip: 'Ahora no, ir al inicio',
  }[path];
  await page.getByRole('button', { name: new RegExp(choice) }).click();
  // El onboarding guarda las preferencias antes de navegar: esperamos a que termine.
  await expect(page).not.toHaveURL(/bienvenida/);
}

/** Crea una sesión puntual para hoy con los ejercicios indicados (búsqueda por nombre). */
export async function createSessionToday(page: Page, name: string, exercises: string[]) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Crear sesión hoy' }).click();
  await page.getByLabel('Nombre').fill(name);
  await page.getByRole('button', { name: 'Añadir ejercicios' }).click();
  for (const ex of exercises) {
    await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill(ex);
    await page.getByRole('button', { name: new RegExp(`^${ex}`) }).first().click();
  }
  await page.getByRole('button', { name: /Añadir \d+ ejercicio/ }).click();
  await page.getByRole('button', { name: 'Guardar sesión' }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
}
