import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const repository = vi.hoisted(() => ({
  deleteUserEquipment: vi.fn(),
  listUserEquipment: vi.fn(),
  saveUserEquipment: vi.fn(),
}))

vi.mock('@/app/AuthProvider', () => ({ useAuth: () => ({ user: { uid: 'owner' } }) }))
vi.mock('@/features/recipes/repository', () => repository)

import { EquipmentPage } from '@/pages/EquipmentPage'
import { LanguageProvider } from '@/lib/i18n'

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <LanguageProvider>
          <EquipmentPage />
        </LanguageProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('gestión de equipo propio', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    repository.listUserEquipment.mockResolvedValue([
      {
        id: 'kettle-main',
        userId: 'owner',
        type: 'kettle',
        brand: 'Hario',
        model: 'Buono',
        nickname: 'Principal',
        isDefault: true,
        isPublic: false,
        schemaVersion: 1,
      },
      {
        id: 'kettle-duplicate',
        userId: 'owner',
        type: 'kettle',
        brand: 'Hario',
        model: 'Buono',
        nickname: 'Duplicada',
        isDefault: false,
        isPublic: false,
        schemaVersion: 1,
      },
    ])
    repository.saveUserEquipment.mockResolvedValue('kettle-duplicate')
    repository.deleteUserEquipment.mockResolvedValue({ updatedSetupCount: 1 })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    })
  })
  afterEach(cleanup)

  it('edita una tetera sin crear otra y permite eliminar la duplicada', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Editar Duplicada' }))
    const nickname = screen.getByLabelText('Apodo')
    await user.clear(nickname)
    await user.type(nickname, 'Tetera de respaldo')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(repository.saveUserEquipment).toHaveBeenCalledTimes(1))
    const saved = repository.saveUserEquipment.mock.calls[0]![0]
    expect(saved).toMatchObject({
      id: 'kettle-duplicate',
      userId: 'owner',
      type: 'kettle',
      nickname: 'Tetera de respaldo',
      brand: 'Hario',
      model: 'Buono',
    })
    expect(saved).not.toHaveProperty('createdAt')

    await user.click(screen.getByRole('button', { name: 'Eliminar Duplicada' }))
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('no se puede deshacer'))
    await waitFor(() =>
      expect(repository.deleteUserEquipment).toHaveBeenCalledWith('owner', 'kettle-duplicate'),
    )
    expect(await screen.findByText('Equipo eliminado y retirado de 1 configuración.')).toBeVisible()
  })
})
