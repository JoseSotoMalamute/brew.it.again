import type { DateValue } from '@/types'
import type {
  CollaborationParticipant,
  EffectiveInvitationStatus,
  GroupComparisonSummary,
  PendingInvitationTokenRecord,
  SocialInvitation,
  SocialVisibility,
  VisibilityContext,
} from './types'

export const PUBLIC_APP_URL = 'https://brewitagain.web.app' as const
export const PENDING_INVITATION_TOKEN_STORAGE_KEY = 'brewitagain:social:pending-invitation:v1' as const

type InvitationStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function documentIdPart(value: string, label: string) {
  const normalized = value.trim()
  if (!normalized || normalized.includes('/')) throw new Error(`${label} no es un identificador válido.`)
  return normalized
}

function directedId(firstId: string, secondId: string, firstLabel: string, secondLabel: string) {
  const first = documentIdPart(firstId, firstLabel)
  const second = documentIdPart(secondId, secondLabel)
  if (first === second) throw new Error('La relación requiere dos usuarios diferentes.')
  return `${first}_${second}`
}

export function followId(followerId: string, followedUserId: string) {
  return directedId(followerId, followedUserId, 'followerId', 'followedUserId')
}

export function blockId(blockerId: string, blockedUserId: string) {
  return directedId(blockerId, blockedUserId, 'blockerId', 'blockedUserId')
}

export function friendRequestId(senderId: string, receiverId: string) {
  return directedId(senderId, receiverId, 'senderId', 'receiverId')
}

export function friendshipIdCandidates(firstId: string, secondId: string): [string, string] {
  const direct = directedId(firstId, secondId, 'firstId', 'secondId')
  const reverse = directedId(secondId, firstId, 'secondId', 'firstId')
  return direct < reverse ? [direct, reverse] : [reverse, direct]
}

export function friendshipId(firstId: string, secondId: string) {
  return friendshipIdCandidates(firstId, secondId)[0]
}

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/u, '')
}

function validInvitationToken(token: string) {
  return /^[A-Za-z0-9_-]{43,128}$/u.test(token)
}

function assertInvitationToken(token: string) {
  if (!validInvitationToken(token)) throw new Error('El token de invitación no es válido.')
  return token
}

export function generateInvitationToken() {
  const bytes = new Uint8Array(32)
  globalThis.crypto.getRandomValues(bytes)
  return bytesToBase64Url(bytes)
}

export async function hashInvitationToken(token: string) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(assertInvitationToken(token)))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function buildInvitationUrl(token: string, baseUrl: string = PUBLIC_APP_URL) {
  const base = new URL(baseUrl)
  const isLocalHttp = base.protocol === 'http:' && (base.hostname === 'localhost' || base.hostname === '127.0.0.1')
  if (base.protocol !== 'https:' && !isLocalHttp)
    throw new Error('La URL base de invitación debe usar HTTPS.')
  return new URL(`/invite/${assertInvitationToken(token)}`, base).toString()
}

function dateValueToMillis(value: DateValue | undefined) {
  if (value === undefined) return null
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'string') {
    const parsed = Date.parse(value)
    return Number.isNaN(parsed) ? null : parsed
  }
  return value.toMillis()
}

export function getEffectiveInvitationStatus(
  invitation: Pick<SocialInvitation, 'status' | 'expiresAt' | 'maxUses' | 'usedCount'>,
  now: number | Date = Date.now(),
): EffectiveInvitationStatus {
  if (invitation.status !== 'active') return invitation.status
  const nowMillis = now instanceof Date ? now.getTime() : now
  const expiresAt = dateValueToMillis(invitation.expiresAt)
  if (expiresAt !== null && expiresAt <= nowMillis) return 'expired'
  if (invitation.maxUses > 0 && invitation.usedCount >= invitation.maxUses) return 'used'
  return 'active'
}

export function isInvitationUsable(
  invitation: Pick<SocialInvitation, 'status' | 'expiresAt' | 'maxUses' | 'usedCount'>,
  now: number | Date = Date.now(),
) {
  return getEffectiveInvitationStatus(invitation, now) === 'active'
}

function invitationStorage(storage?: InvitationStorage) {
  if (storage) return storage
  return typeof localStorage === 'undefined' ? null : localStorage
}

export function persistPendingInvitationToken(
  token: string,
  storage?: InvitationStorage,
): PendingInvitationTokenRecord {
  const record: PendingInvitationTokenRecord = {
    version: 1,
    token: assertInvitationToken(token),
    savedAt: new Date().toISOString(),
  }
  const target = invitationStorage(storage)
  if (!target) throw new Error('localStorage no está disponible.')
  target.setItem(PENDING_INVITATION_TOKEN_STORAGE_KEY, JSON.stringify(record))
  return record
}

export function readPendingInvitationToken(storage?: InvitationStorage): PendingInvitationTokenRecord | null {
  const target = invitationStorage(storage)
  if (!target) return null
  try {
    const raw = target.getItem(PENDING_INVITATION_TOKEN_STORAGE_KEY)
    if (!raw) return null
    const record = JSON.parse(raw) as Partial<PendingInvitationTokenRecord>
    if (record.version !== 1 || typeof record.savedAt !== 'string' || typeof record.token !== 'string')
      throw new Error('Registro incompatible.')
    const savedAt = Date.parse(record.savedAt)
    if (Number.isNaN(savedAt)) throw new Error('Fecha inválida.')
    return { version: 1, token: assertInvitationToken(record.token), savedAt: record.savedAt }
  } catch {
    target.removeItem(PENDING_INVITATION_TOKEN_STORAGE_KEY)
    return null
  }
}

export function clearPendingInvitationToken(storage?: InvitationStorage) {
  invitationStorage(storage)?.removeItem(PENDING_INVITATION_TOKEN_STORAGE_KEY)
}

function round(value: number) {
  return Number(value.toFixed(2))
}

export function summarizeGroupComparison(
  participants: readonly CollaborationParticipant[],
): GroupComparisonSummary {
  const individual = participants.map((participant) => ({
    userId: participant.userId,
    displayName: participant.userSnapshot.displayName,
    avatarUrl: participant.userSnapshot.avatarUrl,
    ...(participant.score !== undefined ? { score: participant.score } : {}),
    sensoryNotes: [...participant.sensoryNotes],
    ...(participant.comment !== undefined ? { comment: participant.comment } : {}),
    ...(participant.photoUrl !== undefined ? { photoUrl: participant.photoUrl } : {}),
    ...(participant.equipment !== undefined ? { equipment: { ...participant.equipment } } : {}),
    ...(participant.parameters !== undefined
      ? { parameters: { ...participant.parameters, pours: [...(participant.parameters.pours ?? [])] } }
      : {}),
    ...(participant.brewAttemptId !== undefined ? { brewAttemptId: participant.brewAttemptId } : {}),
  }))
  const scores = individual
    .map((participant) => participant.score)
    .filter((score): score is number => score !== undefined && Number.isFinite(score))
  const minimumScore = scores.length ? Math.min(...scores) : null
  const maximumScore = scores.length ? Math.max(...scores) : null
  return {
    participants: individual,
    ratedParticipants: scores.length,
    averageScore: scores.length ? round(scores.reduce((total, score) => total + score, 0) / scores.length) : null,
    minimumScore,
    maximumScore,
    scoreRange:
      scores.length >= 2 && minimumScore !== null && maximumScore !== null
        ? round(maximumScore - minimumScore)
        : null,
  }
}

export function canViewByVisibility(visibility: SocialVisibility, context: VisibilityContext) {
  if (context.viewerId === context.ownerId) return true
  if (context.isBlocked) return false
  if (context.hasExplicitAccess) return true
  if (visibility === 'public') return true
  if (!context.viewerId) return false
  if (visibility === 'followers') return context.isFollower === true
  if (visibility === 'friends') return context.isFriend === true
  return false
}
