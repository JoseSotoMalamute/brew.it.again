import { expect, test } from '@playwright/test'

test('expone el repositorio de recetas y protege las acciones personales', async ({ page }) => {
  await page.goto('/recetas/explorar')
  await expect(page.getByRole('heading', { name: 'Explorar recetas' })).toBeVisible()
  await expect(page.getByPlaceholder('Receta u objetivo')).toBeVisible()
  await expect(page.getByLabel('Método')).toBeVisible()
  await page.goto('/recetas/nueva')
  await expect(page).toHaveURL(/\/login/)
  await page.goto('/preparar')
  await expect(page).toHaveURL(/\/login/)
})

test('las rutas públicas de receta no inventan contenido', async ({ page }) => {
  await page.goto('/recetas/no-existe')
  await expect(page.getByRole('heading', { name: 'Receta no encontrada' })).toBeVisible()
})
