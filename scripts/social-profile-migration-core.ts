import { normalizeText, searchKeywords } from '../src/lib/utils'

export const SOCIAL_PROFILE_FIELDS = [
  'username',
  'usernameNormalized',
  'displayNameNormalized',
  'searchKeywords',
  'invitationPrivacy',
] as const

export const INVITATION_PRIVACY_VALUES = ['everyone', 'followers', 'friends', 'nobody'] as const

export type InvitationPrivacy = (typeof INVITATION_PRIVACY_VALUES)[number]

export type ExportedUser = {
  uid: string
  displayName: string
  username: string
  usernameNormalized?: string
  displayNameNormalized?: string
  searchKeywords?: string[]
  invitationPrivacy?: string
}

export type ExportedUsernameReservation = {
  id: string
  ownerUid: string
  [key: string]: unknown
}

export type SocialProfileMigrationSource = {
  users: ExportedUser[]
  usernames?: ExportedUsernameReservation[]
}

export type SocialProfilePatch = {
  username: string
  usernameNormalized: string
  displayNameNormalized: string
  searchKeywords: string[]
  invitationPrivacy: InvitationPrivacy
}

export type PreviousField = {
  existed: boolean
  value: unknown
}

export type MigrationConflict = {
  operation: 'conflict'
  uid: string
  username: string
  code: 'duplicate-uid' | 'invalid-username' | 'invalid-privacy' | 'username-owned-by-another-user'
  reason: string
  resolution: string
}

export type MigrationSkip = {
  operation: 'skip'
  uid: string
  username: string
  reason: string
}

export type MigrationUpsert = {
  operation: 'upsert'
  uid: string
  username: string
  profilePatch: SocialProfilePatch
  usernameReservation: { ownerUid: string }
}

export type MigrationRecord = MigrationConflict | MigrationSkip | MigrationUpsert

export type SocialProfileMigrationPlan = {
  summary: {
    mode: 'dry-run'
    users: number
    upserts: number
    skips: number
    conflicts: number
    productionWrites: 0
  }
  records: MigrationRecord[]
}

function sameValue(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right)
}

export function isInvitationPrivacy(value: unknown): value is InvitationPrivacy {
  return typeof value === 'string' && INVITATION_PRIVACY_VALUES.includes(value as InvitationPrivacy)
}

export function normalizedUsername(user: Pick<ExportedUser, 'username' | 'usernameNormalized'>) {
  return normalizeText(user.usernameNormalized || user.username)
}

export function buildSocialProfilePatch(
  user: Pick<ExportedUser, 'displayName' | 'username' | 'usernameNormalized' | 'invitationPrivacy'>,
): SocialProfilePatch {
  const username = normalizedUsername(user)
  return {
    username,
    usernameNormalized: username,
    displayNameNormalized: normalizeText(user.displayName),
    searchKeywords: searchKeywords(user.displayName, username).slice(0, 20),
    invitationPrivacy: isInvitationPrivacy(user.invitationPrivacy) ? user.invitationPrivacy : 'friends',
  }
}

export function capturePreviousFields(
  source: Record<string, unknown>,
  fields: readonly string[] = SOCIAL_PROFILE_FIELDS,
): Record<string, PreviousField> {
  return Object.fromEntries(
    fields.map((field) => [
      field,
      {
        existed: Object.prototype.hasOwnProperty.call(source, field),
        value: Object.prototype.hasOwnProperty.call(source, field) ? source[field] : null,
      },
    ]),
  )
}

export function profileMatchesPatch(source: Record<string, unknown>, patch: SocialProfilePatch) {
  return SOCIAL_PROFILE_FIELDS.every((field) => sameValue(source[field], patch[field]))
}

export function buildSocialProfileMigrationPlan(source: SocialProfileMigrationSource): SocialProfileMigrationPlan {
  if (!Array.isArray(source.users)) throw new Error('El export debe contener un arreglo users.')
  if (source.usernames !== undefined && !Array.isArray(source.usernames))
    throw new Error('El campo usernames del export debe ser un arreglo.')

  const reservations = new Map<string, string>()
  for (const reservation of source.usernames ?? []) {
    if (!reservation?.id || !reservation.ownerUid)
      throw new Error('Cada reserva exportada debe contener id y ownerUid.')
    const previousOwner = reservations.get(reservation.id)
    if (previousOwner && previousOwner !== reservation.ownerUid)
      throw new Error(`El export contiene dos propietarios para usernames/${reservation.id}.`)
    reservations.set(reservation.id, reservation.ownerUid)
  }

  const usernamesSeen = new Map<string, string>()
  const uidsSeen = new Set<string>()
  const records: MigrationRecord[] = source.users.map((user) => {
    if (!user?.uid || !user.displayName || !user.username)
      throw new Error('Cada usuario exportado debe contener uid, displayName y username.')

    const username = normalizedUsername(user)
    if (uidsSeen.has(user.uid))
      return {
        operation: 'conflict',
        uid: user.uid,
        username,
        code: 'duplicate-uid',
        reason: `El UID ${user.uid} aparece más de una vez en el export; requiere resolución humana.`,
        resolution: 'Conservar una sola versión verificada del perfil y volver a exportar.',
      }
    uidsSeen.add(user.uid)

    if (!/^[a-z0-9_]{3,24}$/.test(username))
      return {
        operation: 'conflict',
        uid: user.uid,
        username,
        code: 'invalid-username',
        reason: `El username normalizado "${username}" no cumple [a-z0-9_]{3,24}; requiere resolución humana.`,
        resolution: 'Asignar un username válido y único en el export antes de aplicar.',
      }

    if (user.invitationPrivacy != null && !isInvitationPrivacy(user.invitationPrivacy))
      return {
        operation: 'conflict',
        uid: user.uid,
        username,
        code: 'invalid-privacy',
        reason: `invitationPrivacy="${user.invitationPrivacy}" no es válido; requiere resolución humana.`,
        resolution: 'Usar everyone, followers, friends o nobody; si falta, el default será friends.',
      }

    const conflictOwner = reservations.get(username) || usernamesSeen.get(username)
    if (conflictOwner && conflictOwner !== user.uid)
      return {
        operation: 'conflict',
        uid: user.uid,
        username,
        code: 'username-owned-by-another-user',
        reason: `El username ya pertenece a ${conflictOwner}; requiere resolución humana.`,
        resolution: 'Verificar al propietario y asignar manualmente otro username al perfil en conflicto.',
      }
    usernamesSeen.set(username, user.uid)

    const profilePatch = buildSocialProfilePatch(user)
    const unchanged =
      profileMatchesPatch(user as unknown as Record<string, unknown>, profilePatch) &&
      reservations.get(username) === user.uid
    return unchanged
      ? { operation: 'skip', uid: user.uid, username, reason: 'Perfil e índice ya están completos.' }
      : {
          operation: 'upsert',
          uid: user.uid,
          username,
          profilePatch,
          usernameReservation: { ownerUid: user.uid },
        }
  })

  return {
    summary: {
      mode: 'dry-run',
      users: source.users.length,
      upserts: records.filter((item) => item.operation === 'upsert').length,
      skips: records.filter((item) => item.operation === 'skip').length,
      conflicts: records.filter((item) => item.operation === 'conflict').length,
      productionWrites: 0,
    },
    records,
  }
}
