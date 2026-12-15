import { test, expect } from '@playwright/test';

test('práctica: sin marcar temas solo entra la asignatura elegida; sin contenido avisa', async ({ page }) => {
  await page.goto('/examenes');
  const sel = page.locator('.ex-prac select');
  await sel.waitFor();
  await sel.selectOption('ef');
  await page.getByRole('button', { name: 'Simulacro por temas' }).click();
  await expect(page).toHaveURL(/\/examen\?n=20&temas=ef-/);
  const temas = new URL(page.url()).searchParams.get('temas')!.split(',');
  expect(temas.length).toBeGreaterThan(0);
  for (const t of temas) expect(t.startsWith('ef-')).toBe(true);
  await page.goto('/examenes');
  await page.locator('.ex-prac select').selectOption('od');
  await expect(page.getByText('Sin preguntas todavía')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Simulacro por temas' })).toHaveCount(0);
});
