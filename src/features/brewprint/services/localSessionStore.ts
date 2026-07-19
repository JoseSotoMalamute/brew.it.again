import type { BrewSession } from '../domain/types'

const DB_NAME = 'cafelog-brewprint'
const STORE_NAME = 'brewSessions'
const FALLBACK_PREFIX = 'cafelog:brew-session:'
const saveQueues = new Map<string, Promise<LocalBrewSessionRecord>>()

export interface LocalBrewSessionRecord { session: BrewSession; pendingSync: boolean; savedAt: string }

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('IndexedDB no disponible'))
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME, { keyPath: 'session.id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function withStore<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode)
    const request = operation(transaction.objectStore(STORE_NAME))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    transaction.oncomplete = () => database.close()
    transaction.onerror = () => reject(transaction.error)
  })
}

function fallbackRecords() {
  const records: LocalBrewSessionRecord[] = []
  if (!globalThis.localStorage) return records
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index)
    if (!key?.startsWith(FALLBACK_PREFIX)) continue
    try { records.push(JSON.parse(localStorage.getItem(key) || '') as LocalBrewSessionRecord) } catch { /* Ignore corrupt local drafts. */ }
  }
  return records
}

function fallbackRecord(id: string): LocalBrewSessionRecord | null {
  try { return JSON.parse(localStorage.getItem(`${FALLBACK_PREFIX}${id}`) || '') as LocalBrewSessionRecord }
  catch { return null }
}

function sessionIsNewer(existing: BrewSession, incoming: BrewSession) {
  if (existing.events.length !== incoming.events.length) return existing.events.length > incoming.events.length
  if (existing.accumulatedElapsedMs !== incoming.accumulatedElapsedMs) return existing.accumulatedElapsedMs > incoming.accumulatedElapsedMs
  return String(existing.updatedAt) > String(incoming.updatedAt)
}

export function saveLocalBrewSession(session: BrewSession, pendingSync = true): Promise<LocalBrewSessionRecord> {
  const incoming: LocalBrewSessionRecord = { session, pendingSync, savedAt: new Date().toISOString() }
  const writeAhead = fallbackRecord(session.id)
  if (!writeAhead || !sessionIsNewer(writeAhead.session, session)) localStorage.setItem(`${FALLBACK_PREFIX}${session.id}`, JSON.stringify(incoming))
  const previous = saveQueues.get(session.id) ?? Promise.resolve(null as unknown as LocalBrewSessionRecord)
  const queued = previous.catch(() => null).then(async () => {
    const existing = await readLocalBrewSession(session.id)
    if (existing && sessionIsNewer(existing.session, session)) return existing
    try { await withStore('readwrite', (store) => store.put(incoming)) }
    catch { localStorage.setItem(`${FALLBACK_PREFIX}${session.id}`, JSON.stringify(incoming)) }
    return incoming
  })
  saveQueues.set(session.id, queued)
  void queued.finally(() => { if (saveQueues.get(session.id) === queued) saveQueues.delete(session.id) })
  return queued
}

async function readLocalBrewSession(id: string): Promise<LocalBrewSessionRecord | null> {
  const writeAhead = fallbackRecord(id)
  try {
    const indexed = await withStore('readonly', (store) => store.get(id)) || null
    if (!indexed) return writeAhead
    if (!writeAhead) return indexed
    return sessionIsNewer(indexed.session, writeAhead.session) ? indexed : writeAhead
  } catch { return writeAhead }
}

export async function getLocalBrewSession(id: string): Promise<LocalBrewSessionRecord | null> {
  await saveQueues.get(id)?.catch(() => undefined)
  return readLocalBrewSession(id)
}

export async function listLocalBrewSessions(): Promise<LocalBrewSessionRecord[]> {
  await Promise.allSettled([...saveQueues.values()])
  const fallback = fallbackRecords()
  try {
    const indexed = await withStore('readonly', (store) => store.getAll())
    const records = new Map(indexed.map((record) => [record.session.id, record]))
    for (const record of fallback) {
      const current = records.get(record.session.id)
      if (!current || !sessionIsNewer(current.session, record.session)) records.set(record.session.id, record)
    }
    return [...records.values()]
  } catch { return fallback }
}

export async function findInterruptedBrewSession(userId: string) {
  const records = await listLocalBrewSessions()
  return records
    .filter(({ session }) => session.userId === userId && !['completed', 'aborted'].includes(session.status))
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt))[0]?.session ?? null
}

export async function deleteLocalBrewSession(id: string) {
  try { await withStore('readwrite', (store) => store.delete(id)) } catch { /* Fallback removed below. */ }
  localStorage.removeItem(`${FALLBACK_PREFIX}${id}`)
}
