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
  // Un día libre pregunta qué entrenas y parte de ahí.
  await page.getByRole('button', { name: 'Añadir sesión el Martes' }).click();
  await page.getByRole('button', { name: /^Pierna/ }).click();
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Pierna');
  await page.getByLabel('Nombre', { exact: true }).fill('Pierna fuerte');
  await page.getByRole('button', { name: 'Añadir ejercicios' }).click();
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('sentadilla con barra');
  await page.getByRole('button', { name: /^Sentadilla con barra/ }).click();
  await page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('prensa');
  await page.getByRole('button', { name: /^Prensa de piernas/ }).click();
  await page.getByRole('button', { name: 'Añadir 2 ejercicios' }).click();
  // Reordenar con controles accesibles, en la hoja de cada ejercicio.
  await page.getByRole('button', { name: 'Ajustar Sentadilla con barra' }).click();
  await page.getByRole('button', { name: 'Bajar' }).click();
  await page.getByRole('button', { name: 'Listo' }).click();
  await page.getByRole('button', { name: 'Guardar sesión' }).click();
  await expect(page.getByText('Pierna fuerte')).toBeVisible();
  await page.getByRole('button', { name: 'Guardar mi semana' }).click();
  await expect(page).toHaveURL(/\/plan$/);
  await page.getByRole('link', { name: /Editar mi semana tipo/ }).click();
  // La sesión de la semana tipo (si cae hoy, Plan también la enseña durante la transición).
  await page.locator('a[href^="/plan/editor"]', { hasText: 'Pierna fuerte' }).click();
  // Se guardó con el orden cambiado: la prensa va primero.
  const rows = page.getByRole('button', { name: /^Ajustar / });
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toHaveAccessibleName('Ajustar Prensa de piernas');
});

test('«Crear mi plan» al final del onboarding abre el asistente sin pasar por el inicio', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Empezar' }).click();
  // iPhone desde Safari: primero se pide instalar (Safari y la app no comparten datos).
  await expect(page.getByText(/llévame a tu pantalla de inicio/)).toBeVisible();
  await page.getByRole('button', { name: 'Seguir en Safari por ahora' }).click();
  await page.getByRole('button', { name: 'Saltar' }).click();
  await page.getByRole('button', { name: 'Prefiero no decirlo' }).click();
  await page.getByRole('button', { name: 'Crear mi semana con Atlas' }).click();
  await expect(page).toHaveURL(/plan\/asistente/);
  // El tour no aparece fuera del inicio.
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('Plan sin semana: dos caminos, el ejemplo para aprender y Atlas propone ejercicios', async ({ page }) => {
  await onboard(page, 'skip');
  await page.goto('/plan');
  await expect(page.getByRole('button', { name: /Crear mi plan con Atlas/ })).toBeVisible();
  // Sin plan, solo las opciones para crearlo: ni calendario ni biblioteca.
  await expect(page.getByRole('tablist', { name: 'Días de la semana' })).toHaveCount(0);

  // El ejemplo se carga, Atlas lo explica y se puede quitar.
  await page.getByRole('button', { name: 'Ver un plan de ejemplo' }).click();
  await expect(page.getByText('Esto es un ejemplo.')).toBeVisible();
  await page.getByRole('button', { name: 'Quitar ejemplo' }).click();
  await page.getByRole('alertdialog').or(page.getByRole('dialog')).getByRole('button', { name: 'Quitar ejemplo' }).click();
  await expect(page.getByRole('button', { name: /A mi manera/ })).toBeVisible();

  // A mano: un día libre → «Tirón» → Atlas propone los ejercicios.
  await page.getByRole('button', { name: /A mi manera/ }).click();
  await page.getByRole('button', { name: 'Añadir sesión el Lunes' }).click();
  await page.getByRole('button', { name: /^Tirón/ }).click();
  await page.getByRole('button', { name: 'Proponer ejercicios' }).click();
  expect(await page.getByRole('button', { name: /^Ajustar / }).count()).toBeGreaterThanOrEqual(3);
  await page.getByRole('button', { name: 'Guardar sesión' }).click();
  await expect(page.getByRole('link', { name: /^Tirón/ })).toBeVisible();
});

test('en un día de descanso se añade una sesión solo para ese día por defecto', async ({ page }) => {
  await onboard(page, 'demo');
  await page.goto('/plan');
  // El domingo de la semana que viene es descanso en el plan de ejemplo.
  await page.getByRole('button', { name: 'Semana siguiente' }).click();
  await page.getByRole('tab', { name: /^Domingo/ }).click();
  await expect(page.getByText('Recuperar también es entrenar.')).toBeVisible();
  await page.getByRole('button', { name: /^Añadir sesión el/ }).click();
  await expect(page.getByRole('radio', { name: /Solo este día/ })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: /^Cardio/ }).click();
  await expect(page).toHaveURL(/plan\/editor\?date=.*preset=cardio/);
});

test('al eliminar el plan activo se vuelve a Plan semanal con las opciones para crear otro', async ({ page }) => {
  await onboard(page, 'demo');
  await page.goto('/plan/semanal');
  await page.getByRole('button', { name: 'Usarlo como mío' }).click();
  await page.getByRole('button', { name: 'Eliminar plan', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar plan' }).click();
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Plan semanal' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Crear mi plan con Atlas/ })).toBeVisible();
});

test('editar una sesión del plan pregunta si es solo ese día o todo el plan, y el cambio puntual se deshace', async ({ page }) => {
  await onboard(page, 'demo');
  await page.goto('/plan?semana=' + (await page.evaluate(() => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })));
  await page.locator('a[href^="/plan/sesion/"]').first().click();
  await page.getByRole('link', { name: 'Editar sesión' }).click();
  await page.getByLabel('Nombre', { exact: true }).fill('Sesión corta');
  await page.getByRole('button', { name: 'Guardar sesión' }).click();
  await expect(page.getByRole('dialog', { name: '¿Dónde guardas los cambios?' })).toBeVisible();
  await page.getByRole('button', { name: /^Solo el/ }).click();
  await expect(page.getByText('Cambiada solo este día')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Sesión corta' })).toBeVisible();
  await page.getByRole('button', { name: 'Volver a la del plan' }).click();
  await expect(page.getByText('Cambiada solo este día')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Sesión corta' })).toHaveCount(0);
});
