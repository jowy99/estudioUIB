import { test, expect } from '@playwright/test';

test('práctica: selector asignatura y cuadrícula de temas', async ({ page }) => {
  await page.goto('/examenes');

  // Abrir selector de asignatura y elegir 'ef' (Educació Física)
  await page.locator('.ex-modos button.asb').click();
  await page.locator('.ex-modos .asb-m .opc', { hasText: 'Educació' }).click();
  await expect(page.locator('.ex-modos .asb')).toContainText('Educació Física');

  // Ir a simulacro por temas
  await page.getByRole('button', { name: 'Simulacro por temas' }).click();
  await expect(page).toHaveURL(/\/examen\?n=20&temas=ef-/);
  const temas = new URL(page.url()).searchParams.get('temas')!.split(',');
  expect(temas.length).toBeGreaterThan(0);
  for (const t of temas) expect(t.startsWith('ef-')).toBe(true);

  // Volver y probar con 'od' (sin preguntas)
  await page.goto('/examenes');
  await page.locator('.ex-modos button.asb').click();
  // 'od' debe aparecer deshabilitado
  await expect(page.locator('.ex-modos .asb-m .opc', { hasText: 'OB' })).toBeDisabled();
});
