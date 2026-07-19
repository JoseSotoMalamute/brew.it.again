import { expect, test, type Page } from '@playwright/test'

async function signIn(page: Page) {
  await page.goto('/login')
  const popupPromise = page.waitForEvent('popup')
  await page.getByRole('button', { name: /Continuar con Google/ }).click()
  const popup = await popupPromise
  await popup.waitForLoadState('domcontentloaded')
  await popup.getByRole('button', { name: 'Add new account' }).click()
  const inputs = popup.locator('input')
  await inputs.nth(0).fill('photo-import@example.com')
  if ((await inputs.count()) > 1) await inputs.nth(1).fill('Photo Import')
  await popup.getByRole('button', { name: /sign in|iniciar sesión|acceder/i }).click()
  await page.getByLabel('Nombre visible').fill('Photo Import')
  await page.getByLabel('Username').fill('photo_import')
  await page.getByRole('button', { name: /Continuar/ }).click()
  await page.getByRole('button', { name: 'V60' }).click()
  await page.getByRole('button', { name: /Continuar/ }).click()
  await page.getByRole('button', { name: 'Frutal' }).click().catch(() => undefined)
  if (!page.url().endsWith('/inicio')) await page.getByRole('button', { name: 'Terminar' }).click().catch(() => undefined)
}

test('photo import chooser is keyboard-accessible and responsive at 390, 768, and 1280 px', async ({ page }, testInfo) => {
  test.skip(process.env.E2E_FIREBASE_EMULATORS !== 'true' || testInfo.project.name !== 'chromium', 'Focused emulator-only responsive check')
  test.setTimeout(120_000)
  await signIn(page)
  await page.goto('/mis-cafes?new=1')
  const createNew = page.getByRole('button', { name: 'No aparece: crear ficha nueva' })
  await expect(createNew).toBeVisible()
  await createNew.click()
  await page.getByRole('button', { name: 'Añadir con una foto' }).click()

  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(page.getByRole('heading', { name: 'Selecciona o toma una fotografía' })).toBeVisible()
    await expect(page.getByText('Tomar una foto')).toBeVisible()
    await expect(page.getByText('Seleccionar fotografía')).toBeVisible()
    const overflow = await page.getByTestId('coffee-photo-import').evaluate((root) => Array.from(root.querySelectorAll<HTMLElement>('*'))
      .filter((element) => {
        const box = element.getBoundingClientRect()
        return box.right > window.innerWidth + 1 || box.left < -1
      })
      .slice(0, 8)
      .map((element) => ({ tag: element.tagName, text: element.textContent?.trim().slice(0, 80), className: element.className })))
    expect(overflow).toEqual([])
  }

  await page.keyboard.press('Tab')
  await expect(page.locator(':focus')).toBeVisible()
})
