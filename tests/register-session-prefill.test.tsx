import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BrewSession } from '@/features/brewprint'
import type { Coffee } from '@/types'

const data = vi.hoisted(() => ({
  createCafeLog: vi.fn(),
  getCafeLog: vi.fn(),
  listActiveBags: vi.fn(),
  listCoffees: vi.fn(),
}))
const brewSessions = vi.hoisted(() => ({
  getBrewSession: vi.fn(),
  linkBrewSessionResult: vi.fn(),
}))
const recipes = vi.hoisted(() => ({
  createRecipeBrewResult: vi.fn(),
  getBrewPlan: vi.fn(),
  getBrewSetup: vi.fn(),
  listUserEquipment: vi.fn(),
}))

vi.mock('@/app/AuthProvider', () => ({
  useAuth: () => ({
    user: { uid: 'owner' },
    profile: { username: 'owner', displayName: 'Persona Café', avatarUrl: null },
  }),
}))
vi.mock('@/lib/i18n', () => ({ useLanguage: () => ({ language: 'es' }) }))
vi.mock('@/services/data', () => data)
vi.mock('@/features/brewprint/services/brewSessionRepository', () => brewSessions)
vi.mock('@/features/recipes/repository', () => recipes)

import { registerDraftKey } from '@/lib/register-draft'
import { RegisterPage } from '@/pages/RegisterPage'

const coffee = {
  id: 'coffee-1',
  name: 'Volcán Osorno',
  nameNormalized: 'volcan osorno',
  roasterId: 'roaster-1',
  roasterName: 'Tostador',
  country: 'Chile',
  varieties: [],
  process: 'Lavado',
  roastLevel: 'Medio',
  roasterFlavorNotes: [],
  description: '',
  availabilityStatus: 'available',
  verificationStatus: 'verified',
  createdByUid: 'seed',
  searchKeywords: [],
} satisfies Coffee

const session: BrewSession = {
  id: 'session-a',
  userId: 'owner',
  coffeeId: coffee.id,
  recipeId: 'legacy-cafelog-base',
  recipeVersionId: 'legacy-cafelog-base',
  mode: 'timer_only',
  status: 'completed',
  actualDurationSeconds: 180,
  targetTotalWaterGrams: 250,
  confirmedFinalMassGrams: 250,
  events: [],
  measurementSource: 'timer_only',
  protocolSnapshot: {
    id: 'protocol-legacy',
    recipeId: 'legacy-cafelog-base',
    recipeVersionId: 'legacy-cafelog-base',
    method: 'V60',
    title: 'V60 dulce',
    coffeeDoseGrams: 15,
    totalWaterGrams: 250,
    waterTemperatureC: 93,
    targetDurationSeconds: 180,
    steps: [],
    schemaVersion: 1,
  },
  currentStepIndex: 0,
  accumulatedElapsedMs: 180_000,
  analysisMethodVersion: 'brewprint-phase1-v1',
  schemaVersion: 1,
  createdAt: '2026-07-16T12:00:00.000Z',
  updatedAt: '2026-07-16T12:03:00.000Z',
}

function renderPage(entry = '/registrar?brewSession=session-a') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/registrar" element={<RegisterPage />} />
          <Route path="*" element={<div>navegación terminada</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('RegisterPage desde una BrewSession', () => {
  beforeEach(() => {
    cleanup()
    localStorage.clear()
    vi.clearAllMocks()
    data.listCoffees.mockResolvedValue([coffee])
    data.listActiveBags.mockResolvedValue([])
    data.getCafeLog.mockResolvedValue(null)
    data.createCafeLog.mockResolvedValue('log-1')
    brewSessions.getBrewSession.mockResolvedValue(session)
    brewSessions.linkBrewSessionResult.mockResolvedValue(undefined)
    recipes.getBrewPlan.mockResolvedValue(null)
    recipes.getBrewSetup.mockResolvedValue(null)
    recipes.listUserEquipment.mockResolvedValue([])
    recipes.createRecipeBrewResult.mockResolvedValue('attempt-1')
  })

  afterEach(cleanup)

  it('separa borradores normales, por sesión y por receta padre', () => {
    expect(registerDraftKey(null, null)).toBe('cafelog:create-draft-v2')
    expect(registerDraftKey('session-a', 'parent-a')).toBe('cafelog:create-draft-v2:brew-session:session-a')
    expect(registerDraftKey(null, 'parent-a')).toBe('cafelog:create-draft-v2:parent:parent-a')
  })

  it('recupera solo el borrador de la taza, conserva temperatura y borra esa clave al guardar', async () => {
    const currentKey = registerDraftKey(session.id, null)
    const otherKey = registerDraftKey('session-b', null)
    localStorage.setItem(currentKey, JSON.stringify({ personalNotes: 'Borrador de la taza A' }))
    localStorage.setItem(otherKey, JSON.stringify({ personalNotes: 'No pertenece a esta taza' }))

    const user = userEvent.setup()
    renderPage()

    await screen.findByText('Preparación lista: evalúa el café y la receta')
    expect(screen.getByLabelText('Comentario personal')).toHaveValue('Borrador de la taza A')

    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await screen.findByText('Tu taza, en contexto')
    await user.click(screen.getByRole('button', { name: 'Ver resultado' }))

    await waitFor(() =>
      expect(data.createCafeLog).toHaveBeenCalledWith(
        expect.objectContaining({
          coffeeId: coffee.id,
          coffeeDose: 15,
          waterAmount: 250,
          temperature: 93,
          brewTimeSeconds: 180,
          personalNotes: 'Borrador de la taza A',
        }),
        session.id,
      ),
    )
    await waitFor(() => expect(localStorage.getItem(currentKey)).toBeNull())
    expect(localStorage.getItem(otherKey)).toBe(JSON.stringify({ personalNotes: 'No pertenece a esta taza' }))
  })

  it('mantiene el flujo rápido y los datos de sesión aunque provenga de una receta anterior', async () => {
    data.getCafeLog.mockResolvedValue({
      id: 'parent-a',
      method: 'Chemex',
      coffeeDose: 99,
      waterAmount: 999,
      temperature: 70,
      brewTimeSeconds: 999,
      grindSetting: 'parent-setting',
      rootCafeLogId: null,
    })

    const user = userEvent.setup()
    renderPage('/registrar?brewSession=session-a&parent=parent-a')

    await screen.findByText('Preparación lista: evalúa el café y la receta')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await screen.findByText('Tu taza, en contexto')
    await user.click(screen.getByRole('button', { name: 'Ver resultado' }))

    await waitFor(() =>
      expect(data.createCafeLog).toHaveBeenCalledWith(
        expect.objectContaining({
          parentCafeLogId: 'parent-a',
          coffeeDose: 15,
          waterAmount: 250,
          temperature: 93,
          brewTimeSeconds: 180,
        }),
        session.id,
      ),
    )
  })
})
