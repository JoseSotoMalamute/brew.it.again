import { expect, test, type Page } from '@playwright/test'

async function signIn(page: Page, suffix: string) {
  await page.goto('/login')
  const popupPromise = page.waitForEvent('popup')
  await page.getByRole('button', { name: /Continuar con Google/ }).click()
  const popup = await popupPromise
  await popup.waitForLoadState('domcontentloaded')
  await popup.getByRole('button', { name: 'Add new account' }).click()
  const inputs = popup.locator('input')
  await inputs.nth(0).fill(`recipes.${suffix}@example.com`)
  if ((await inputs.count()) > 1) await inputs.nth(1).fill(`Recetas ${suffix}`)
  await popup.getByRole('button', { name: /sign in|iniciar sesión|acceder/i }).click()
  await page.getByLabel('Nombre visible').fill(`Recetas ${suffix}`)
  await page.getByLabel('Username').fill(`recipes_${suffix}`)
  await page.getByRole('button', { name: /Continuar/ }).click()
  await page.getByRole('button', { name: 'V60' }).click()
  await page.getByRole('button', { name: /Continuar/ }).click()
  await page
    .getByRole('button', { name: 'Frutal' })
    .evaluate((element) => (element as HTMLButtonElement).click(), undefined, { timeout: 2_000 })
    .catch(() => undefined)
  await page
    .getByRole('button', { name: 'Terminar' })
    .click({ timeout: 3_000 })
    .catch(() => undefined)
  await expect(page.getByRole('heading', { name: '¿Qué estás preparando hoy?' })).toBeVisible({
    timeout: 30_000,
  })
}

async function firebaseIdToken(page: Page) {
  return page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const request = indexedDB.open('firebaseLocalStorageDb')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const transaction = request.result.transaction('firebaseLocalStorage', 'readonly')
          const getAll = transaction.objectStore('firebaseLocalStorage').getAll()
          getAll.onerror = () => reject(getAll.error)
          getAll.onsuccess = () => {
            const record = (getAll.result as Array<{ value?: { stsTokenManager?: { accessToken?: string } } }>).find(
              (item) => item.value?.stsTokenManager?.accessToken,
            )
            const token = record?.value?.stsTokenManager?.accessToken
            if (!token) reject(new Error('No se encontró el token de Firebase Auth.'))
            else resolve(token)
          }
        }
      }),
  )
}

test.describe('repositorio autenticado de recetas', () => {
  test.skip(process.env.E2E_FIREBASE_EMULATORS !== 'true', 'Requiere Emulator Suite')

  test('edita y elimina una tetera duplicada sin romper su configuración', async ({ page }, testInfo) => {
    test.setTimeout(120_000)
    page.setDefaultTimeout(15_000)
    const suffix = `eq${testInfo.project.name.replace(/[^a-z0-9]/g, '').slice(0, 3)}`
    await signIn(page, suffix)

    await page.goto('/mi-cafelog/equipo')
    for (const nickname of ['Tetera principal E2E', 'Tetera duplicada E2E']) {
      await page.getByRole('button', { name: /Equipo/ }).click()
      await page.getByLabel('Tipo').selectOption('kettle')
      await page.getByLabel('Apodo').fill(nickname)
      await page.getByLabel('Marca').fill('Fellow')
      await page.getByLabel('Modelo').fill('Stagg EKG')
      await page.getByRole('button', { name: 'Guardar equipo' }).click()
      await expect(page.getByRole('heading', { name: nickname })).toBeVisible()
    }

    await page.goto('/mi-cafelog/configuraciones')
    await page.getByRole('button', { name: /Configuración/ }).click()
    await page.getByLabel('Nombre').fill('V60 con tetera duplicada')
    await page.getByLabel('Hervidor').selectOption({ label: 'Tetera duplicada E2E' })
    await page.getByRole('button', { name: 'Guardar configuración' }).click()
    await expect(page.getByText('1 equipos vinculados')).toBeVisible()

    await page.goto('/mi-cafelog/equipo')
    await page.getByRole('button', { name: 'Editar Tetera duplicada E2E' }).click()
    await page.getByLabel('Apodo').fill('Tetera respaldo E2E')
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByText('Equipo actualizado.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Tetera respaldo E2E' })).toBeVisible()

    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Eliminar Tetera respaldo E2E' }).click()
    await expect(page.getByText('Equipo eliminado y retirado de 1 configuración.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Tetera respaldo E2E' })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Tetera principal E2E' })).toBeVisible()

    await page.goto('/mi-cafelog/configuraciones')
    await expect(page.getByRole('heading', { name: 'V60 con tetera duplicada' })).toBeVisible()
    await expect(page.getByText('0 equipos vinculados')).toBeVisible()
  })

  test('crea, versiona, equipa y prepara una receta con BrewPlan', async ({ page }, testInfo) => {
    test.setTimeout(180_000)
    page.setDefaultTimeout(15_000)
    const suffix = `recipe${testInfo.project.name.replace(/[^a-z0-9]/g, '')}`
    await signIn(page, suffix)

    await page.goto('/mis-cafes?new=1')
    await page.getByRole('searchbox', { name: 'Buscar en el catálogo abierto' }).fill('Etiopía Bombe')
    await page
      .getByRole('button', { name: /Etiopía Bombe/ })
      .first()
      .click()
    await page.getByRole('button', { name: 'Añadir a Mis cafés' }).click()
    const prepare = page.locator('a[href^="/preparar?bag="]').first()
    await expect(prepare).toBeVisible()
    const prepareHref = await prepare.getAttribute('href')
    const bagId = new URL(prepareHref!, 'http://localhost').searchParams.get('bag')!
    await prepare.click()

    await expect(page.getByRole('heading', { name: '¿Qué estás preparando hoy?' })).toBeVisible()
    await page.getByRole('button', { name: 'Crear receta' }).click()
    await page.getByRole('link', { name: /Abrir constructor/ }).click()
    await page.getByLabel('Título de la receta').fill(`V60 E2E ${suffix}`)
    await page.getByRole('button', { name: 'Continuar' }).click()
    await page.getByRole('button', { name: 'Usar plantilla' }).click()
    await expect(page.getByLabel('Ratio calculado')).toHaveValue('1:16.67')
    await page.getByRole('button', { name: 'Continuar' }).click()
    await page.getByRole('button', { name: 'Duplicar paso' }).first().click()
    await page.getByRole('button', { name: 'Bajar paso' }).first().click()
    await page.getByRole('button', { name: 'Continuar' }).click()
    await page.getByRole('button', { name: 'Continuar' }).click()
    await page.getByLabel('Resumen del cambio').fill('Primera versión E2E.')
    await page.getByLabel('Visibilidad').selectOption('public')
    await page.getByLabel('Estado al publicar').selectOption('experimental')
    await page.getByRole('button', { name: 'Publicar receta' }).click()
    await expect(page).toHaveURL(/\/recetas\/(?!nueva)[^/?]+$/)
    await expect(page.getByRole('heading', { name: `V60 E2E ${suffix}` })).toBeVisible()
    const recipeUrl = page.url()

    await page.getByRole('link', { name: 'Crear nueva versión' }).click()
    await expect(page.getByText('Nueva versión').first()).toBeVisible()
    await page.getByRole('button', { name: 'Continuar' }).click()
    await page.getByLabel('Temperatura (°C)').fill('91')
    await page.getByRole('button', { name: 'Continuar' }).click()
    await page.getByRole('button', { name: 'Continuar' }).click()
    await page.getByRole('button', { name: 'Continuar' }).click()
    await page.getByLabel('Resumen del cambio').fill('Temperatura de 92 a 91 °C.')
    await page.getByRole('button', { name: 'Publicar nueva versión' }).click()
    await expect(page).toHaveURL(recipeUrl)
    await page.getByRole('link', { name: 'Historial' }).click()
    await expect(page.getByText('Temperatura de 92 a 91 °C.')).toBeVisible()

    await page.goto('/mi-cafelog/equipo')
    await page.getByRole('button', { name: /Equipo/ }).click()
    await page.getByLabel('Marca').fill('Timemore')
    await page.getByLabel('Modelo').fill('C3')
    await page.getByLabel('Sistema de ajuste').fill('Clicks')
    await page.getByRole('textbox', { name: 'Unidad', exact: true }).fill('click')
    await page.getByLabel('Referencia cero').fill('cierre suave')
    await page.getByRole('button', { name: 'Guardar equipo' }).click()
    await expect(page.getByText('Timemore C3').first()).toBeVisible()

    await page.goto('/mi-cafelog/configuraciones')
    await page.getByRole('button', { name: /Configuración/ }).click()
    await page.getByLabel('Nombre').fill('V60 E2E casa')
    await page.getByLabel('Molino').selectOption({ label: 'Timemore C3' })
    await page.getByRole('button', { name: 'Guardar configuración' }).click()
    await expect(page.getByText('V60 E2E casa')).toBeVisible()

    await page.goto(recipeUrl)
    await page.getByRole('link', { name: /Comenzar preparación/ }).click()
    await expect(page.getByRole('heading', { name: 'Ajusta la receta antes de preparar' })).toBeVisible()
    await page.getByRole('button', { name: 'Preparar esta versión' }).click()
    await expect(page.getByRole('heading', { name: '¿La prepararás ahora?' })).toBeVisible()
    await expect(page.getByLabel('Equipo usado (opcional)')).toHaveValue(/.+/)
    await page.getByRole('button', { name: /Ya la preparé · evaluar/ }).click()
    await expect(page.getByRole('heading', { name: '¿Cómo resultó esta taza?' })).toBeVisible()
    await expect(page.getByText('Preparación lista: evalúa el café y la receta')).toBeVisible()
    const sessionId = new URL(page.url()).searchParams.get('brewSession')!
    const token = await firebaseIdToken(page)
    const headers = { Authorization: `Bearer ${token}` }
    const bagResponse = await page.request.get(
      `http://127.0.0.1:8080/v1/projects/demo-cafelog/databases/(default)/documents/activeBags/${encodeURIComponent(bagId)}`,
      { headers },
    )
    expect(bagResponse.ok()).toBeTruthy()
    const bagDocument = (await bagResponse.json()) as {
      fields: { remainingWeightGrams: { integerValue?: string; doubleValue?: number } }
    }
    expect(
      Number(
        bagDocument.fields.remainingWeightGrams.integerValue ??
          bagDocument.fields.remainingWeightGrams.doubleValue,
      ),
    ).toBe(235)

    await page.getByRole('button', { name: /Continuar/ }).click()
    await expect(page.getByRole('heading', { name: 'Etiopía Bombe' })).toBeVisible()
    await page.getByRole('button', { name: /Ver resultado/ }).click()
    await expect(page).toHaveURL(new RegExp(`/resultados/brew-${sessionId}`))
    await expect(page.getByRole('heading', { name: /Esto te contó|Tres miradas/ })).toBeVisible()

    for (const collectionName of ['cafeLogs', 'brewAttempts']) {
      const response = await page.request.get(
        `http://127.0.0.1:8080/v1/projects/demo-cafelog/databases/(default)/documents/${collectionName}/brew-${sessionId}`,
        { headers },
      )
      expect(response.ok(), `${collectionName} debe existir`).toBeTruthy()
    }

    await page.goto(`/registrar?brewSession=${sessionId}&bag=${bagId}`)
    await page.getByRole('button', { name: /Continuar/ }).click()
    await expect(page.getByRole('heading', { name: 'Etiopía Bombe' })).toBeVisible()
    await page.getByRole('button', { name: /Ver resultado/ }).click()
    await expect(page).toHaveURL(new RegExp(`/resultados/brew-${sessionId}`))
    const retriedBagResponse = await page.request.get(
      `http://127.0.0.1:8080/v1/projects/demo-cafelog/databases/(default)/documents/activeBags/${encodeURIComponent(bagId)}`,
      { headers },
    )
    const retriedBagDocument = (await retriedBagResponse.json()) as typeof bagDocument
    expect(
      Number(
        retriedBagDocument.fields.remainingWeightGrams.integerValue ??
          retriedBagDocument.fields.remainingWeightGrams.doubleValue,
      ),
    ).toBe(235)
  })
})
