import { describe, expect, it } from 'vitest'
import { analyzeCoffeePhotoHandler } from './index.js'
import { coffeePhotoExtractionSchema, validateOwnedImportPath } from './coffeePhotoSchema.js'

describe('analyzeCoffeePhoto security and schema', () => {
  it('requires authentication before accessing Storage', async () => {
    await expect(analyzeCoffeePhotoHandler({ auth: undefined, data: {} })).rejects.toMatchObject({ code: 'unauthenticated' })
  })

  it('rejects another user Storage path', async () => {
    await expect(analyzeCoffeePhotoHandler({
      auth: { uid: 'user-a', token: {} } as never,
      data: { storagePath: 'users/user-b/coffee-imports/session123/analysis.jpg', outputLanguage: 'es' },
    })).rejects.toMatchObject({ code: 'permission-denied' })
  })

  it('accepts only the exact authenticated import path shape', () => {
    expect(validateOwnedImportPath('user-a', 'users/user-a/coffee-imports/session123/analysis.jpg')).toBe(true)
    expect(validateOwnedImportPath('user-a', 'users/user-a/coffee-imports/../analysis.jpg')).toBe(false)
  })

  it('rejects invalid structured output', () => {
    expect(() => coffeePhotoExtractionSchema.parse({ imageUsable: true })).toThrow()
  })
})
