import { expect, test } from '@playwright/test';
import { onboard } from './helpers';

test('planificar la semana con Atlas: preguntas, creación, explicación y guardado', async ({ page }) => {
  await onboard(page, 'skip');
  await page.getByRole('button', { name: 'Con Atlas' }).click();
  await expect(page).toHaveURL(/plan\/asistente/);
  const next = page.getByRole('button', { name: 'Continuar' });

  // 1. Objetivo: Atlas reacciona y propone cardio.
  await expect(page.getByRole('heading', { name: '¿Qué quieres conseguir?' })).toBeVisible();
  await page.getByRole('button', { name: /Perder grasa/ }).click();
  await expect(page.getByText(/te propongo 2 días/)).toBeVisible();
  await next.click();

  // 2. Días: el atajo reparte cuatro días.
  await expect(page.getByRole('heading', { name: '¿Qué días vas a entrenar?' })).toBeVisible();
  await page.getByRole('button', { name: '4 días' }).click();
  await expect(page.getByText(/Cuatro días/)).toBeVisible();
  // El séptimo día pide aceptar el riesgo; si se rechaza, no se marca.
  const week = page.getByRole('group', { name: 'Días de entreno' }).getByRole('button');
  const off = async () => {
    const out = [];
    for (const b of await week.all()) if ((await b.getAttribute('aria-pressed')) === 'false') out.push(b);
    return out;
  };
  let free = await off();
  for (const b of free.slice(0, -1)) await b.click();
  free = await off();
  await free[0]!.click();
  await expect(page.getByRole('alertdialog').or(page.getByRole('dialog'))).toContainText('¿Entrenar los 7 días?');
  await page.getByRole('button', { name: 'Mejor descanso uno' }).click();
  expect(await off()).toHaveLength(1);
  await page.getByRole('button', { name: '4 días' }).click();
  await next.click();

  // 3. Tiempo.
  await page.getByRole('radio', { name: '45' }).click();
  await expect(page.getByText(/45 min dan para/)).toBeVisible();
  await next.click();

  // 4. Lugar.
  await page.getByRole('button', { name: /Sin material/ }).click();
  await page.getByRole('button', { name: /Elijo mi material/ }).click();
  await page.getByRole('group', { name: 'Tu material' }).getByRole('button', { name: 'Barra' }).click();
  await expect(page.getByText('Solo usaré: peso corporal, barra.')).toBeVisible();
  await page.getByRole('button', { name: /En casa con material/ }).click();
  await next.click();

  // 5. Prioridades sobre la figura (o con sus chips).
  await page.getByRole('button', { name: 'Glúteos', exact: true }).last().click();
  await expect(page.getByText(/Prioridad a glúteos/)).toBeVisible();
  await next.click();

  // 6. Cardio: el recomendado viene marcado por el objetivo.
  await expect(page.getByRole('radio', { name: /^2/ })).toHaveAttribute('aria-checked', 'true');
  await next.click();

  // 7. Molestias.
  await page.getByRole('button', { name: 'Rodillas' }).click();
  await expect(page.getByText(/sin sentadillas ni zancadas/)).toBeVisible();
  await page.getByRole('button', { name: 'Crear mi semana' }).click();

  // Creación (se puede saltar) y resultado.
  await page.getByRole('button', { name: 'Saltar' }).click({ timeout: 2000 }).catch(() => undefined);
  await expect(page.getByRole('button', { name: 'Guardar mi semana' })).toBeVisible();
  await page.getByRole('button', { name: /¿Por qué así/ }).click();
  await expect(page.getByText(/días de descanso|día de descanso/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Guardar mi semana' }).click();
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByText(/Semana guardada/)).toBeVisible();
});
