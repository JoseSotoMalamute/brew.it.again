import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '@/firebase/client'
import type { Coffee, Recipe, RecipeVersion } from '@/types'
import { generateBrewPrint } from '../domain/analytics'
import type { BrewPrintSummary, BrewSession } from '../domain/types'
import { getLocalBrewSession, listLocalBrewSessions, saveLocalBrewSession } from './localSessionStore'

function withoutUndefined(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutUndefined)
  if (value instanceof Date || value instanceof Timestamp) return value
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, withoutUndefined(item)]),
    )
  return value
}

function firestoreTimestamp(value: BrewSession['createdAt']) {
  if (value instanceof Timestamp) return value
  if (value instanceof Date) return Timestamp.fromDate(value)
  if (value && typeof value === 'object') {
    const candidate = value as unknown as { seconds?: number; nanoseconds?: number }
    if (typeof candidate.seconds === 'number' && typeof candidate.nanoseconds === 'number')
      return new Timestamp(candidate.seconds, candidate.nanoseconds)
  }
  const date = new Date(String(value))
  return Timestamp.fromDate(Number.isNaN(date.getTime()) ? new Date() : date)
}

function summaryFor(session: BrewSession): BrewPrintSummary {
  const brewPrint = generateBrewPrint(session)
  return {
    temporalAdherencePercent: brewPrint.temporalMetrics.temporalAdherencePercent,
    massAdherencePercent: brewPrint.massMetrics?.massAdherencePercent,
    totalDurationErrorSeconds: brewPrint.temporalMetrics.totalDurationErrorSeconds,
    finalMassErrorGrams: brewPrint.massMetrics?.finalMassErrorGrams,
    drawdownErrorSeconds: brewPrint.drawdownMetrics?.durationErrorSeconds,
    measurementSource: session.measurementSource,
    eventCount: session.events.length,
    analysisMethodVersion: session.analysisMethodVersion,
  }
}

function sessionPayload(session: BrewSession) {
  const { events, ...metadata } = session
  return {
    ...(withoutUndefined(metadata) as Record<string, unknown>),
    eventCount: events.length,
    createdAt: firestoreTimestamp(session.createdAt),
    updatedAt: serverTimestamp(),
    ...(session.startedAt ? { startedAt: firestoreTimestamp(session.startedAt) } : {}),
    ...(session.completedAt ? { completedAt: firestoreTimestamp(session.completedAt) } : {}),
    ...(session.inventoryDeductedAt
      ? { inventoryDeductedAt: firestoreTimestamp(session.inventoryDeductedAt) }
      : {}),
  }
}

function remainingAfterDose(remainingWeightGrams: number, doseGrams: number) {
  return Math.max(0, Number((remainingWeightGrams - doseGrams).toFixed(1)))
}

async function persistCompletedSessionWithInventory(session: BrewSession) {
  const sessionRef = doc(db, 'brewSessions', session.id)
  // A transaction cannot read a missing private document under our rules. Upsert the
  // completed session first, without trusting a local inventory marker, then perform
  // the inventory mutation transactionally. The second write is idempotent on retry.
  const sessionWithoutLocalInventoryMarker = {
    ...session,
    inventoryDeductedAt: undefined,
    inventoryDeductedDoseGrams: undefined,
  }
  await setDoc(sessionRef, sessionPayload(sessionWithoutLocalInventoryMarker), { merge: true })
  return runTransaction(db, async (transaction) => {
    const existingSnapshot = await transaction.get(sessionRef)
    const existing = existingSnapshot.exists() ? existingSnapshot.data() : null
    const existingDeductedAt = existing?.inventoryDeductedAt
    const existingDose = existing?.inventoryDeductedDoseGrams
    let persisted = session
    let bagUpdate: { ref: ReturnType<typeof doc>; remainingWeightGrams: number; status: string } | null = null

    if (existingDeductedAt != null) {
      if (
        existing?.activeBagId !== session.activeBagId ||
        existingDose !== session.protocolSnapshot.coffeeDoseGrams
      )
        throw new Error('La deducción de inventario de esta preparación ya fue registrada con otros datos.')
      persisted = {
        ...session,
        inventoryDeductedAt: firestoreTimestamp(existingDeductedAt).toDate().toISOString(),
        inventoryDeductedDoseGrams: existingDose,
      }
    } else {
      const doseGrams = session.protocolSnapshot.coffeeDoseGrams
      if (session.activeBagId && Number.isFinite(doseGrams) && doseGrams > 0) {
        const bagRef = doc(db, 'activeBags', session.activeBagId)
        const bagSnapshot = await transaction.get(bagRef)
        if (!bagSnapshot.exists() || bagSnapshot.data().userId !== session.userId)
          throw new Error('El café en uso no pertenece al usuario.')
        const remainingWeightGrams = bagSnapshot.data().remainingWeightGrams
        if (typeof remainingWeightGrams === 'number') {
          persisted = {
            ...session,
            inventoryDeductedAt: new Date().toISOString(),
            inventoryDeductedDoseGrams: doseGrams,
          }
          bagUpdate = {
            ref: bagRef,
            remainingWeightGrams: remainingAfterDose(remainingWeightGrams, doseGrams),
            status: bagSnapshot.data().status === 'unopened' ? 'dialing_in' : bagSnapshot.data().status,
          }
        }
      }
    }

    transaction.set(sessionRef, sessionPayload(persisted), { merge: true })
    persisted.events.forEach((event, eventIndex) =>
      transaction.set(
        doc(db, 'brewSessions', persisted.id, 'events', String(eventIndex)),
        withoutUndefined({ ...event, eventIndex }) as Record<string, unknown>,
      ),
    )
    if (bagUpdate)
      transaction.update(bagUpdate.ref, {
        remainingWeightGrams: bagUpdate.remainingWeightGrams,
        status: bagUpdate.status,
        updatedAt: serverTimestamp(),
      })
    return persisted
  })
}

export async function persistBrewSession(session: BrewSession) {
  let withSummary = ['completed', 'aborted'].includes(session.status)
    ? { ...session, brewPrintSummary: summaryFor(session) }
    : session
  await saveLocalBrewSession(withSummary, true)
  try {
    if (withSummary.status === 'completed' && withSummary.activeBagId)
      withSummary = await persistCompletedSessionWithInventory(withSummary)
    else {
      const batch = writeBatch(db)
      batch.set(doc(db, 'brewSessions', withSummary.id), sessionPayload(withSummary), { merge: true })
      withSummary.events.forEach((event, eventIndex) =>
        batch.set(
          doc(db, 'brewSessions', withSummary.id, 'events', String(eventIndex)),
          withoutUndefined({ ...event, eventIndex }) as Record<string, unknown>,
        ),
      )
      await batch.commit()
    }
    await saveLocalBrewSession(withSummary, false)
    return true
  } catch {
    return false
  }
}

export async function getBrewSession(id: string): Promise<BrewSession | null> {
  const local = await getLocalBrewSession(id)
  if (local) return local.session
  try {
    const snapshot = await getDoc(doc(db, 'brewSessions', id))
    if (!snapshot.exists()) return null
    const eventSnapshot = await getDocs(
      query(collection(db, 'brewSessions', id, 'events'), orderBy('eventIndex', 'asc'), limit(64)),
    )
    const events = eventSnapshot.docs.map((item) => {
      const { eventIndex: _eventIndex, ...event } = item.data()
      void _eventIndex
      return event
    })
    return { id: snapshot.id, ...snapshot.data(), events } as BrewSession
  } catch {
    return null
  }
}

export async function linkBrewSessionToCafeLog(sessionId: string, cafeLogId: string) {
  const session = await getBrewSession(sessionId)
  if (!session) return false
  return persistBrewSession({ ...session, cafeLogId, updatedAt: new Date().toISOString() })
}

export async function linkBrewSessionResult(sessionId: string, cafeLogId: string, brewAttemptId?: string) {
  const session = await getBrewSession(sessionId)
  if (!session) return false
  return persistBrewSession({ ...session, cafeLogId, brewAttemptId, updatedAt: new Date().toISOString() })
}

export async function syncPendingBrewSessions(userId: string) {
  const pending = (await listLocalBrewSessions()).filter(
    (record) => record.pendingSync && record.session.userId === userId,
  )
  return Promise.all(pending.map((record) => persistBrewSession(record.session)))
}

export async function findPreviousComparableSession(current: BrewSession): Promise<BrewSession | null> {
  const local = (await listLocalBrewSessions()).map((item) => item.session)
  let candidates = local.filter(
    (item) => item.id !== current.id && item.userId === current.userId && item.status === 'completed',
  )
  if (current.activeBagId) candidates = candidates.filter((item) => item.activeBagId === current.activeBagId)
  const sameRecipe = candidates.filter((item) => item.recipeVersionId === current.recipeVersionId)
  const result = (sameRecipe.length ? sameRecipe : candidates).sort((a, b) =>
    String(b.completedAt ?? b.updatedAt).localeCompare(String(a.completedAt ?? a.updatedAt)),
  )[0]
  if (result) return result
  try {
    const snapshot = await getDocs(
      query(collection(db, 'brewSessions'), where('userId', '==', current.userId), limit(50)),
    )
    candidates = snapshot.docs
      .map((item) => ({ id: item.id, ...item.data() }) as BrewSession)
      .filter((item) => item.id !== current.id && item.status === 'completed')
    const byBag = current.activeBagId
      ? candidates.filter((item) => item.activeBagId === current.activeBagId)
      : candidates
    const byRecipe = byBag.filter((item) => item.recipeVersionId === current.recipeVersionId)
    const selected = (byRecipe.length ? byRecipe : byBag).sort((a, b) =>
      String(b.completedAt ?? b.updatedAt).localeCompare(String(a.completedAt ?? a.updatedAt)),
    )[0]
    return selected ? getBrewSession(selected.id) : null
  } catch {
    return null
  }
}

export async function getRecipeVersionContext(
  versionId: string,
): Promise<{ recipe: Recipe; version: RecipeVersion; coffee: Coffee | null } | null> {
  const versionSnapshot = await getDoc(doc(db, 'recipeVersions', versionId))
  if (!versionSnapshot.exists()) return null
  const version = { id: versionSnapshot.id, ...versionSnapshot.data() } as RecipeVersion
  const recipeSnapshot = await getDoc(doc(db, 'recipes', version.recipeId))
  if (!recipeSnapshot.exists()) return null
  const recipe = { id: recipeSnapshot.id, ...recipeSnapshot.data() } as Recipe
  const coffeeSnapshot = await getDoc(doc(db, 'coffees', recipe.coffeeId))
  const coffee = coffeeSnapshot.exists()
    ? ({ id: coffeeSnapshot.id, ...coffeeSnapshot.data() } as Coffee)
    : null
  return { recipe, version, coffee }
}
