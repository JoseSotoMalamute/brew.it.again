import { beforeEach, describe, expect, it, vi } from 'vitest'
import { completeBrewSession, createBrewSession, type BrewProtocol } from '@/features/brewprint'

const fake = vi.hoisted(() => ({
  documents: new Map<string, Record<string, unknown>>(),
  localWrites: [] as Array<{ session: Record<string, unknown>; pendingSync: boolean }>,
}))

vi.mock('@/firebase/client', () => ({ db: {} }))
vi.mock('@/features/brewprint/services/localSessionStore', () => ({
  getLocalBrewSession: vi.fn(async () => null),
  listLocalBrewSessions: vi.fn(async () => []),
  saveLocalBrewSession: vi.fn(async (session: Record<string, unknown>, pendingSync: boolean) => {
    fake.localWrites.push({ session, pendingSync })
    return { session, pendingSync, savedAt: new Date().toISOString() }
  }),
}))
vi.mock('firebase/firestore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/firestore')>()
  const snapshot = (path: string) => ({
    exists: () => fake.documents.has(path),
    data: () => fake.documents.get(path),
  })
  return {
    ...actual,
    doc: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
    serverTimestamp: () => 'server-timestamp',
    setDoc: async (ref: { path: string }, value: Record<string, unknown>, options?: { merge?: boolean }) => {
      const current = options?.merge ? (fake.documents.get(ref.path) ?? {}) : {}
      fake.documents.set(ref.path, { ...current, ...value })
    },
    runTransaction: async (_db: unknown, operation: (transaction: unknown) => Promise<unknown>) =>
      operation({
        get: async (ref: { path: string }) => snapshot(ref.path),
        set: (ref: { path: string }, value: Record<string, unknown>, options?: { merge?: boolean }) => {
          const current = options?.merge ? (fake.documents.get(ref.path) ?? {}) : {}
          fake.documents.set(ref.path, { ...current, ...value })
        },
        update: (ref: { path: string }, value: Record<string, unknown>) => {
          fake.documents.set(ref.path, { ...fake.documents.get(ref.path), ...value })
        },
      }),
  }
})

import { persistBrewSession } from '@/features/brewprint/services/brewSessionRepository'

const protocol: BrewProtocol = {
  id: 'protocol-v1',
  recipeId: 'recipe',
  recipeVersionId: 'v1',
  method: 'V60',
  title: 'Taza',
  coffeeDoseGrams: 15,
  totalWaterGrams: 250,
  steps: [],
  schemaVersion: 1,
}

beforeEach(() => {
  fake.documents.clear()
  fake.localWrites.length = 0
  fake.documents.set('activeBags/bag', { userId: 'user', remainingWeightGrams: 100, status: 'unopened' })
})

describe('BrewSession inventory persistence', () => {
  it('deducts the protocol dose atomically once and restores the persisted marker locally', async () => {
    const created = createBrewSession({
      id: 'session',
      userId: 'user',
      coffeeId: 'coffee',
      activeBagId: 'bag',
      protocol,
      mode: 'timer_only',
    })
    const completed = completeBrewSession(created)

    expect(await persistBrewSession(completed)).toBe(true)
    expect(fake.documents.get('activeBags/bag')).toMatchObject({
      remainingWeightGrams: 85,
      status: 'dialing_in',
    })
    expect(fake.documents.get('brewSessions/session')).toMatchObject({
      inventoryDeductedDoseGrams: 15,
      status: 'completed',
    })

    expect(await persistBrewSession(completed)).toBe(true)
    expect(fake.documents.get('activeBags/bag')).toMatchObject({ remainingWeightGrams: 85 })
    expect(fake.localWrites.at(-1)).toMatchObject({
      pendingSync: false,
      session: { inventoryDeductedDoseGrams: 15 },
    })
  })
})
