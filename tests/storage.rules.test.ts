import { readFile } from 'node:fs/promises'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'

let env: RulesTestEnvironment
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-cafelog',
    storage: { rules: await readFile('storage.rules', 'utf8') },
  })
})
beforeEach(() => env.clearStorage())
afterAll(() => env.cleanup())

describe('coffee photo Storage rules', () => {
  it('allows an authenticated user to upload their JPEG analysis image', async () => {
    const image = env.authenticatedContext('user-a').storage().ref('users/user-a/coffee-imports/session123/analysis.jpg')
    await assertSucceeds(Promise.resolve(image.put(new Uint8Array([1, 2, 3]), { contentType: 'image/jpeg' })))
  })

  it('rejects cross-user and invalid MIME uploads', async () => {
    const storage = env.authenticatedContext('user-a').storage()
    await assertFails(Promise.resolve(storage.ref('users/user-b/coffee-imports/session123/analysis.jpg').put(new Uint8Array([1]), { contentType: 'image/jpeg' })))
    await assertFails(Promise.resolve(storage.ref('users/user-a/coffee-imports/session123/analysis.jpg').put(new Uint8Array([1]), { contentType: 'image/gif' })))
  })

  it('keeps final images private to their owner', async () => {
    const owner = env.authenticatedContext('user-a').storage().ref('users/user-a/coffees/coffee-1/source.jpg')
    await assertSucceeds(Promise.resolve(owner.put(new Uint8Array([1]), { contentType: 'image/jpeg' })))
    await assertFails(env.authenticatedContext('user-b').storage().ref(owner.fullPath).getDownloadURL())
    await assertFails(env.unauthenticatedContext().storage().ref(owner.fullPath).getDownloadURL())
  })
})
