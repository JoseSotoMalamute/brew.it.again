import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CafeLog } from '@/types'

const authState = vi.hoisted(() => ({ uid: 'owner' }))
const services = vi.hoisted(() => ({
  createCafeLog: vi.fn(),
  getCafeLog: vi.fn(),
  getCoffee: vi.fn(),
  listBagLogs: vi.fn(),
  listLogs: vi.fn(),
  setPreferredRecipe: vi.fn(),
  setPreferredRecipeVersion: vi.fn(),
  updateCafeLogReview: vi.fn(),
}))

vi.mock('@/app/AuthProvider', () => ({
  useAuth: () => ({ user: { uid: authState.uid }, profile: null }),
}))
vi.mock('@/lib/i18n', () => ({
  useLanguage: () => ({ language: 'es', t: (key: string) => key }),
  translateUserContent: vi.fn(),
}))
vi.mock('@/services/data', () => services)

import { ResultPage } from '@/pages/ResultPage'

const log: CafeLog = {
  id: 'log-1',
  userId: 'owner',
  username: 'owner',
  userDisplayName: 'Persona Café',
  userAvatarUrl: null,
  coffeeId: 'coffee-1',
  coffeeName: 'Volcán Osorno',
  roasterId: 'roaster-1',
  roasterName: 'Tostador',
  method: 'V60',
  brewedAt: '2026-07-16',
  activeBagId: null,
  blindTasting: false,
  coffeeDose: 30,
  waterAmount: 450,
  ratio: 15,
  temperature: 92,
  brewTimeSeconds: 180,
  recipeText: '',
  tastingMode: 'simple',
  overallRating: 4,
  repurchase: true,
  sweetness: 4,
  acidity: 3,
  body: 3,
  intensity: 3.5,
  fermentation: 1,
  flavorFamilies: ['Frutal'],
  descriptors: ['durazno'],
  personalNotes: 'Primera impresión.',
  parentCafeLogId: null,
  rootCafeLogId: null,
  replicationType: null,
  isPreferredRecipe: false,
  experimentId: null,
  experimentOption: null,
  visibility: 'public',
  status: 'published',
}

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/resultados/log-1']}>
        <Routes>
          <Route path="/resultados/:logId" element={<ResultPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('edición de evaluación en ResultPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authState.uid = 'owner'
    services.getCafeLog.mockResolvedValue(log)
    services.getCoffee.mockResolvedValue(null)
    services.listLogs.mockResolvedValue([log])
    services.listBagLogs.mockResolvedValue([])
    services.updateCafeLogReview.mockResolvedValue(undefined)
  })

  afterEach(cleanup)

  it('actualiza el mismo cafeLog con la nueva percepción sin crear otra preparación', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Editar evaluación' }))
    fireEvent.change(screen.getByLabelText('¿Cuánto te gustó?'), { target: { value: '4.5' } })
    fireEvent.change(screen.getByLabelText('Acidez'), { target: { value: '4' } })
    await user.click(screen.getByRole('button', { name: 'Cítrico' }))
    fireEvent.change(screen.getByLabelText('¿A qué te recordó?'), {
      target: { value: 'durazno, jazmín' },
    })
    fireEvent.change(screen.getByLabelText('Comentario personal'), {
      target: { value: 'Mejoró mucho al enfriarse.' },
    })
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() =>
      expect(services.updateCafeLogReview).toHaveBeenCalledWith('owner', 'log-1', {
        overallRating: 4.5,
        recipeRating: null,
        coffeeRating: null,
        repurchase: true,
        sweetness: 4,
        acidity: 4,
        body: 3,
        intensity: 3.5,
        fermentation: 1,
        flavorFamilies: ['Frutal', 'Cítrico'],
        descriptors: ['durazno', 'jazmín'],
        personalNotes: 'Mejoró mucho al enfriarse.',
      }),
    )
    expect(services.createCafeLog).not.toHaveBeenCalled()
  })

  it('no ofrece editar una evaluación ajena', async () => {
    authState.uid = 'other'
    renderPage()

    await screen.findByText('Volcán Osorno')
    expect(screen.queryByRole('button', { name: 'Editar evaluación' })).not.toBeInTheDocument()
  })
})
