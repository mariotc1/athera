import { expect, test } from '@playwright/test';
import { createSessionToday, onboard } from './helpers';

test('4-9. entrenar: registrar series, recargar y reanudar, completar, ver historial y progreso', async ({ page }) => {
  await onboard(page, 'skip');
  await createSessionToday(page, 'Empuje test', ['Press de banca con barra']);

  // 4. Comenzar el entrenamiento planificado.
  await page.getByRole('button', { name: 'Comenzar entrenamiento' }).click();
  await expect(page).toHaveURL(/\/entrenamiento$/);

  // 5. Registrar varias series: la segunda se completa con la sugerencia (la serie anterior).
  await page.getByLabel('Peso (kg)').first().fill('60');
  await page.getByLabel('Repeticiones').first().fill('8');
  await page.getByRole('button', { name: 'Completar serie' }).first().click();
  await expect(page.getByRole('timer')).toBeVisible();
  await page.getByRole('button', { name: 'Completar serie' }).first().click();
  await expect(page.getByText('2/3 series').first()).toBeVisible();

  // 6. Recargar y reanudar sin perder series.
  await page.reload();
  await expect(page.getByText('2/3 series').first()).toBeVisible();
  await expect(page.getByLabel('Peso (kg)').nth(2)).toHaveAttribute('placeholder', '60');
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Reanudar' })).toBeVisible();
  await page.getByRole('button', { name: 'Reanudar' }).click();

  // 7. Completar con valoración.
  await page.getByRole('button', { name: 'Finalizar', exact: true }).click();
  await expect(page.getByText('Hay 1 serie sin completar')).toBeVisible();
  await page.getByRole('radio', { name: '4 Bien' }).click();
  await expect(page.getByText(/Recuperación habitual/)).toBeVisible();
  await page.getByRole('button', { name: 'Guardar entrenamiento' }).click();
  await expect(page.getByRole('heading', { name: 'Empuje test' })).toBeVisible();
  await expect(page.getByText('Completado')).toBeVisible();
  await expect(page.getByText('960 kg')).toBeVisible();

  // 8. Ver el registro en el historial.
  await page.getByRole('link', { name: 'Ver detalle del entrenamiento' }).click();
  await expect(page.getByText('Press de banca con barra')).toBeVisible();
  await expect(page.getByText('60 kg × 8').first()).toBeVisible();
  await page.goto('/historial');
  await expect(page.getByRole('link', { name: /Empuje test/ }).first()).toBeVisible();

  // 9. Comprobar el progreso calculado con datos reales.
  await page.goto('/progreso/ejercicios');
  await expect(page.getByRole('region', { name: 'Pecho' })).toBeVisible();
  await page.getByRole('link', { name: /Press de banca con barra/ }).click();
  await expect(page.getByText('Carga máxima')).toBeVisible();
  await expect(page.getByText('60 kg').first()).toBeVisible();
});

test('entrenamiento libre con cardio', async ({ page }) => {
  await onboard(page, 'skip');
  await page.getByRole('button', { name: /entreno libre/i }).first().click();
  await page.getByRole('button', { name: /Cardio/ }).click();
  await page.getByRole('button', { name: 'Carrera', exact: true }).click();
  await expect(page).toHaveURL(/entrenamiento/);
  await page.getByLabel('Duración (min)').fill('30');
  await page.getByLabel('Distancia (km)').fill('5');
  await expect(page.getByText('6:00 /km')).toBeVisible();
  await page.getByRole('button', { name: 'Finalizar', exact: true }).click();
  await page.getByRole('button', { name: 'Guardar entrenamiento' }).click();
  await expect(page.getByText('Cardio').first()).toBeVisible();
});

test('registrar a posteriori un entreno de ayer desde el inicio', async ({ page }) => {
  await onboard(page, 'skip');
  await page.getByRole('button', { name: '¿Entrenaste sin el móvil? Regístralo' }).click();
  await expect(page.getByRole('radiogroup', { name: 'Día del entreno' }).getByRole('radio').first()).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: '45 minutos' }).click();
  await page.getByRole('button', { name: /Otro entreno/ }).click();
  await expect(page.getByText(/^Registro ·/)).toBeVisible();
  await page.getByRole('button', { name: 'Añadir ejercicio' }).first().click();
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('Press de banca con barra');
  await page.getByRole('button', { name: /^Press de banca con barra/ }).first().click();
  await page.getByRole('button', { name: /Añadir 1 ejercicio/ }).click();
  await page.getByLabel('Peso (kg)').first().fill('50');
  await page.getByLabel('Repeticiones', { exact: true }).first().fill('10');
  await page.getByRole('button', { name: 'Completar serie' }).first().click();
  // Al registrar a posteriori no arranca el descanso.
  await expect(page.getByRole('timer')).toHaveCount(0);
  await page.getByRole('button', { name: 'Finalizar', exact: true }).click();
  await expect(page.getByText('Duración del entreno')).toBeVisible();
  await page.getByRole('button', { name: 'Guardar entrenamiento' }).click();
  await expect(page).toHaveURL(/resumen/);
  // Cuenta en los anillos de la semana o en el historial, según si ayer fue de esta semana.
  await page.goto('/historial');
  await expect(page.getByRole('link', { name: /Entrenamiento/ }).first()).toBeVisible();
});

test('empezar por grupo muscular abre el buscador ya filtrado', async ({ page }) => {
  await onboard(page, 'skip');
  await page.getByRole('button', { name: /entreno libre/i }).first().click();
  await page.getByRole('button', { name: /^Entrenar Pecho/ }).click();
  await expect(page).toHaveURL(/\/entrenamiento$/);
  await expect(page.getByText('Pecho').first()).toBeVisible();
  // El buscador se abre solo, con el filtro del grupo activo.
  await expect(page.getByRole('searchbox', { name: 'Buscar ejercicio' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pecho', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Press de banca con barra/ }).first()).toBeVisible();
});
