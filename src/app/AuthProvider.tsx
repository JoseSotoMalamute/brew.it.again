import { getRedirectResult, onAuthStateChanged, type User } from 'firebase/auth'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { auth } from '@/firebase/auth'
import type { UserProfile } from '@/types'

interface AuthContextValue { user: User | null; profile: UserProfile | null; loading: boolean }
const AuthContext = createContext<AuthContextValue>({ user: null, profile: null, loading: true })
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(() => !['/', '/login'].includes(window.location.pathname))
  useEffect(() => {
    let active = true
    let unsubscribeProfile: () => void = () => undefined
    void getRedirectResult(auth).catch(() => undefined)
    const unsubscribeAuth = onAuthStateChanged(auth, (next) => {
      unsubscribeProfile()
      setUser(next)
      if (!next) {
        setProfile(null)
        setLoading(false)
        return
      }
      void Promise.all([import('firebase/firestore'), import('@/firebase/firestore')]).then(
        ([{ doc, onSnapshot }, { db }]) => {
          if (!active || auth.currentUser?.uid !== next.uid) return
          unsubscribeProfile = onSnapshot(
            doc(db, 'users', next.uid),
            (snapshot) => {
              if (snapshot.exists()) {
                setProfile(snapshot.data() as UserProfile)
                setLoading(false)
              } else {
                void import('@/services/auth')
                  .then(({ ensureUserDocuments }) => ensureUserDocuments())
                  .catch(() => undefined)
                  .finally(() => setLoading(false))
              }
            },
            () => setLoading(false),
          )
        },
      ).catch(() => setLoading(false))
    })
    return () => {
      active = false
      unsubscribeProfile()
      unsubscribeAuth()
    }
  }, [])
  useEffect(() => {
    if (!user) return
    const sync = () => {
      void import('@/features/brewprint/services/brewSessionRepository')
        .then(({ syncPendingBrewSessions }) => syncPendingBrewSessions(user.uid))
    }
    sync()
    window.addEventListener('online', sync)
    return () => window.removeEventListener('online', sync)
  }, [user])
  const value = useMemo(() => ({ user, profile, loading }), [user, profile, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
