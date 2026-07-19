import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider, useLanguage } from '@/lib/i18n'

function TestComponent() {
  const { language, setLanguage, t } = useLanguage()
  return (
    <div>
      <span data-testid="lang">{language}</span>
      <span data-testid="title">{t('common.save')}</span>
      <button onClick={() => setLanguage('es')}>Set ES</button>
      <button onClick={() => setLanguage('en')}>Set EN</button>
      <button onClick={() => setLanguage('brewpp')}>Set Brew++</button>
    </div>
  )
}

function renderWithProvider() {
  return render(
    <LanguageProvider>
      <TestComponent />
    </LanguageProvider>
  )
}

describe('i18n - Idioma Brew++', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('font-mono-active')
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('es-ES')
  })

  afterEach(cleanup)

  it('soporta e inicializa en español por defecto', () => {
    renderWithProvider()
    expect(screen.getByTestId('lang').textContent).toBe('es')
    expect(screen.getByTestId('title').textContent).toBe('Guardar')
  })

  it('permite cambiar a inglés', async () => {
    const user = userEvent.setup()
    renderWithProvider()

    await user.click(screen.getByRole('button', { name: 'Set EN' }))
    expect(screen.getByTestId('lang').textContent).toBe('en')
    expect(screen.getByTestId('title').textContent).toBe('Save')
    expect(localStorage.getItem('brewitagain-lang')).toBe('en')
  })

  it('muestra onboarding la primera vez que se selecciona Brew++ y permite confirmarlo', async () => {
    const user = userEvent.setup()
    renderWithProvider()

    // Intentar cambiar a Brew++
    await user.click(screen.getByRole('button', { name: 'Set Brew++' }))

    // Debería mostrar el modal de onboarding
    expect(screen.getByText('language = Brew++;')).toBeVisible()
    expect(screen.getByText('continue();')).toBeVisible()
    expect(screen.getByText('switchLanguage();')).toBeVisible()

    // Confirmar onboarding
    await user.click(screen.getByRole('button', { name: 'continue();' }))

    // El idioma ahora debe ser brewpp
    expect(screen.getByTestId('lang').textContent).toBe('brewpp')
    expect(screen.getByTestId('title').textContent).toBe('save();')
    expect(localStorage.getItem('brewitagain-lang')).toBe('brewpp')
    expect(localStorage.getItem('brewpp-onboarding-shown')).toBe('true')

    // Verificamos que se haya añadido la clase de tipografía monoespaciada y selectores semánticos
    expect(document.documentElement.classList.contains('font-mono-active')).toBe(true)
    expect(document.documentElement.classList.contains('language-brewpp')).toBe(true)
    expect(document.documentElement.getAttribute('data-language')).toBe('brewpp')
  })

  it('permite cancelar el onboarding de Brew++ y volver al idioma anterior', async () => {
    const user = userEvent.setup()
    renderWithProvider()

    // Cambiar a inglés primero
    await user.click(screen.getByRole('button', { name: 'Set EN' }))
    expect(screen.getByTestId('lang').textContent).toBe('en')

    // Intentar cambiar a Brew++
    await user.click(screen.getByRole('button', { name: 'Set Brew++' }))
    expect(screen.getByText('language = Brew++;')).toBeVisible()

    // Cancelar onboarding
    await user.click(screen.getByRole('button', { name: 'switchLanguage();' }))

    // El idioma debe volver a ser inglés
    expect(screen.getByTestId('lang').textContent).toBe('en')
    expect(screen.getByTestId('title').textContent).toBe('Save')
    expect(localStorage.getItem('brewitagain-lang')).toBe('en')
    expect(localStorage.getItem('brewpp-onboarding-shown')).not.toBe('true')
    expect(document.documentElement.classList.contains('font-mono-active')).toBe(false)
    expect(document.documentElement.classList.contains('language-brewpp')).toBe(false)
    expect(document.documentElement.getAttribute('data-language')).toBe('en')
  })

  it('no muestra el onboarding si ya fue aceptado anteriormente', async () => {
    localStorage.setItem('brewpp-onboarding-shown', 'true')
    const user = userEvent.setup()
    renderWithProvider()

    await user.click(screen.getByRole('button', { name: 'Set Brew++' }))

    // Debería cambiar directamente sin mostrar modal
    expect(screen.queryByText('language = Brew++;')).toBeNull()
    expect(screen.getByTestId('lang').textContent).toBe('brewpp')
    expect(screen.getByTestId('title').textContent).toBe('save();')
  })
})
