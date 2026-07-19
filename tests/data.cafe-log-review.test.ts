import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CafeLogReviewChanges } from '@/services/data'

const firestore = vi.hoisted(() => {
  const timestamp = { kind: 'server-timestamp' }
  const transaction = {
    get: vi.fn(),
    update: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
  }
  return {
    timestamp,
    transaction,
    doc: vi.fn((_database: unknown, collectionName: string, id: string) => ({
      id,
      path: `${collectionName}/${id}`,
    })),
    runTransaction: vi.fn(async (_database: unknown, callback: (tx: typeof transaction) => unknown) =>
      callback(transaction),
    ),
    serverTimestamp: vi.fn(() => timestamp),
  }
})

vi.mock('@/firebase/client', () => ({ db: { name: 'test-db' } }))
vi.mock('firebase/firestore', () => ({
  addDoc: vi.fn(),
  collection: vi.fn(),
  deleteDoc: vi.fn(),
  doc: firestore.doc,
  getCountFromServer: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  limit: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  runTransaction: firestore.runTransaction,
  serverTimestamp: firestore.serverTimestamp,
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  where: vi.fn(),
  writeBatch: vi.fn(),
}))

import { updateCafeLogReview } from '@/services/data'

const changes = {
  overallRating: 4.5,
  repurchase: true,
  sweetness: 4,
  acidity: 3.5,
  body: 3,
  intensity: 4,
  fermentation: 1,
  flavorFamilies: ['Frutal', 'Cítrico'],
  descriptors: ['durazno', 'jazmín'],
  personalNotes: 'Mejoró al enfriarse.',
} satisfies CafeLogReviewChanges

describe('updateCafeLogReview', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    firestore.transaction.update.mockImplementation(() => undefined)
    firestore.transaction.get.mockImplementation(async (ref: { path: string }) => ({
      exists: () => ref.path === 'cafeLogs/log-1',
      data: () => (ref.path === 'cafeLogs/log-1' ? { userId: 'owner' } : {}),
    }))
  })

  it('actualiza la evaluación existente y conserva identidad y creación fuera del payload', async () => {
    await updateCafeLogReview('owner', 'log-1', changes)

    expect(firestore.doc).toHaveBeenCalledWith({ name: 'test-db' }, 'cafeLogs', 'log-1')
    expect(firestore.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'cafeLogs/log-1' }),
      {
        ...changes,
        recipeRating: null,
        coffeeRating: null,
        updatedAt: firestore.timestamp,
      },
    )
    const written = firestore.transaction.update.mock.calls[0]?.[1]
    expect(written).not.toHaveProperty('userId')
    expect(written).not.toHaveProperty('createdAt')
    expect(firestore.doc).not.toHaveBeenCalledWith({ name: 'test-db' }, 'brewAttempts', expect.anything())
  })

  it('sincroniza el intento y la evaluación determinísticos sin crear documentos', async () => {
    firestore.transaction.get.mockImplementation(async (ref: { path: string }) => ({
      exists: () => ['cafeLogs/brew-session', 'brewSessions/session'].includes(ref.path),
      data: () =>
        ref.path === 'brewSessions/session'
          ? { userId: 'owner', brewAttemptId: 'brew-session' }
          : { userId: 'owner' },
    }))

    await updateCafeLogReview('owner', 'brew-session', changes)

    expect(firestore.transaction.update).toHaveBeenCalledTimes(3)
    expect(firestore.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'brewAttempts/brew-session' }),
      {
        overallPreference: 4.5,
        recipeRating: null,
        coffeeRating: null,
        flavorFamilies: ['Frutal', 'Cítrico'],
        descriptors: ['durazno', 'jazmín'],
        personalNotes: 'Mejoró al enfriarse.',
        updatedAt: firestore.timestamp,
      },
    )
    expect(firestore.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'recipeEvaluations/owner_brew-session' }),
      {
        overallPreference: 4.5,
        recipeRating: null,
        comment: 'Mejoró al enfriarse.',
        updatedAt: firestore.timestamp,
      },
    )
    expect(firestore.transaction.set).not.toHaveBeenCalled()
    expect(firestore.transaction.delete).not.toHaveBeenCalled()
    expect(firestore.transaction.get).not.toHaveBeenCalledWith(
      expect.objectContaining({ path: 'brewAttempts/brew-session' }),
    )
    expect(firestore.transaction.get).not.toHaveBeenCalledWith(
      expect.objectContaining({ path: 'recipeEvaluations/owner_brew-session' }),
    )
    expect(firestore.doc).not.toHaveBeenCalledWith({ name: 'test-db' }, 'activeBags', expect.anything())
  })

  it('edita el CafeLog sin crear analíticas si el intento determinístico no existe', async () => {
    firestore.transaction.get.mockImplementation(async (ref: { path: string }) => ({
      exists: () => ref.path === 'cafeLogs/brew-session',
      data: () => (ref.path === 'cafeLogs/brew-session' ? { userId: 'owner' } : {}),
    }))

    await updateCafeLogReview('owner', 'brew-session', changes)

    expect(firestore.transaction.update).toHaveBeenCalledTimes(1)
    expect(firestore.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'cafeLogs/brew-session' }),
      expect.objectContaining({ overallRating: 4.5 }),
    )
    expect(firestore.transaction.set).not.toHaveBeenCalled()
  })

  it('mantiene la edición del CafeLog si faltan analíticas históricas', async () => {
    firestore.transaction.get.mockImplementation(async (ref: { path: string }) => ({
      exists: () => ['cafeLogs/brew-session', 'brewSessions/session'].includes(ref.path),
      data: () =>
        ref.path === 'brewSessions/session'
          ? { userId: 'owner', brewAttemptId: 'brew-session' }
          : { userId: 'owner' },
    }))
    let missingEvaluation = true
    firestore.transaction.update.mockImplementation((ref: { path: string }) => {
      if (ref.path === 'recipeEvaluations/owner_brew-session' && missingEvaluation) {
        missingEvaluation = false
        throw new Error('evaluation missing')
      }
    })

    await updateCafeLogReview('owner', 'brew-session', changes)

    expect(firestore.runTransaction).toHaveBeenCalledTimes(2)
    expect(firestore.transaction.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: 'cafeLogs/brew-session' }),
      expect.objectContaining({ overallRating: 4.5 }),
    )
    expect(firestore.transaction.set).not.toHaveBeenCalled()
  })

  it('bloquea la edición de una evaluación ajena', async () => {
    firestore.transaction.get.mockResolvedValue({ exists: () => true, data: () => ({ userId: 'other' }) })

    await expect(updateCafeLogReview('owner', 'log-1', changes)).rejects.toThrow('sin permiso')
    expect(firestore.transaction.update).not.toHaveBeenCalled()
  })

  it('no oculta un error de autoría detrás del fallback analítico', async () => {
    firestore.transaction.get.mockImplementation(async (ref: { path: string }) => ({
      exists: () => true,
      data: () =>
        ref.path === 'cafeLogs/brew-session'
          ? { userId: 'other' }
          : { userId: 'owner', brewAttemptId: 'brew-session' },
    }))

    await expect(updateCafeLogReview('owner', 'brew-session', changes)).rejects.toThrow('sin permiso')
    expect(firestore.runTransaction).toHaveBeenCalledTimes(1)
    expect(firestore.transaction.update).not.toHaveBeenCalled()
  })

  it('rechaza puntuaciones fuera de rango antes de escribir', async () => {
    await expect(updateCafeLogReview('owner', 'log-1', { ...changes, overallRating: 6 })).rejects.toThrow()
    expect(firestore.runTransaction).not.toHaveBeenCalled()
    expect(firestore.transaction.update).not.toHaveBeenCalled()
  })

  it('actualiza y propaga recipeRating y coffeeRating si están definidos', async () => {
    firestore.transaction.get.mockImplementation(async (ref: { path: string }) => ({
      exists: () => ['cafeLogs/brew-session', 'brewSessions/session'].includes(ref.path),
      data: () =>
        ref.path === 'brewSessions/session'
          ? { userId: 'owner', brewAttemptId: 'brew-session' }
          : { userId: 'owner' },
    }))

    const ratedChanges = {
      ...changes,
      recipeRating: 4.5,
      coffeeRating: 3.5,
    }

    await updateCafeLogReview('owner', 'brew-session', ratedChanges)

    expect(firestore.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'cafeLogs/brew-session' }),
      expect.objectContaining({
        recipeRating: 4.5,
        coffeeRating: 3.5,
      }),
    )

    expect(firestore.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'brewAttempts/brew-session' }),
      expect.objectContaining({
        recipeRating: 4.5,
        coffeeRating: 3.5,
      }),
    )

    expect(firestore.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'recipeEvaluations/owner_brew-session' }),
      expect.objectContaining({
        recipeRating: 4.5,
      }),
    )
  })

  it('rechaza recipeRating o coffeeRating si están fuera de rango', async () => {
    await expect(updateCafeLogReview('owner', 'log-1', { ...changes, recipeRating: 6 })).rejects.toThrow()
    await expect(updateCafeLogReview('owner', 'log-1', { ...changes, coffeeRating: 0.5 })).rejects.toThrow()
    expect(firestore.runTransaction).not.toHaveBeenCalled()
  })
})
