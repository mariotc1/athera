import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { createSessionToday, onboard } from './helpers';

test('10. exportar y restaurar datos', async ({ page }, testInfo) => {
  await onboard(page, 'skip', 'Copia');
  await createSessionToday(page, 'Sesión a respaldar', ['Remo con barra']);

  await page.goto('/perfil/datos');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar copia (.json)' }).click();
  const download = await downloadPromise;
  const file = testInfo.outputPath('copia.json');
  await download.saveAs(file);
  const json = JSON.parse(await readFile(file, 'utf8'));
  expect(json.format).toBe('athera-backup');
  expect(json.tables.scheduledSessions.length).toBe(1);

  // Borrar todo (doble confirmación).
  await page.getByRole('button', { name: 'Borrar todos los datos' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Borrar todo', exact: true }).click();
  await expect(page).toHaveURL(/bienvenida/);

  // Archivo inválido: se rechaza sin tocar nada.
  await page.goto('/bienvenida');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: /Ahora no/ }).click();
  await expect(page).not.toHaveURL(/bienvenida/);
  await page.goto('/perfil/datos');
  await page.getByLabel('Archivo de copia').setInputFiles({ name: 'malo.json', mimeType: 'application/json', buffer: Buffer.from('{"hola":1}') });
  await expect(page.getByText('no es una copia de seguridad de ATHÉRA válida')).toBeVisible();

  // Restaurar la copia sustituyendo los datos.
  await page.getByLabel('Archivo de copia').setInputFiles(file);
  await expect(page.getByText('Archivo válido')).toBeVisible();
  await page.getByRole('tab', { name: 'Sustituir' }).click();
  await page.getByRole('button', { name: 'Sustituir mis datos' }).click();
  await page.getByRole('button', { name: 'Sustituir', exact: true }).click();
  await expect(page.getByText(/Datos restaurados/)).toBeVisible();
  await page.goto('/plan');
  await expect(page.getByText('Sesión a respaldar')).toBeVisible();
  await page.goto('/perfil');
  await expect(page.getByText('Copia', { exact: true })).toBeVisible();
});
