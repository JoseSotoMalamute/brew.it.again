import { connectStorageEmulator, getStorage } from 'firebase/storage'
import { firebaseApp } from './app'

export const storage = getStorage(firebaseApp)

if (import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true') {
  connectStorageEmulator(storage, '127.0.0.1', 9199)
}
