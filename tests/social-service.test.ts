import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SocialInvitation } from '@/features/social/types'
import { hashInvitationToken } from '@/features/social/utils'
import type { Recipe, UserProfile } from '@/types'

const firestore = vi.hoisted(() => ({
  collection: vi.fn(),
  deleteDoc: vi.fn(),
  doc: vi.fn(),
  getCountFromServer: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  limit: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  runTransaction: vi.fn(),
  serverTimestamp: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  where: vi.fn(),
  writeBatch: vi.fn(),
}))

vi.mock('@/firebase/client', () => ({ db: {} }))
vi.mock('firebase/firestore', () => ({
  ...firestore,
  Timestamp: class Timestamp {
    constructor(private readonly millis = 0) {}
    static now() { return new Timestamp(Date.now()) }
    static fromMillis(millis: number) { return new Timestamp(millis) }
    toMillis() { return this.millis }
  },
}))

import {
  acceptInvitation,
  createExternalInvitation,
  declineInvitation,
  getRelationshipState,
  reportSocialContent,
  resolveExternalInvitation,
  saveParticipantResult,
} from '@/features/social/service'

const profile = {
  uid: 'user-a',
  displayName: 'Ana',
  username: 'ana',
  usernameNormalized: 'ana',
  avatarUrl: null,
  bio: '',
  region: null,
  commune: null,
  experienceLevel: '',
  onboardingCompleted: true,
  profileVisibility: 'public',
} satisfies UserProfile

const invitation = {
  id: 'a'.repeat(64),
  inviterId: 'user-b',
  inviterSnapshot: { userId: 'user-b', displayName: 'Beto', username: 'beto', avatarUrl: null },
  type: 'brew_recipe',
  delivery: 'external',
  status: 'active',
  maxUses: 1,
  usedCount: 0,
  createdAt: '2026-07-16T00:00:00.000Z',
} satisfies SocialInvitation

function documentSnapshot(id: string, data?: Record<string, unknown>) {
  return { id, exists: () => data !== undefined, data: () => data || {} }
}

function installDocumentPaths() {
  firestore.doc.mockImplementation((...parts: unknown[]) => {
    const path = parts.slice(1).join('/')
    return { path, id: path.split('/').at(-1) }
  })
  firestore.serverTimestamp.mockReturnValue('server-time')
}

describe('guardas del servicio social', () => {
  beforeEach(() => vi.clearAllMocks())

  it('resuelve la relación propia sin consultar Firestore', async () => {
    await expect(getRelationshipState('user-a', 'user-a')).resolves.toMatchObject({
      isSelf: true,
      areFriends: false,
      blockedByViewer: false,
      blockedByTarget: false,
    })
    expect(firestore.getDocs).not.toHaveBeenCalled()
  })

  it('rechaza tokens externos con formato inválido antes de consultar Firestore', async () => {
    await expect(resolveExternalInvitation('token-corto')).resolves.toBeNull()
    expect(firestore.getDoc).not.toHaveBeenCalled()
  })

  it('no acepta una invitación externa reconstruida sin conocer el token crudo', async () => {
    await expect(acceptInvitation(invitation, profile)).rejects.toThrow('external-token-required')
    expect(firestore.runTransaction).not.toHaveBeenCalled()
  })

  it('rechaza una colaboración externa cuyo tipo no sea sesión grupal', async () => {
    await expect(
      createExternalInvitation({
        inviter: profile,
        type: 'brew_recipe',
        collaborationId: 'collaboration-a',
      }),
    ).rejects.toThrow('invalid-collaboration-invitation')
    expect(firestore.runTransaction).not.toHaveBeenCalled()
  })

  it('no publica por enlace una receta privada sin acceso colaborativo', async () => {
    await expect(
      createExternalInvitation({
        inviter: profile,
        type: 'brew_recipe',
        recipe: { visibility: 'private' } as Recipe,
      }),
    ).rejects.toThrow('external-content-private')
    expect(firestore.runTransaction).not.toHaveBeenCalled()
  })

  it('solo permite rechazar invitaciones internas dirigidas al usuario', async () => {
    await expect(declineInvitation(profile.uid, invitation)).rejects.toThrow('not-recipient')
    expect(firestore.runTransaction).not.toHaveBeenCalled()
  })

  it('valida resultados individuales antes de abrir una transacción', async () => {
    await expect(saveParticipantResult('collaboration-a', profile, { score: 11 })).rejects.toThrow('invalid-score')
    await expect(
      saveParticipantResult('collaboration-a', profile, { photoUrl: 'http://example.com/brew.jpg' }),
    ).rejects.toThrow('invalid-photo-url')
    expect(firestore.runTransaction).not.toHaveBeenCalled()
  })

  it('convierte una invitación de amistad aceptada en amistad canónica', async () => {
    installDocumentPaths()
    const invitationId = 'internal-invitation-1'
    const stored = {
      inviterId: 'user-b',
      recipientUserId: profile.uid,
      delivery: 'internal',
      type: 'friend',
      status: 'active',
      expiresAt: '2099-01-01T00:00:00.000Z',
      maxUses: 1,
      usedCount: 0,
      acceptedByIds: [],
      publicSnapshot: { inviterDisplayName: 'Beto', inviterUsername: 'beto' },
      createdAt: '2026-07-16T00:00:00.000Z',
    }
    const transaction = {
      get: vi.fn(async (ref: { path: string }) =>
        ref.path === `socialInvitations/${invitationId}`
          ? documentSnapshot(invitationId, stored)
          : documentSnapshot(ref.path.split('/').at(-1) || ''),
      ),
      set: vi.fn(),
      update: vi.fn(),
    }
    firestore.runTransaction.mockImplementation(async (_database: unknown, callback: unknown) =>
      (callback as (value: typeof transaction) => unknown)(transaction),
    )

    await acceptInvitation(
      {
        ...invitation,
        id: invitationId,
        type: 'friend',
        delivery: 'internal',
        recipientUserId: profile.uid,
      },
      profile,
    )

    expect(transaction.set).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'friendships/user-a_user-b' }),
      expect.objectContaining({
        memberIds: ['user-a', 'user-b'],
        status: 'active',
        invitationId,
      }),
    )
    expect(transaction.set).toHaveBeenCalledWith(
      expect.objectContaining({ path: `notifications/user-b_socialInvitation_${invitationId}_invitation_accepted_user-a` }),
      expect.objectContaining({ recipientId: 'user-b', actorId: 'user-a' }),
    )
  })

  it('acepta una sesión externa creando el participante sin persistir el token crudo', async () => {
    installDocumentPaths()
    const rawToken = 'b'.repeat(43)
    const invitationId = await hashInvitationToken(rawToken)
    const stored = {
      inviterId: 'user-b',
      recipientUserId: null,
      delivery: 'external',
      type: 'join_brew_session',
      status: 'active',
      tokenHash: invitationId,
      collaborationId: 'collaboration-a',
      expiresAt: '2099-01-01T00:00:00.000Z',
      maxUses: 5,
      usedCount: 0,
      acceptedByIds: [],
      publicSnapshot: { inviterDisplayName: 'Beto', inviterUsername: 'beto' },
      createdAt: '2026-07-16T00:00:00.000Z',
    }
    firestore.getDoc.mockResolvedValue(documentSnapshot(invitationId, stored))
    const resolved = await resolveExternalInvitation(rawToken)
    expect(resolved).not.toBeNull()
    expect(resolved).not.toHaveProperty('tokenHash')
    expect(resolved).not.toHaveProperty('token')

    const transaction = {
      get: vi.fn(async (ref: { path: string }) => {
        if (ref.path === `socialInvitations/${invitationId}`) return documentSnapshot(invitationId, stored)
        if (ref.path === 'brewCollaborations/collaboration-a')
          return documentSnapshot('collaboration-a', {
            hostId: 'user-b',
            participantIds: ['user-b'],
            visibility: 'friends',
            status: 'planned',
          })
        return documentSnapshot(profile.uid)
      }),
      set: vi.fn(),
      update: vi.fn(),
    }
    firestore.runTransaction.mockImplementation(async (_database: unknown, callback: unknown) =>
      (callback as (value: typeof transaction) => unknown)(transaction),
    )
    await acceptInvitation(resolved!, profile)

    expect(transaction.set).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'brewCollaborations/collaboration-a/participants/user-a' }),
      expect.objectContaining({
        userId: 'user-a',
        invitationStatus: 'accepted',
        invitationId,
      }),
    )
    expect(transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'brewCollaborations/collaboration-a' }),
      expect.objectContaining({ participantIds: ['user-b', 'user-a'] }),
    )
  })

  it('deduplica reportes con un ID determinista', async () => {
    installDocumentPaths()
    const transaction = { get: vi.fn(async () => documentSnapshot('existing', {})), set: vi.fn() }
    firestore.runTransaction.mockImplementation(async (_database: unknown, callback: unknown) =>
      (callback as (value: typeof transaction) => unknown)(transaction),
    )
    await expect(reportSocialContent('user-a', 'recipe', 'recipe-a', 'Spam')).resolves.toBe(
      'user-a_recipe_recipe-a',
    )
    expect(transaction.set).not.toHaveBeenCalled()
  })
})
