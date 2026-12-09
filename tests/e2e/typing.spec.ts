import { expect, test, type Locator, type Page } from '@playwright/test';
import { onboard } from './helpers';

/**
 * Escribe letra a letra, como una persona. `fill()` asigna el valor de golpe y no detecta campos
 * que pierden el foco entre teclas (pasó con las hojas inferiores: cada tecla cerraba el teclado).
 */
async function typeAndCheck(page: Page, field: Locator, text: string) {
  await field.click();
  await page.keyboard.type(text, { delay: 30 });
  await expect(field).toHaveValue(text);
  await expect(field).toBeFocused();
}

test('se puede escribir en los buscadores y campos de las hojas', async ({ page }) => {
  await onboard(page, 'skip');

  // Biblioteca de ejercicios (página).
  await page.goto('/ejercicios');
  await typeAndCheck(page, page.getByRole('searchbox').first(), 'sentadilla');

  // Buscador para añadir ejercicios dentro de un entreno (hoja).
  await page.goto('/entrenamiento?libre=1');
  await page.getByRole('button', { name: 'Añadir ejercicio' }).first().click();
  await typeAndCheck(page, page.getByRole('searchbox', { name: 'Buscar ejercicio' }), 'press de banca');
  await page.getByRole('button', { name: /^Press de banca con barra/ }).first().click();
  await page.getByRole('button', { name: /Añadir 1 ejercicio/ }).click();

  // Series: peso y repeticiones.
  await typeAndCheck(page, page.getByLabel('Peso (kg)').first(), '62,5');
  await typeAndCheck(page, page.getByLabel('Repeticiones', { exact: true }).first(), '8');
  await page.getByRole('button', { name: 'Completar serie' }).first().click();

  // Notas al finalizar (hoja con área de texto).
  await page.getByRole('button', { name: 'Finalizar', exact: true }).click();
  await page.getByRole('button', { name: /Añadir una nota/ }).click();
  await typeAndCheck(page, page.getByLabel('Notas'), 'Buenas sensaciones hoy');
});
