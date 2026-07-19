import { expect, test } from '@playwright/test'

test('landing, catálogo comunitario real y ruta privada', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Prepara, compara y perfecciona tu café/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Cafés reales, añadidos por la comunidad' })).toBeVisible()
  await page.getByRole('link', { name: /Explorar la comunidad/ }).click()
  await expect(page.getByRole('heading', { name: 'Encuentra la edición que compraste' })).toBeVisible()
  await expect(page.getByLabel('Buscar cafés')).toBeVisible()
  await page.goto('/registrar')
  await expect(page).toHaveURL(/\/login/)
})

test('expone la metodología pública y sus límites', async ({ page }) => {
  await page.goto('/metodologia')
  await expect(page.getByRole('heading', { name: 'Datos claros para entender cada taza' })).toBeVisible()
  await expect(page.getByText('No confundimos correlación con causalidad.')).toBeVisible()
  await expect(page.getByText(/EY.*masa de bebida.*TDS.*dosis/i)).toBeVisible()
})

test('una ficha inexistente no inventa contenido', async ({ page }) => {
  await page.goto('/cafes/no-existe')
  await expect(page.getByRole('heading', { name: 'Café no encontrado' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Volver al catálogo' })).toBeVisible()
})

test('brew.it.again() ofrece instalación con instrucciones claras', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Instalar app' }).click()
  await expect(page.getByRole('dialog', { name: 'Abre brew.it.again() como una app' })).toBeVisible()
  await expect(page.getByText(/ábrela desde su nuevo icono/i)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Abre brew.it.again() como una app' })).toBeHidden()
})

test('conserva el aviso nativo de instalación al navegar', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    const prompt = new Event('beforeinstallprompt', { cancelable: true })
    Object.assign(prompt, {
      prompt: async () => sessionStorage.setItem('install-prompt-called', 'yes'),
      userChoice: Promise.resolve({ outcome: 'dismissed', platform: 'web' }),
    })
    window.dispatchEvent(prompt)
  })
  await page.getByRole('link', { name: 'Ingresar' }).click()
  await page.getByLabel('brew.it.again(), inicio').first().click()
  await page.getByRole('button', { name: 'Instalar app' }).click()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('install-prompt-called'))).toBe('yes')
  await expect(page.getByRole('dialog', { name: 'Abre brew.it.again() como una app' })).toBeHidden()
})
