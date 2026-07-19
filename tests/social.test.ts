import { describe, expect, it } from 'vitest'
import type { CollaborationParticipant, SocialInvitation } from '@/features/social/types'
import {
  PUBLIC_APP_URL,
  PENDING_INVITATION_TOKEN_STORAGE_KEY,
  blockId,
  buildInvitationUrl,
  canViewByVisibility,
  clearPendingInvitationToken,
  followId,
  friendRequestId,
  friendshipId,
  friendshipIdCandidates,
  generateInvitationToken,
  getEffectiveInvitationStatus,
  hashInvitationToken,
  isInvitationUsable,
  persistPendingInvitationToken,
  readPendingInvitationToken,
  summarizeGroupComparison,
} from '@/features/social/utils'

const token = 'a'.repeat(43)

const participant = (
  userId: string,
  score?: number,
  sensoryNotes = ['Dulce'],
): CollaborationParticipant => ({
  id: `participant-${userId}`,
  collaborationId: 'collaboration-a',
  userId,
  userSnapshot: {
    userId,
    displayName: `Persona ${userId}`,
    username: userId,
    avatarUrl: null,
  },
  role: 'participant',
  status: 'completed',
  ...(score !== undefined ? { score } : {}),
  parameters: { doseG: 15, waterG: 250, ratio: 16.67, pours: ['50 g', '200 g'] },
  sensoryNotes,
  updatedAt: '2026-07-16T12:00:00.000Z',
})

describe('identificadores sociales', () => {
  it('crea IDs dirigidos determinísticos', () => {
    expect(followId('ana', 'beto')).toBe('ana_beto')
    expect(blockId('ana', 'beto')).toBe('ana_beto')
    expect(friendRequestId('ana', 'beto')).toBe('ana_beto')
    expect(friendRequestId('beto', 'ana')).toBe('beto_ana')
  })

  it('resuelve amistades sin depender del orden de los usuarios', () => {
    expect(friendshipIdCandidates('beto', 'ana')).toEqual(['ana_beto', 'beto_ana'])
    expect(friendshipIdCandidates('ana', 'beto')).toEqual(['ana_beto', 'beto_ana'])
    expect(friendshipId('ana', 'beto')).toBe(friendshipId('beto', 'ana'))
  })

  it('rechaza relaciones consigo mismo e IDs no aptos para Firestore', () => {
    expect(() => followId('ana', 'ana')).toThrow()
    expect(() => friendRequestId('ana/con/barra', 'beto')).toThrow()
  })
})

describe('invitaciones externas seguras', () => {
  it('genera 32 bytes aleatorios codificados como base64url', () => {
    const first = generateInvitationToken()
    const second = generateInvitationToken()
    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/u)
    expect(second).toMatch(/^[A-Za-z0-9_-]{43}$/u)
    expect(first).not.toBe(second)
  })

  it('guarda solo el hash SHA-256 y construye la URL pública canónica', async () => {
    const hash = await hashInvitationToken(token)
    expect(hash).toMatch(/^[a-f0-9]{64}$/u)
    expect(hash).toBe(await hashInvitationToken(token))
    expect(hash).not.toBe(token)
    expect(buildInvitationUrl(token)).toBe(`${PUBLIC_APP_URL}/invite/${token}`)
    expect(() => buildInvitationUrl(token, 'http://example.com')).toThrow()
  })

  it('deriva expiración y agotamiento sin mutar el estado persistido', () => {
    const active = { status: 'active', expiresAt: '2026-07-17T00:00:00.000Z', maxUses: 1, usedCount: 0 } as const
    expect(getEffectiveInvitationStatus(active, new Date('2026-07-16T00:00:00.000Z'))).toBe('active')
    expect(isInvitationUsable(active, new Date('2026-07-16T00:00:00.000Z'))).toBe(true)
    expect(getEffectiveInvitationStatus({ ...active, expiresAt: '2026-07-15T00:00:00.000Z' }, new Date('2026-07-16T00:00:00.000Z'))).toBe('expired')
    expect(getEffectiveInvitationStatus({ ...active, usedCount: 1 }, new Date('2026-07-16T00:00:00.000Z'))).toBe('used')
    expect(getEffectiveInvitationStatus({ ...active, status: 'revoked' }, new Date('2026-07-18T00:00:00.000Z'))).toBe('revoked')
  })

  it('persiste el token pendiente con versión y limpia datos incompatibles', () => {
    localStorage.clear()
    const saved = persistPendingInvitationToken(token)
    expect(saved).toMatchObject({ version: 1, token })
    expect(readPendingInvitationToken()).toEqual(saved)

    localStorage.setItem(PENDING_INVITATION_TOKEN_STORAGE_KEY, '{registro-roto')
    expect(readPendingInvitationToken()).toBeNull()
    expect(localStorage.getItem(PENDING_INVITATION_TOKEN_STORAGE_KEY)).toBeNull()

    persistPendingInvitationToken(token)
    clearPendingInvitationToken()
    expect(readPendingInvitationToken()).toBeNull()
  })

  it('modela documentos públicos con tokenHash, sin token crudo', () => {
    const invitation = {
      id: 'invitation-a',
      inviterId: 'ana',
      inviterSnapshot: { userId: 'ana', displayName: 'Ana', username: 'ana', avatarUrl: null },
      type: 'brew_recipe',
      delivery: 'external',
      tokenHash: 'hash-publicable',
      status: 'active',
      maxUses: 1,
      usedCount: 0,
      createdAt: '2026-07-16T00:00:00.000Z',
    } satisfies SocialInvitation
    expect(invitation).toHaveProperty('tokenHash')
    expect(invitation).not.toHaveProperty('token')
  })
})

describe('comparación grupal y visibilidad', () => {
  it('calcula promedio y rango conservando cada resultado individual', () => {
    const firstNotes = ['Dulce', 'Cítrico']
    const participants = [participant('ana', 4, firstNotes), participant('beto', 5, ['Chocolate']), participant('clara')]
    const summary = summarizeGroupComparison(participants)

    expect(summary).toMatchObject({
      ratedParticipants: 2,
      averageScore: 4.5,
      minimumScore: 4,
      maximumScore: 5,
      scoreRange: 1,
    })
    expect(summary.participants.map(({ userId, score }) => ({ userId, score }))).toEqual([
      { userId: 'ana', score: 4 },
      { userId: 'beto', score: 5 },
      { userId: 'clara', score: undefined },
    ])
    summary.participants[0]!.sensoryNotes.push('Nuez')
    summary.participants[0]!.parameters!.pours!.push('extra')
    expect(firstNotes).toEqual(['Dulce', 'Cítrico'])
    expect(participants[0]!.parameters!.pours).toEqual(['50 g', '200 g'])
  })

  it('no inventa rango cuando falta una segunda valoración', () => {
    expect(summarizeGroupComparison([participant('ana', 4)])).toMatchObject({
      averageScore: 4,
      minimumScore: 4,
      maximumScore: 4,
      scoreRange: null,
    })
    expect(summarizeGroupComparison([participant('ana')]).averageScore).toBeNull()
  })

  it('aplica visibilidad pura, acceso explícito y bloqueo', () => {
    expect(canViewByVisibility('public', { ownerId: 'ana' })).toBe(true)
    expect(canViewByVisibility('followers', { viewerId: 'beto', ownerId: 'ana', isFollower: true })).toBe(true)
    expect(canViewByVisibility('friends', { viewerId: 'beto', ownerId: 'ana', isFriend: false })).toBe(false)
    expect(canViewByVisibility('private', { viewerId: 'ana', ownerId: 'ana' })).toBe(true)
    expect(canViewByVisibility('private', { viewerId: 'beto', ownerId: 'ana', hasExplicitAccess: true })).toBe(true)
    expect(canViewByVisibility('public', { viewerId: 'beto', ownerId: 'ana', isBlocked: true })).toBe(false)
  })
})
