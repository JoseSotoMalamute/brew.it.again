import { GoogleAuthProvider, getRedirectResult, signInWithPopup, signOut } from 'firebase/auth'
import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '@/firebase/client'
import { normalizeText, searchKeywords } from '@/lib/utils'
import type { UserProfile } from '@/types'

const provider = new GoogleAuthProvider()
provider.setCustomParameters({ prompt: 'select_account' })

export async function ensureUserDocuments() {
  const user = auth.currentUser
  if (!user) return null
  const ref = doc(db, 'users', user.uid)
  const existing = await getDoc(ref)
  if (existing.exists()) {
    return existing.data()
  }
  const base = normalizeText(user.displayName || user.email?.split('@')[0] || 'cafetera').replace(/[^a-z0-9]/g, '').slice(0, 15)
  const username = `${base || 'cafetera'}_${user.uid.slice(0, 5).toLowerCase()}`
  const displayName = user.displayName || 'Persona cafetera'
  await runTransaction(db, async (transaction) => {
    const usernameRef = doc(db, 'usernames', username)
    const reservation = await transaction.get(usernameRef)
    if (reservation.exists() && reservation.data().ownerUid !== user.uid)
      throw new Error('No se pudo reservar el username inicial.')
    const now = serverTimestamp()
    transaction.set(usernameRef, { ownerUid: user.uid, createdAt: now, updatedAt: now })
    transaction.set(ref, {
      uid: user.uid,
      displayName,
      displayNameNormalized: normalizeText(displayName),
      username,
      usernameNormalized: username,
      searchKeywords: searchKeywords(displayName, username).slice(0, 20),
      avatarUrl: user.photoURL,
      bio: '',
      region: null,
      commune: null,
      experienceLevel: 'Estoy comenzando',
      onboardingCompleted: false,
      profileVisibility: 'public',
      invitationPrivacy: 'friends',
      createdAt: now,
      updatedAt: now,
    })
    transaction.set(doc(db, 'userPrivate', user.uid), {
      email: user.email || '',
      savedRegion: null,
      savedCommune: null,
      showRegion: true,
      showCommune: false,
      showSavedCoffees: false,
      showDetailedStats: true,
      createdAt: now,
      updatedAt: now,
    })
  })
  return (await getDoc(ref)).data()
}

export async function savePublicProfileWithUsername(
  userId: string,
  previousUsername: string | undefined,
  values: {
    displayName: string
    username: string
    avatarUrl: string | null
    bio: string
    region: string | null
    commune: string | null
    experienceLevel: string
    onboardingCompleted?: boolean
    profileVisibility?: UserProfile['profileVisibility']
    invitationPrivacy?: NonNullable<UserProfile['invitationPrivacy']>
  },
) {
  const username = normalizeText(values.username)
  const nextReservationRef = doc(db, 'usernames', username)
  const previousReservationRef = previousUsername
    ? doc(db, 'usernames', normalizeText(previousUsername))
    : null
  await runTransaction(db, async (transaction) => {
    const nextReservation = await transaction.get(nextReservationRef)
    const previousReservation =
      previousReservationRef && previousReservationRef.path !== nextReservationRef.path
        ? await transaction.get(previousReservationRef)
        : null
    if (nextReservation.exists() && nextReservation.data().ownerUid !== userId)
      throw new Error('username-taken')
    const now = serverTimestamp()
    transaction.set(nextReservationRef, {
      ownerUid: userId,
      createdAt: nextReservation.data()?.createdAt ?? now,
      updatedAt: now,
    })
    transaction.set(
      doc(db, 'users', userId),
      {
        displayName: values.displayName,
        avatarUrl: values.avatarUrl,
        bio: values.bio,
        region: values.region,
        commune: values.commune,
        experienceLevel: values.experienceLevel,
        ...(values.onboardingCompleted !== undefined
          ? { onboardingCompleted: values.onboardingCompleted }
          : {}),
        uid: userId,
        username,
        usernameNormalized: username,
        displayNameNormalized: normalizeText(values.displayName),
        searchKeywords: searchKeywords(values.displayName, username).slice(0, 20),
        profileVisibility: values.profileVisibility ?? 'public',
        invitationPrivacy: values.invitationPrivacy ?? 'friends',
        updatedAt: now,
      },
      { merge: true },
    )
    if (
      previousReservationRef &&
      previousReservationRef.path !== nextReservationRef.path &&
      previousReservation?.data()?.ownerUid === userId
    )
      transaction.delete(previousReservationRef)
  })
}

export async function loginWithGoogle() {
  return signInWithPopup(auth, provider)
}

export const finishRedirectLogin = () => getRedirectResult(auth)
export const logout = () => signOut(auth)
