import { expect, test } from '@playwright/test'

test.describe('laboratorio autenticado', () => {
  test.skip(process.env.E2E_FIREBASE_EMULATORS !== 'true', 'Requiere Emulator Suite')

  test('café en uso, cata sin pistas, revelación y viaje', async ({ page }, testInfo) => {
    test.setTimeout(240_000)
    page.setDefaultTimeout(15_000)
    const suffix = testInfo.project.name.replace(/[^a-z0-9]/g, '')
    await page.goto('/login')
    const popupPromise = page.waitForEvent('popup')
    await page.getByRole('button', { name: /Continuar con Google/ }).click()
    const popup = await popupPromise
    await popup.waitForLoadState('domcontentloaded')
    await popup.getByRole('button', { name: 'Add new account' }).click()
    const inputs = popup.locator('input')
    await expect(inputs.first()).toBeVisible()
    await inputs.nth(0).fill(`e2e.${suffix}@example.com`)
    if ((await inputs.count()) > 1) await inputs.nth(1).fill(`CafeLog ${suffix}`)
    await popup.getByRole('button', { name: /sign in|iniciar sesión|acceder/i }).click()

    await expect(page).toHaveURL(/\/onboarding/)
    await page.getByLabel('Nombre visible').fill(`CafeLog ${suffix}`)
    await page.getByLabel('Username').fill(`cafelog_${suffix}`)
    await page.getByRole('button', { name: /Continuar/ }).click()
    await page.getByRole('button', { name: 'V60' }).click()
    await page.getByRole('button', { name: /Continuar/ }).click()
    await page
      .getByRole('button', { name: 'Frutal' })
      .evaluate((element) => (element as HTMLButtonElement).click(), undefined, { timeout: 2_000 })
      .catch(() => undefined)
    if (!page.url().endsWith('/inicio')) {
      await page
        .getByRole('button', { name: 'Terminar' })
        .evaluate((element) => (element as HTMLButtonElement).click(), undefined, { timeout: 2_000 })
        .catch(() => undefined)
    }

    await expect(page.getByRole('heading', { name: '¿Qué estás preparando hoy?' })).toBeVisible()
    await expect(page).toHaveURL(/\/inicio/)
    await expect(page.getByRole('link', { name: 'Añadir café', exact: true }).first()).toHaveAttribute(
      'href',
      '/mis-cafes?new=1',
    )
    await page.goto('/mis-cafes?new=1')
    await page.getByRole('button', { name: 'No aparece: crear ficha nueva' }).click()
    await page.getByLabel('Nombre del café').fill(`Café E2E ${suffix}`)
    await page.getByRole('textbox', { name: 'Tostador', exact: true }).fill('Tostador E2E')
    await page.getByRole('textbox', { name: /País de origen/ }).fill('Chile')
    await page.getByRole('textbox', { name: /País de tostado/ }).fill('Chile')
    await page.getByLabel('Mes de tueste').fill('2026-07')
    await page.getByRole('textbox', { name: /Proceso/ }).fill('Lavado')
    await page.getByRole('button', { name: 'Añadir a Mis cafés' }).click()
    await expect(page.getByText(`Café E2E ${suffix}`).first()).toBeVisible()
    const prepareHref = await page.locator('a[href^="/preparar?bag="]').first().getAttribute('href')
    await page.goto(prepareHref!.replace('/preparar', '/registrar'))

    await page.getByText('Probar sin pistas').click()
    await page.getByRole('button', { name: /Continuar/ }).click()
    await expect(page.locator('input[type="range"]').first()).toHaveAttribute('step', '0.5')
    await page.getByRole('button', { name: 'Frutal' }).click()
    await page.getByLabel('¿A qué te recordó?').fill('Pomelo, Miel')
    await page.getByRole('button', { name: /Añadir detalles de preparación/ }).click()
    await page.getByRole('button', { name: /Continuar/ }).click()
    await page.getByLabel('Dosis de café (g)').fill('15')
    await page.getByLabel('Agua (g)').fill('250')
    await page.getByLabel('Temperatura (°C)').fill('92')
    await page.getByLabel('Tiempo total (segundos)').fill('180')
    await page
      .getByLabel('Patrón de vertidos')
      .fill('00:00 bloom hasta 50 g; 00:45 hasta 150 g; 01:30 hasta 250 g; 02:00 drawdown')
    await page.getByRole('button', { name: /Continuar/ }).click()
    await page.getByRole('button', { name: /Ver resultado/ }).click()

    await expect(page.getByRole('heading', { name: 'Tres miradas sobre una misma taza' })).toBeVisible()
    const originalLogId = page.url().split('/').at(-1)!
    await expect(page.getByText('Lo declarado por el tostador')).toBeVisible()
    await page.getByRole('button', { name: 'Mi receta para este café' }).click()
    await page.getByRole('link', { name: /Ver viaje de calibración/ }).click()
    await expect(page.getByRole('heading', { name: `Café E2E ${suffix}` })).toBeVisible()
    await expect(page.getByText('Intento 1').first()).toBeVisible()

    await test.step('BrewPrint solo timer sin curva de masa observada y CafeLog prellenado', async () => {
      await page.goto(`/preparar/${originalLogId}`)
      await expect(page.getByRole('heading', { name: '¿La prepararás ahora?' })).toBeVisible()
      await page.getByText('Opciones de la guía').click()
      await page.getByText('Cuenta regresiva 3–2–1').click()
      await page.getByRole('button', { name: 'Preparar ahora con guía' }).click()
      await expect(page.getByLabel('Live')).toBeVisible()
      const sessionId = page.url().split('/').at(-1)!
      for (let index = 0; index < 3; index += 1) {
        await page.getByRole('button', { name: 'Iniciar vertido' }).click()
        await page.getByRole('button', { name: 'Detener vertido' }).click()
      }
      await page.getByRole('button', { name: 'Iniciar drawdown' }).click()
      await page.getByRole('button', { name: 'Terminar drawdown' }).click()
      await expect(page.getByRole('heading', { name: '¿Cómo resultó esta taza?' })).toBeVisible()
      await expect(page.getByText('Preparación lista: evalúa el café y la receta')).toBeVisible()
      const persisted = await page.evaluate(
        async (id) =>
          new Promise<Record<string, unknown> | null>((resolve, reject) => {
            const request = indexedDB.open('cafelog-brewprint', 1)
            request.onerror = () => reject(request.error)
            request.onsuccess = () => {
              const get = request.result
                .transaction('brewSessions', 'readonly')
                .objectStore('brewSessions')
                .get(id)
              get.onerror = () => reject(get.error)
              get.onsuccess = () => resolve(get.result as Record<string, unknown> | null)
            }
          }),
        sessionId,
      )
      expect(persisted).toMatchObject({ session: { status: 'completed' } })
      await page.goto(`/brewprint/${sessionId}`)
      await expect(page.getByRole('heading', { name: 'Tu BrewPrint' })).toBeVisible()
      await expect(page.getByText('Esta preparación no contiene medición de masa.').first()).toBeVisible()
      await expect(page.getByText('Adherencia de masa')).toHaveCount(0)
      await page.getByRole('link', { name: '¿Cómo resultó la taza?' }).click()
      await expect(page.getByText('Preparación lista: evalúa el café y la receta')).toBeVisible()
      await page.getByRole('button', { name: /Continuar/ }).click()
      await page.getByRole('button', { name: /Ver resultado/ }).click()
      await expect(page.getByRole('heading', { name: /Esto te contó|Tres miradas/ })).toBeVisible()
    })

    await test.step('BrewPrint con balanza manual, recuperación y comparación anterior', async () => {
      await page.goto(`/preparar/${originalLogId}`)
      await page.getByText('Opciones de la guía').click()
      await page.getByRole('button', { name: 'Balanza manual' }).click()
      await page.getByText('Cuenta regresiva 3–2–1').click()
      await page.getByRole('button', { name: 'Preparar ahora con guía' }).click()
      await expect(page.getByLabel('Live')).toBeVisible()
      const sessionId = page.url().split('/').at(-1)!
      await page.getByRole('button', { name: 'Pausar' }).click()
      await page.reload()
      await expect(page.getByRole('button', { name: 'Reanudar' })).toBeVisible()
      await page.getByRole('button', { name: 'Reanudar' }).click()
      for (const mass of ['52', '148', '253']) {
        await page.getByRole('button', { name: 'Iniciar vertido' }).click()
        await page.getByRole('button', { name: 'Detener vertido' }).click()
        await page.getByLabel('Masa real confirmada (g)').fill(mass)
        await page.getByRole('button', { name: 'Alcancé este peso' }).click()
      }
      await page.getByRole('button', { name: 'Iniciar drawdown' }).click()
      await page.getByRole('button', { name: 'Terminar drawdown' }).click()
      await expect(page.getByRole('heading', { name: '¿Cómo resultó esta taza?' })).toBeVisible()
      await expect(page.getByText('Preparación lista: evalúa el café y la receta')).toBeVisible()
      await page.goto(`/brewprint/${sessionId}`)
      await expect(page.getByRole('heading', { name: 'Tu BrewPrint' })).toBeVisible()
      await expect(page.getByText('Reconstrucción desde checkpoints manuales')).toBeVisible()
      await expect(page.getByText('Adherencia de masa')).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Caudal entre checkpoints' })).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Intento anterior' })).toBeVisible()
    })

    await test.step('aborta conservando eventos', async () => {
      await page.goto(`/preparar/${originalLogId}`)
      await page.getByText('Opciones de la guía').click()
      await page.getByText('Cuenta regresiva 3–2–1').click()
      await page.getByRole('button', { name: 'Preparar ahora con guía' }).click()
      page.once('dialog', (dialog) => dialog.accept())
      await page.getByRole('button', { name: 'Abortar' }).click()
      await expect(page.getByRole('heading', { name: 'Preparación abortada' })).toBeVisible()
    })
  })
})
