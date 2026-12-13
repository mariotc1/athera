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

test('el domingo, sin plan, Atlas ofrece guardar la semana como plan', async ({ page }) => {
  // Domingo 13 de diciembre de 2026 a mediodía.
  await page.clock.install({ time: new Date('2026-12-13T12:00:00') });
  await onboard(page, 'skip');
  await logPast(page, 1, 'Sentadilla con barra');
  await logPast(page, 2, 'Press de banca con barra');

  await page.goto('/');
  await expect(page.getByText('Buena semana.')).toBeVisible();
  await page.getByRole('button', { name: 'Guardar como mi plan' }).click();
  await page.getByLabel('Nombre del plan').fill('Mi semana base');
  await page.getByRole('button', { name: 'Guardar mi plan' }).click();
  await expect(page).toHaveURL(/plan\/semanal/);
  await expect(page.getByRole('heading', { level: 1, name: /Mi semana base/ })).toBeVisible();
  await expect(page.locator('li', { hasText: 'VIE' }).getByRole('link')).toBeVisible();
  await expect(page.locator('li', { hasText: 'SÁB' }).getByRole('link')).toBeVisible();

  // Con plan, la propuesta desaparece.
  await page.goto('/');
  await expect(page.getByText('Buena semana.')).toHaveCount(0);
});

test('«Ahora no» no vuelve a preguntar esa semana', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-13T12:00:00') });
  await onboard(page, 'skip');
  await logPast(page, 1, 'Sentadilla con barra');
  await logPast(page, 3, 'Remo con barra');
  await page.goto('/');
  await page.getByRole('button', { name: 'Ahora no' }).click();
  await expect(page.getByText('Buena semana.')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Buena semana.')).toHaveCount(0);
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
