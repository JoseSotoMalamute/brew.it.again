import { getApp, getApps, initializeApp } from 'firebase/app'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDWMPqIW6Twu_dKMZVoSkTPhLXZUFzdWQ8',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'cafelog-d5068.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'cafelog-d5068',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'cafelog-d5068.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1001138727509',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1001138727509:web:1a69452161f53421cac2dc',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-L67LB6N3TZ',
}

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig)
