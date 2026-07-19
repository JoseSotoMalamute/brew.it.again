import { auth } from '@/firebase/auth'
import { functions } from '@/firebase/functions'
import { storage } from '@/firebase/storage'
import { FirebaseError } from 'firebase/app'
import { httpsCallable } from 'firebase/functions'
import { deleteObject, ref, uploadBytes } from 'firebase/storage'
import type { CoffeePhotoExtraction, PreparedCoffeePhoto } from './types'

export class CoffeeAnalyzerError extends Error {
  constructor(readonly code: string, message: string) {
    super(message)
    this.name = 'CoffeeAnalyzerError'
  }
}

function importSessionId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID().replaceAll('-', '')
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (value) => value.toString(16).padStart(2, '0')).join('')
}

export async function analyzePreparedCoffeePhoto(photo: PreparedCoffeePhoto, outputLanguage: 'es' | 'en' | 'brewpp') {
  const user = auth.currentUser
  if (!user) throw new CoffeeAnalyzerError('unauthorized', 'Sign in before analyzing a coffee photo.')
  const storagePath = `users/${user.uid}/coffee-imports/${importSessionId()}/analysis.jpg`
  const imageRef = ref(storage, storagePath)
  try {
    await uploadBytes(imageRef, photo.analysisBlob, { contentType: photo.mimeType })
    const analyze = httpsCallable<
      { storagePath: string; outputLanguage: 'es' | 'en' | 'brewpp' },
      CoffeePhotoExtraction
    >(functions, 'analyzeCoffeePhoto', { timeout: 65_000 })
    return (await analyze({ storagePath, outputLanguage })).data
  } catch (error) {
    if (error instanceof CoffeeAnalyzerError) throw error
    if (error instanceof FirebaseError) {
      const code = error.code.replace(/^functions\//, '')
      throw new CoffeeAnalyzerError(code, error.message || 'Coffee analysis failed.')
    }
    throw new CoffeeAnalyzerError('unavailable', 'Coffee analyzer is unavailable.')
  } finally {
    await deleteObject(imageRef).catch(() => undefined)
  }
}
