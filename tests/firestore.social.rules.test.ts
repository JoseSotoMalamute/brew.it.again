import { readFile } from 'node:fs/promises'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore'

let env: RulesTestEnvironment
type TestFirestore = ReturnType<RulesTestContext['firestore']>

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-cafelog-rules',
    firestore: { rules: await readFile('firestore.rules', 'utf8') },
  })
})
beforeEach(() => env.clearFirestore())
afterAll(() => env.cleanup())

const profile = (uid: string, username = `user_${uid}`) => ({
  uid,
  displayName: `Persona ${uid.toUpperCase()}`,
  username,
  usernameNormalized: username,
  avatarUrl: null,
  bio: '',
  region: null,
  commune: null,
  experienceLevel: 'Aficionado',
  onboardingCompleted: true,
  profileVisibility: 'public',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
})

async function seedProfiles(...uids: string[]) {
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await Promise.all(uids.map((uid) => setDoc(doc(db, 'users', uid), profile(uid))))
  })
}

function rateWrite(
  batch: WriteBatch,
  db: TestFirestore,
  uid: string,
  action: 'friend_request' | 'invitation_internal' | 'invitation_external' | 'comment',
  operationId: string,
  existing = false,
) {
  const ref = doc(db, 'socialRateLimits', `${uid}_${action}`)
  if (existing) {
    batch.update(ref, {
      count: increment(1),
      lastOperationId: operationId,
      updatedAt: serverTimestamp(),
    })
    return
  }
  batch.set(ref, {
    uid,
    action,
    windowStartedAt: serverTimestamp(),
    count: 1,
    lastOperationId: operationId,
    updatedAt: serverTimestamp(),
  })
}

function friendRequestWrite(batch: WriteBatch, db: TestFirestore, senderId: string, receiverId: string) {
  const id = `${senderId}_${receiverId}`
  rateWrite(batch, db, senderId, 'friend_request', id)
  batch.set(doc(db, 'friendRequests', id), {
    senderId,
    receiverId,
    status: 'pending',
    createdAt: serverTimestamp(),
    respondedAt: null,
  })
  return id
}

function publicSnapshot() {
  return {
    inviterDisplayName: 'Ana Café',
    inviterUsername: 'ana_cafe',
    typeLabel: 'Invitación a preparar',
    recipeTitle: 'V60 Guji',
    versionLabel: 'v2',
    method: 'V60',
    message: 'Preparemos y comparemos.',
  }
}

function externalInvitation(uid: string, tokenHash: string, maxUses = 1) {
  return {
    inviterId: uid,
    delivery: 'external',
    type: 'brew_recipe',
    recipientUserId: null,
    tokenHash,
    status: 'active',
    expiresAt: Timestamp.fromMillis(Date.now() + 60 * 60 * 1000),
    maxUses,
    usedCount: 0,
    acceptedByIds: [],
    publicSnapshot: publicSnapshot(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    acceptedAt: null,
    revokedAt: null,
  }
}

function internalInvitation(uid: string, recipientUserId: string) {
  return {
    inviterId: uid,
    delivery: 'internal',
    type: 'brew_recipe',
    recipientUserId,
    tokenHash: null,
    status: 'active',
    expiresAt: Timestamp.fromMillis(Date.now() + 60 * 60 * 1000),
    maxUses: 1,
    usedCount: 0,
    acceptedByIds: [],
    publicSnapshot: publicSnapshot(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    acceptedAt: null,
    revokedAt: null,
  }
}

describe('reglas sociales Firestore', () => {
  it('reserva usernames atómicamente y bloquea colisiones', async () => {
    const first = env.authenticatedContext('a').firestore()
    const firstBatch = writeBatch(first)
    firstBatch.set(doc(first, 'users', 'a'), profile('a', 'cafe_unico'))
    firstBatch.set(doc(first, 'usernames', 'cafe_unico'), {
      ownerUid: 'a',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    await assertSucceeds(firstBatch.commit())

    const second = env.authenticatedContext('b').firestore()
    const collision = writeBatch(second)
    collision.set(doc(second, 'users', 'b'), profile('b', 'cafe_unico'))
    collision.set(doc(second, 'usernames', 'cafe_unico'), {
      ownerUid: 'b',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    await assertFails(collision.commit())

    const rename = writeBatch(first)
    rename.update(doc(first, 'users', 'a'), {
      username: 'cafe_nuevo',
      usernameNormalized: 'cafe_nuevo',
      updatedAt: serverTimestamp(),
    })
    rename.set(doc(first, 'usernames', 'cafe_nuevo'), {
      ownerUid: 'a',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    rename.delete(doc(first, 'usernames', 'cafe_unico'))
    await assertSucceeds(rename.commit())

    const reserved = env.authenticatedContext('reserved').firestore()
    const reservedBatch = writeBatch(reserved)
    reservedBatch.set(doc(reserved, 'users', 'reserved'), profile('reserved', 'admin'))
    reservedBatch.set(doc(reserved, 'usernames', 'admin'), {
      ownerUid: 'reserved', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    await assertFails(reservedBatch.commit())
  })

  it('aplica visibilidad de perfiles, bloqueo y límites de búsqueda legacy', async () => {
    await seedProfiles('viewer', 'friend', 'public', 'limited', 'private', 'blocked')
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await Promise.all([
        updateDoc(doc(db, 'users', 'public'), {
          profileVisibility: 'public', searchKeywords: ['cafe'],
        }),
        updateDoc(doc(db, 'users', 'limited'), {
          profileVisibility: 'limited', searchKeywords: ['cafe'],
        }),
        updateDoc(doc(db, 'users', 'private'), { profileVisibility: 'private' }),
        updateDoc(doc(db, 'users', 'blocked'), { profileVisibility: 'public' }),
        setDoc(doc(db, 'friendships', 'friend_private'), {
          memberIds: ['friend', 'private'], status: 'active', createdAt: Timestamp.now(),
        }),
        setDoc(doc(db, 'blocks', 'blocked_viewer'), {
          blockerId: 'blocked', blockedId: 'viewer', createdAt: Timestamp.now(),
        }),
      ])
    })

    const anonymous = env.unauthenticatedContext().firestore()
    const viewer = env.authenticatedContext('viewer').firestore()
    const friend = env.authenticatedContext('friend').firestore()
    await assertSucceeds(getDoc(doc(anonymous, 'users', 'public')))
    await assertSucceeds(getDoc(doc(anonymous, 'users', 'limited')))
    await assertSucceeds(getDoc(doc(anonymous, 'users', 'private')))
    await assertSucceeds(getDoc(doc(viewer, 'users', 'limited')))
    await assertSucceeds(getDoc(doc(viewer, 'users', 'private')))
    // Con solicitud de amistad pendiente, debe permitir leer el perfil privado
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'friendRequests', 'private_viewer'), {
        senderId: 'private', receiverId: 'viewer', status: 'pending',
        createdAt: Timestamp.now(), respondedAt: null,
      })
    })
    await assertSucceeds(getDoc(doc(viewer, 'users', 'private')))
    await assertSucceeds(getDoc(doc(friend, 'users', 'private')))
    await assertFails(getDoc(doc(viewer, 'users', 'blocked')))

    await assertSucceeds(getDocs(query(
      collection(anonymous, 'users'),
      where('usernameNormalized', '==', 'user_public'),
      limit(1),
    )))
    await assertFails(getDocs(query(
      collection(anonymous, 'users'), limit(2),
    )))
    await assertSucceeds(getDocs(query(
      collection(anonymous, 'users'),
      where('usernameNormalized', '==', 'user_private'),
      limit(1),
    )))
    await assertSucceeds(getDocs(query(
      collection(viewer, 'users'),
      where('searchKeywords', 'array-contains', 'cafe'),
      where('profileVisibility', 'in', ['public', 'limited', 'private']),
      limit(20),
    )))
    await assertSucceeds(getDocs(query(
      collection(viewer, 'users'), where('profileVisibility', '==', 'private'), limit(20),
    )))
  })

  it('permite la primera operación transaccional con rate limit aún inexistente', async () => {
    await seedProfiles('a', 'b')
    const a = env.authenticatedContext('a').firestore()
    await assertSucceeds(runTransaction(a, async (transaction) => {
      const rateRef = doc(a, 'socialRateLimits', 'a_friend_request')
      expect((await transaction.get(rateRef)).exists()).toBe(false)
      transaction.set(rateRef, {
        uid: 'a', action: 'friend_request', windowStartedAt: serverTimestamp(), count: 1,
        lastOperationId: 'a_b', updatedAt: serverTimestamp(),
      })
      transaction.set(doc(a, 'friendRequests', 'a_b'), {
        senderId: 'a', receiverId: 'b', status: 'pending',
        createdAt: serverTimestamp(), respondedAt: null,
      })
    }))
    await assertFails(getDoc(doc(env.authenticatedContext('b').firestore(), 'socialRateLimits', 'a_friend_request')))
    await assertSucceeds(getDocs(query(
      collection(a, 'socialRateLimits'), where('uid', '==', 'a'), limit(10),
    )))
    await assertFails(getDocs(query(
      collection(env.authenticatedContext('b').firestore(), 'socialRateLimits'),
      where('uid', '==', 'a'), limit(10),
    )))
  })

  it('permite consultar una relación vacía solo a sus endpoints', async () => {
    await seedProfiles('a', 'b', 'c')
    const a = env.authenticatedContext('a').firestore()
    for (const path of [
      ['blocks', 'a_b'], ['blocks', 'b_a'],
      ['follows', 'a_b'], ['follows', 'b_a'],
      ['friendRequests', 'a_b'], ['friendRequests', 'b_a'],
      ['friendships', 'a_b'], ['friendships', 'b_a'],
    ] as const) await assertSucceeds(getDoc(doc(a, path[0], path[1])))

    const c = env.authenticatedContext('c').firestore()
    await assertFails(getDoc(doc(c, 'blocks', 'a_b')))
    await assertFails(getDoc(doc(c, 'friendRequests', 'a_b')))
    await assertFails(getDoc(doc(c, 'friendships', 'a_b')))
  })

  it('permite seguir/dejar de seguir, evita duplicados y respeta bloqueos', async () => {
    await seedProfiles('a', 'b')
    const a = env.authenticatedContext('a').firestore()
    const b = env.authenticatedContext('b').firestore()
    const followRef = doc(a, 'follows', 'a_b')
    await assertSucceeds(setDoc(followRef, {
      followerId: 'a',
      followingId: 'b',
      createdAt: serverTimestamp(),
    }))
    await assertFails(setDoc(followRef, {
      followerId: 'a',
      followingId: 'b',
      createdAt: serverTimestamp(),
    }))
    await assertSucceeds(deleteDoc(doc(b, 'follows', 'a_b')))
    await assertSucceeds(deleteDoc(doc(b, 'follows', 'a_b')))

    await assertSucceeds(setDoc(doc(a, 'blocks', 'a_b'), {
      blockerId: 'a',
      blockedId: 'b',
      reason: '',
      createdAt: serverTimestamp(),
    }))
    await assertFails(setDoc(doc(b, 'follows', 'b_a'), {
      followerId: 'b',
      followedUserId: 'a',
      createdAt: serverTimestamp(),
    }))
  })

  it('permite bloquear y retirar una solicitud pendiente en la misma escritura', async () => {
    await seedProfiles('a', 'b', 'c')
    const a = env.authenticatedContext('a').firestore()
    const send = writeBatch(a)
    friendRequestWrite(send, a, 'a', 'b')
    await assertSucceeds(send.commit())

    const b = env.authenticatedContext('b').firestore()
    await assertFails(deleteDoc(doc(b, 'friendRequests', 'a_b')))
    const block = writeBatch(b)
    block.set(doc(b, 'blocks', 'b_a'), {
      blockerId: 'b', blockedId: 'a', reason: '', createdAt: serverTimestamp(),
    })
    block.delete(doc(b, 'friendRequests', 'a_b'))
    await assertSucceeds(block.commit())
    await assertSucceeds(getDocs(query(
      collection(b, 'blocks'), where('blockerId', '==', 'b'), limit(10),
    )))
    await assertSucceeds(getDoc(doc(a, 'blocks', 'b_a')))
    await assertSucceeds(getDocs(query(
      collection(a, 'blocks'), where('blockedId', '==', 'a'), limit(10),
    )))
    await assertFails(getDoc(doc(env.authenticatedContext('c').firestore(), 'blocks', 'b_a')))
  })

  it('hace idempotente la eliminación de una reacción propia', async () => {
    await seedProfiles('a')
    await env.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), 'cafeLogs', 'public-log'), {
      userId: 'a', visibility: 'public', status: 'published', descriptors: [],
    }))
    const a = env.authenticatedContext('a').firestore()
    const reactionRef = doc(a, 'reactions', 'a_public-log_useful')
    await assertSucceeds(setDoc(reactionRef, {
      userId: 'a', targetId: 'public-log', targetType: 'cafeLog', reactionType: 'useful',
      descriptor: null, createdAt: serverTimestamp(),
    }))
    await assertSucceeds(deleteDoc(reactionRef))
    await assertSucceeds(deleteDoc(reactionRef))
    await assertFails(deleteDoc(doc(env.authenticatedContext('b').firestore(), 'reactions', 'a_public-log_useful')))
  })

  it('evita solicitudes propias, duplicadas, reversas y entre bloqueados', async () => {
    await seedProfiles('a', 'b')
    const a = env.authenticatedContext('a').firestore()
    const selfBatch = writeBatch(a)
    friendRequestWrite(selfBatch, a, 'a', 'a')
    await assertFails(selfBatch.commit())

    const first = writeBatch(a)
    friendRequestWrite(first, a, 'a', 'b')
    await assertSucceeds(first.commit())

    const b = env.authenticatedContext('b').firestore()
    const reverse = writeBatch(b)
    friendRequestWrite(reverse, b, 'b', 'a')
    await assertFails(reverse.commit())

    await env.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), 'blocks', 'a_b'), {
      blockerId: 'a',
      blockedId: 'b',
      createdAt: Timestamp.now(),
    }))
    await env.withSecurityRulesDisabled(async (context) => {
      await Promise.all([
        deleteDoc(doc(context.firestore(), 'friendRequests', 'a_b')),
        deleteDoc(doc(context.firestore(), 'socialRateLimits', 'a_friend_request')),
      ])
    })
    const blocked = writeBatch(b)
    friendRequestWrite(blocked, b, 'b', 'a')
    await assertFails(blocked.commit())
  })

  it('acepta en escritura atómica, limita al receptor y permite eliminar amistad', async () => {
    await seedProfiles('a', 'b', 'c')
    const a = env.authenticatedContext('a').firestore()
    const send = writeBatch(a)
    friendRequestWrite(send, a, 'a', 'b')
    await assertSucceeds(send.commit())

    await assertFails(updateDoc(doc(env.authenticatedContext('b').firestore(), 'friendRequests', 'a_b'), {
      status: 'accepted',
      respondedAt: serverTimestamp(),
    }))
    await assertFails(updateDoc(doc(env.authenticatedContext('c').firestore(), 'friendRequests', 'a_b'), {
      status: 'rejected',
      respondedAt: serverTimestamp(),
    }))

    const b = env.authenticatedContext('b').firestore()
    const accept = writeBatch(b)
    accept.update(doc(b, 'friendRequests', 'a_b'), {
      status: 'accepted',
      respondedAt: serverTimestamp(),
    })
    accept.set(doc(b, 'friendships', 'a_b'), {
      memberIds: ['a', 'b'],
      status: 'active',
      createdAt: serverTimestamp(),
    })
    await assertSucceeds(accept.commit())
    await assertSucceeds(deleteDoc(doc(a, 'friendships', 'a_b')))
  })

  it('permite reenviar solicitud tras cancelación, rechazo o eliminación de amistad', async () => {
    await seedProfiles('a', 'b')
    const a = env.authenticatedContext('a').firestore()
    const b = env.authenticatedContext('b').firestore()

    // 1. Enviar solicitud inicial
    const send1 = writeBatch(a)
    friendRequestWrite(send1, a, 'a', 'b')
    await assertSucceeds(send1.commit())

    // Cancelar la solicitud
    await assertSucceeds(updateDoc(doc(a, 'friendRequests', 'a_b'), {
      status: 'cancelled',
      respondedAt: serverTimestamp(),
    }))

    // Reenviar (cambiando status a pending y actualizando updatedAt en el rate limit)
    await env.withSecurityRulesDisabled(async (context) => {
      // Limpiamos rate limit para permitir el reenvío
      await deleteDoc(doc(context.firestore(), 'socialRateLimits', 'a_friend_request'))
    })
    const resend1 = writeBatch(a)
    resend1.set(doc(a, 'socialRateLimits', 'a_friend_request'), {
      uid: 'a', action: 'friend_request', windowStartedAt: serverTimestamp(), count: 1,
      lastOperationId: 'a_b', updatedAt: serverTimestamp(),
    })
    resend1.update(doc(a, 'friendRequests', 'a_b'), {
      status: 'pending',
      createdAt: serverTimestamp(),
      respondedAt: null,
    })
    await assertSucceeds(resend1.commit())

    // Rechazar la solicitud (por parte de b)
    await assertSucceeds(updateDoc(doc(b, 'friendRequests', 'a_b'), {
      status: 'rejected',
      respondedAt: serverTimestamp(),
    }))

    // Reenviar nuevamente tras el rechazo
    await env.withSecurityRulesDisabled(async (context) => {
      await deleteDoc(doc(context.firestore(), 'socialRateLimits', 'a_friend_request'))
    })
    const resend2 = writeBatch(a)
    resend2.set(doc(a, 'socialRateLimits', 'a_friend_request'), {
      uid: 'a', action: 'friend_request', windowStartedAt: serverTimestamp(), count: 1,
      lastOperationId: 'a_b', updatedAt: serverTimestamp(),
    })
    resend2.update(doc(a, 'friendRequests', 'a_b'), {
      status: 'pending',
      createdAt: serverTimestamp(),
      respondedAt: null,
    })
    await assertSucceeds(resend2.commit())

    // Aceptar la solicitud para crear amistad
    const accept = writeBatch(b)
    accept.update(doc(b, 'friendRequests', 'a_b'), {
      status: 'accepted',
      respondedAt: serverTimestamp(),
    })
    accept.set(doc(b, 'friendships', 'a_b'), {
      memberIds: ['a', 'b'],
      status: 'active',
      createdAt: serverTimestamp(),
    })
    await assertSucceeds(accept.commit())

    // Eliminar la amistad
    await assertSucceeds(deleteDoc(doc(a, 'friendships', 'a_b')))

    // Reenviar nuevamente tras la eliminación de la amistad
    await env.withSecurityRulesDisabled(async (context) => {
      await deleteDoc(doc(context.firestore(), 'socialRateLimits', 'a_friend_request'))
    })
    const resend3 = writeBatch(a)
    resend3.set(doc(a, 'socialRateLimits', 'a_friend_request'), {
      uid: 'a', action: 'friend_request', windowStartedAt: serverTimestamp(), count: 1,
      lastOperationId: 'a_b', updatedAt: serverTimestamp(),
    })
    resend3.update(doc(a, 'friendRequests', 'a_b'), {
      status: 'pending',
      createdAt: serverTimestamp(),
      respondedAt: null,
    })
    await assertSucceeds(resend3.commit())
  })

  it('permite cancelar y rechazar solo a la parte correspondiente', async () => {
    await seedProfiles('a', 'b')
    const a = env.authenticatedContext('a').firestore()
    const first = writeBatch(a)
    friendRequestWrite(first, a, 'a', 'b')
    await assertSucceeds(first.commit())
    await assertSucceeds(updateDoc(doc(a, 'friendRequests', 'a_b'), {
      status: 'cancelled',
      respondedAt: serverTimestamp(),
    }))

    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await Promise.all([
        deleteDoc(doc(db, 'friendRequests', 'a_b')),
        deleteDoc(doc(db, 'socialRateLimits', 'a_friend_request')),
      ])
    })
    const second = writeBatch(a)
    friendRequestWrite(second, a, 'a', 'b')
    await assertSucceeds(second.commit())
    await assertSucceeds(updateDoc(doc(env.authenticatedContext('b').firestore(), 'friendRequests', 'a_b'), {
      status: 'rejected',
      respondedAt: serverTimestamp(),
    }))
  })

  it('protege visibilidad pública, seguidores, amigos y privada; bloqueo prevalece', async () => {
    await seedProfiles('owner', 'follower', 'friend', 'outsider')
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await Promise.all([
        setDoc(doc(db, 'follows', 'follower_owner'), {
          followerId: 'follower', followingId: 'owner', createdAt: Timestamp.now(),
        }),
        setDoc(doc(db, 'friendships', 'owner_friend'), {
          memberIds: ['owner', 'friend'], status: 'active', createdAt: Timestamp.now(),
        }),
        ...(['public', 'followers', 'friends', 'private'] as const).map((visibility) =>
          setDoc(doc(db, 'cafeLogs', `log-${visibility}`), {
            userId: 'owner', visibility, status: 'published',
          }),
        ),
      ])
    })
    const anonymous = env.unauthenticatedContext().firestore()
    const follower = env.authenticatedContext('follower').firestore()
    const friend = env.authenticatedContext('friend').firestore()
    const outsider = env.authenticatedContext('outsider').firestore()
    await assertSucceeds(getDoc(doc(anonymous, 'cafeLogs', 'log-public')))
    await assertFails(getDoc(doc(anonymous, 'cafeLogs', 'log-followers')))
    await assertSucceeds(getDoc(doc(follower, 'cafeLogs', 'log-followers')))
    await assertSucceeds(getDoc(doc(friend, 'cafeLogs', 'log-friends')))
    await assertFails(getDoc(doc(outsider, 'cafeLogs', 'log-friends')))
    await assertFails(getDoc(doc(friend, 'cafeLogs', 'log-private')))

    await env.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), 'blocks', 'owner_friend'), {
      blockerId: 'owner', blockedId: 'friend', createdAt: Timestamp.now(),
    }))
    await assertFails(getDoc(doc(friend, 'cafeLogs', 'log-public')))
    await assertFails(getDoc(doc(friend, 'cafeLogs', 'log-friends')))
  })

  it('respeta invitationPrivacy en invitaciones internas', async () => {
    await seedProfiles('everyone', 'followers', 'friends', 'nobody', 'inviter', 'friend', 'outsider')
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await Promise.all([
        updateDoc(doc(db, 'users', 'everyone'), { invitationPrivacy: 'everyone' }),
        updateDoc(doc(db, 'users', 'followers'), { invitationPrivacy: 'followers' }),
        updateDoc(doc(db, 'users', 'friends'), { invitationPrivacy: 'friends' }),
        updateDoc(doc(db, 'users', 'nobody'), { invitationPrivacy: 'nobody' }),
        setDoc(doc(db, 'follows', 'inviter_followers'), {
          followerId: 'inviter', followingId: 'followers', createdAt: Timestamp.now(),
        }),
        setDoc(doc(db, 'friendships', 'friend_friends'), {
          memberIds: ['friend', 'friends'], status: 'active', createdAt: Timestamp.now(),
        }),
      ])
    })

    const createInvitation = async (
      inviterId: string,
      recipientId: string,
      invitationId: string,
      existingRate = false,
    ) => {
      const db = env.authenticatedContext(inviterId).firestore()
      const batch = writeBatch(db)
      rateWrite(batch, db, inviterId, 'invitation_internal', invitationId, existingRate)
      batch.set(doc(db, 'socialInvitations', invitationId), internalInvitation(inviterId, recipientId))
      return batch.commit()
    }

    await assertSucceeds(createInvitation('inviter', 'everyone', 'internal-everyone-0001'))
    await assertSucceeds(createInvitation('inviter', 'followers', 'internal-followers-001', true))
    await assertSucceeds(createInvitation('friend', 'friends', 'internal-friends-00001'))
    await assertFails(createInvitation('outsider', 'followers', 'internal-not-follower-1'))
    await assertFails(createInvitation('outsider', 'friends', 'internal-not-friend-001'))
    await assertFails(createInvitation('outsider', 'nobody', 'internal-nobody-000001'))
  })

  it('solo permite al receptor rechazar una invitación interna activa', async () => {
    await seedProfiles('a', 'b', 'c')
    const internalId = 'internal-decline-00001'
    const externalId = '8'.repeat(64)
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await Promise.all([
        setDoc(doc(db, 'socialInvitations', internalId), {
          ...internalInvitation('a', 'b'), createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
        }),
        setDoc(doc(db, 'socialInvitations', externalId), {
          ...externalInvitation('a', externalId), createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
        }),
      ])
    })
    const decline = { status: 'declined', updatedAt: serverTimestamp() }
    await assertFails(updateDoc(doc(env.authenticatedContext('a').firestore(), 'socialInvitations', internalId), decline))
    await assertFails(updateDoc(doc(env.authenticatedContext('c').firestore(), 'socialInvitations', internalId), decline))
    await assertFails(updateDoc(doc(env.authenticatedContext('b').firestore(), 'socialInvitations', externalId), decline))
    await assertSucceeds(updateDoc(doc(env.authenticatedContext('b').firestore(), 'socialInvitations', internalId), decline))
  })

  it('crea amistad al aceptar invitaciones friend internas o externas sin permitir spoofing', async () => {
    await seedProfiles('a', 'b', 'c', 'd')
    const internalId = 'internal-friend-000001'
    const externalId = '9'.repeat(64)
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await Promise.all([
        setDoc(doc(db, 'socialInvitations', internalId), {
          ...internalInvitation('a', 'b'), type: 'friend', createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
        }),
        setDoc(doc(db, 'socialInvitations', externalId), {
          ...externalInvitation('a', externalId), type: 'friend', createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
        }),
      ])
    })
    const accept = (actorId: string, invitationId: string, friendshipId: string, memberIds: string[]) => {
      const db = env.authenticatedContext(actorId).firestore()
      const batch = writeBatch(db)
      batch.update(doc(db, 'socialInvitations', invitationId), {
        status: 'accepted', usedCount: 1, acceptedByIds: [actorId],
        acceptedAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })
      batch.set(doc(db, 'friendships', friendshipId), {
        memberIds, status: 'active', invitationId, createdAt: serverTimestamp(),
      })
      return batch.commit()
    }

    await assertFails(accept('c', internalId, 'a_c', ['a', 'c']))
    await assertSucceeds(accept('b', internalId, 'a_b', ['a', 'b']))
    await assertFails(accept('d', externalId, 'a_c', ['a', 'c']))
    await assertSucceeds(accept('c', externalId, 'a_c', ['a', 'c']))
  })

  it('crea invitación externa sin token crudo y aplica uso único', async () => {
    await seedProfiles('a', 'b')
    const tokenHash = 'a'.repeat(64)
    const a = env.authenticatedContext('a').firestore()
    const create = writeBatch(a)
    rateWrite(create, a, 'a', 'invitation_external', tokenHash)
    create.set(doc(a, 'socialInvitations', tokenHash), externalInvitation('a', tokenHash))
    await assertSucceeds(create.commit())
    await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), 'socialInvitations', tokenHash)))

    const rawHash = 'b'.repeat(64)
    const raw = writeBatch(a)
    rateWrite(raw, a, 'a', 'invitation_external', rawHash, true)
    raw.set(doc(a, 'socialInvitations', rawHash), {
      ...externalInvitation('a', rawHash),
      token: 'token-crudo-prohibido',
    })
    await assertFails(raw.commit())

    const b = env.authenticatedContext('b').firestore()
    await assertSucceeds(updateDoc(doc(b, 'socialInvitations', tokenHash), {
      status: 'accepted',
      usedCount: 1,
      acceptedByIds: ['b'],
      acceptedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }))
    await assertFails(updateDoc(doc(b, 'socialInvitations', tokenHash), {
      status: 'accepted',
      usedCount: 2,
      acceptedByIds: ['b', 'b'],
      acceptedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }))
  })

  it('valida la fuente navegable de invitaciones y no filtra recetas privadas externamente', async () => {
    await seedProfiles('host', 'other')
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await Promise.all([
        setDoc(doc(db, 'recipes', 'recipe-public'), { authorId: 'host', visibility: 'public' }),
        setDoc(doc(db, 'recipes', 'recipe-private'), { authorId: 'host', visibility: 'private' }),
        setDoc(doc(db, 'recipes', 'recipe-other'), { authorId: 'other', visibility: 'public' }),
        setDoc(doc(db, 'recipeVersions', 'version-public'), { recipeId: 'recipe-public' }),
        setDoc(doc(db, 'recipeVersions', 'version-other'), { recipeId: 'recipe-other' }),
        setDoc(doc(db, 'brewCollaborations', 'other-collaboration'), {
          id: 'other-collaboration', hostId: 'other', participantIds: ['other'], visibility: 'private', status: 'planned',
        }),
      ])
    })
    const host = env.authenticatedContext('host').firestore()
    const create = (invitationId: string, overrides: Record<string, unknown>) => {
      const batch = writeBatch(host)
      rateWrite(batch, host, 'host', 'invitation_external', invitationId)
      batch.set(doc(host, 'socialInvitations', invitationId), {
        ...externalInvitation('host', invitationId), ...overrides,
      })
      return batch.commit()
    }
    await assertFails(create('1'.repeat(64), { recipeId: 'recipe-private' }))
    await assertFails(create('2'.repeat(64), {
      recipeId: 'recipe-public', recipeVersionId: 'version-other',
    }))
    await assertFails(create('3'.repeat(64), {
      type: 'join_brew_session', collaborationId: 'other-collaboration',
    }))
    await assertSucceeds(create('4'.repeat(64), {
      recipeId: 'recipe-public', recipeVersionId: 'version-public',
    }))
  })

  it('bloquea invitaciones expiradas o revocadas y respeta maxUses', async () => {
    await seedProfiles('a', 'b', 'c')
    const expiredHash = 'c'.repeat(64)
    await env.withSecurityRulesDisabled((context) => setDoc(
      doc(context.firestore(), 'socialInvitations', expiredHash),
      {
        ...externalInvitation('a', expiredHash),
        expiresAt: Timestamp.fromMillis(Date.now() - 1000),
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      },
    ))
    const b = env.authenticatedContext('b').firestore()
    await assertFails(updateDoc(doc(b, 'socialInvitations', expiredHash), {
      status: 'accepted', usedCount: 1, acceptedByIds: ['b'],
      acceptedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }))

    const revocableHash = 'd'.repeat(64)
    const a = env.authenticatedContext('a').firestore()
    const create = writeBatch(a)
    rateWrite(create, a, 'a', 'invitation_external', revocableHash)
    create.set(doc(a, 'socialInvitations', revocableHash), externalInvitation('a', revocableHash, 2))
    await assertSucceeds(create.commit())
    await assertSucceeds(updateDoc(doc(a, 'socialInvitations', revocableHash), {
      status: 'revoked', revokedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }))
    await assertFails(updateDoc(doc(b, 'socialInvitations', revocableHash), {
      status: 'active', usedCount: 1, acceptedByIds: ['b'],
      acceptedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }))

    const multiHash = 'e'.repeat(64)
    await env.withSecurityRulesDisabled((context) => setDoc(
      doc(context.firestore(), 'socialInvitations', multiHash),
      {
        ...externalInvitation('a', multiHash, 2),
        createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
      },
    ))
    await assertSucceeds(updateDoc(doc(b, 'socialInvitations', multiHash), {
      status: 'active', usedCount: 1, acceptedByIds: ['b'],
      acceptedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }))
    await assertSucceeds(updateDoc(doc(env.authenticatedContext('c').firestore(), 'socialInvitations', multiHash), {
      status: 'accepted', usedCount: 2, acceptedByIds: ['b', 'c'],
      acceptedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }))
  })

  it('solo crea notificaciones deterministas con una fuente transaccional válida', async () => {
    await seedProfiles('a', 'b', 'c')
    const a = env.authenticatedContext('a').firestore()
    const fakeId = 'b_friendRequest_missing_friend_request'
    await assertFails(setDoc(doc(a, 'notifications', fakeId), {
      recipientId: 'b', actorId: 'a', type: 'friend_request', sourceType: 'friendRequest',
      sourceId: 'missing', title: 'Solicitud', body: '', route: '/social',
      createdAt: serverTimestamp(), readAt: null,
    }))

    const requestId = 'a_b'
    const notificationId = `b_friendRequest_${requestId}_friend_request`
    const batch = writeBatch(a)
    friendRequestWrite(batch, a, 'a', 'b')
    batch.set(doc(a, 'notifications', notificationId), {
      recipientId: 'b', actorId: 'a', type: 'friend_request', sourceType: 'friendRequest',
      sourceId: requestId, title: 'Solicitud de amistad', body: '', route: '/social/solicitudes',
      createdAt: serverTimestamp(), readAt: null,
    })
    await assertSucceeds(batch.commit())

    await assertSucceeds(getDoc(doc(a, 'notifications', notificationId)))
    await assertFails(getDoc(doc(env.authenticatedContext('c').firestore(), 'notifications', notificationId)))
    const b = env.authenticatedContext('b').firestore()
    await assertSucceeds(getDoc(doc(b, 'notifications', notificationId)))
    await assertSucceeds(updateDoc(doc(b, 'notifications', notificationId), { readAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(b, 'notifications', notificationId), { title: 'Falsa' }))
  })

  it('protege comentarios, reportes y actividades con fuente y rate limit', async () => {
    await seedProfiles('owner', 'friend', 'outsider')
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await Promise.all([
        setDoc(doc(db, 'friendships', 'owner_friend'), {
          memberIds: ['owner', 'friend'], status: 'active', createdAt: Timestamp.now(),
        }),
        setDoc(doc(db, 'cafeLogs', 'friends-log'), {
          userId: 'owner', visibility: 'friends', status: 'published',
        }),
      ])
    })
    const outsider = env.authenticatedContext('outsider').firestore()
    const denied = writeBatch(outsider)
    rateWrite(denied, outsider, 'outsider', 'comment', 'comment-denied')
    denied.set(doc(outsider, 'comments', 'comment-denied'), {
      userId: 'outsider', targetType: 'cafeLog', targetId: 'friends-log', targetOwnerId: 'owner',
      body: 'No debería entrar', createdAt: serverTimestamp(), updatedAt: serverTimestamp(), deletedAt: null,
    })
    await assertFails(denied.commit())

    const friend = env.authenticatedContext('friend').firestore()
    const allowed = writeBatch(friend)
    rateWrite(allowed, friend, 'friend', 'comment', 'comment-ok')
    allowed.set(doc(friend, 'comments', 'comment-ok'), {
      userId: 'friend', targetType: 'cafeLog', targetId: 'friends-log', targetOwnerId: 'owner',
      body: 'Interesante ajuste', createdAt: serverTimestamp(), updatedAt: serverTimestamp(), deletedAt: null,
    })
    await assertSucceeds(allowed.commit())
    await assertFails(setDoc(doc(friend, 'socialActivities', 'fake'), {
      actorId: 'friend', type: 'brew_completed', sourceType: 'cafeLog', sourceId: 'missing',
      visibility: 'friends', summary: '', route: '/comunidad', createdAt: serverTimestamp(),
    }))

    const reportId = 'friend_comment_comment-ok'
    const report = {
      reporterUid: 'friend', targetType: 'comment', targetId: 'comment-ok', reason: 'spam',
      description: '', status: 'open', createdAt: serverTimestamp(), reviewedAt: null,
    }
    await assertFails(setDoc(doc(friend, 'reports', 'random-report'), report))
    await assertSucceeds(setDoc(doc(friend, 'reports', reportId), report))
    await assertFails(setDoc(doc(friend, 'reports', reportId), report))
    await assertFails(updateDoc(doc(friend, 'reports', reportId), {
      status: 'resolved', reviewedAt: serverTimestamp(),
    }))
  })

  it('mantiene resultados individuales de colaboración bajo control de cada participante', async () => {
    await seedProfiles('host', 'guest', 'outsider')
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await Promise.all([
        setDoc(doc(db, 'friendships', 'host_guest'), {
          memberIds: ['host', 'guest'], status: 'active', createdAt: Timestamp.now(),
        }),
        setDoc(doc(db, 'recipes', 'recipe-public'), {
          authorId: 'host', visibility: 'public', status: 'stable', currentVersionId: 'version-1',
        }),
      ])
    })
    const host = env.authenticatedContext('host').firestore()
    const create = writeBatch(host)
    create.set(doc(host, 'brewCollaborations', 'collab-1'), {
      id: 'collab-1', hostId: 'host', participantIds: ['host'], visibility: 'friends',
      status: 'planned', recipeId: 'recipe-public', recipeVersionId: 'version-1', coffeeId: 'coffee',
      title: 'Misma receta, distintos equipos', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      completedAt: null,
    })
    create.set(doc(host, 'brewCollaborations', 'collab-1', 'participants', 'host'), {
      userId: 'host', displayNameSnapshot: 'Anfitrión', photoUrlSnapshot: '', role: 'host',
      invitationStatus: 'accepted', sensoryNotes: [], joinedAt: serverTimestamp(),
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    await assertSucceeds(create.commit())
    await assertSucceeds(setDoc(doc(host, 'brewCollaborations', 'collab-1', 'participants', 'guest'), {
      userId: 'guest', displayNameSnapshot: 'Invitada', photoUrlSnapshot: '', role: 'participant',
      invitationStatus: 'invited', sensoryNotes: [], comment: '',
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }))

    await assertFails(getDoc(doc(env.authenticatedContext('outsider').firestore(), 'brewCollaborations', 'collab-1')))
    const guest = env.authenticatedContext('guest').firestore()
    await assertSucceeds(getDoc(doc(guest, 'brewCollaborations', 'collab-1', 'participants', 'guest')))
    const accept = writeBatch(guest)
    accept.update(doc(guest, 'brewCollaborations', 'collab-1'), {
      participantIds: ['host', 'guest'], updatedAt: serverTimestamp(),
    })
    accept.update(doc(guest, 'brewCollaborations', 'collab-1', 'participants', 'guest'), {
      invitationStatus: 'accepted', joinedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    await assertSucceeds(accept.commit())
    await assertSucceeds(getDoc(doc(guest, 'brewCollaborations', 'collab-1')))
    await assertFails(updateDoc(doc(guest, 'brewCollaborations', 'collab-1', 'participants', 'guest'), {
      equipmentSnapshot: { brewer: 'V60', unexpected: 'secret' }, updatedAt: serverTimestamp(),
    }))
    await assertFails(updateDoc(doc(guest, 'brewCollaborations', 'collab-1', 'participants', 'guest'), {
      parameters: { technique: 'x'.repeat(301) }, photoUrl: 'data:image/png;base64,abc',
      updatedAt: serverTimestamp(),
    }))

    const result = writeBatch(guest)
    result.update(doc(guest, 'brewCollaborations', 'collab-1'), { updatedAt: serverTimestamp() })
    result.update(doc(guest, 'brewCollaborations', 'collab-1', 'participants', 'guest'), {
      invitationStatus: 'completed', score: 8.7, sensoryNotes: ['Dulzor', 'Claridad'],
      equipmentSnapshot: { brewer: 'V60', grinder: 'C40' },
      parameters: { doseG: 15, waterG: 250, ratio: 16.67, temperatureC: 93, brewTimeSeconds: 180, pours: ['50 g', '200 g'] },
      photoUrl: 'https://example.com/brew.jpg', comment: 'Más limpio con mi molino.',
      completedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    result.set(doc(guest, 'notifications', 'host_brewCollaboration_collab-1_collaboration_updated_guest'), {
      recipientId: 'host', actorId: 'guest', type: 'collaboration_updated', sourceType: 'brewCollaboration',
      sourceId: 'collab-1', title: 'Resultado compartido', body: '', route: '/sesiones/collab-1',
      createdAt: serverTimestamp(), readAt: null,
    })
    result.set(doc(guest, 'socialActivities', 'guest_brewCollaboration_collab-1_brew_completed'), {
      actorId: 'guest', type: 'brew_completed', sourceType: 'brewCollaboration', sourceId: 'collab-1',
      visibility: 'friends', summary: 'Completó una preparación compartida', route: '/sesiones/collab-1',
      createdAt: serverTimestamp(),
    })
    await assertSucceeds(result.commit())
    await assertFails(updateDoc(doc(host, 'brewCollaborations', 'collab-1', 'participants', 'guest'), {
      score: 10, updatedAt: serverTimestamp(),
    }))
    await assertFails(updateDoc(doc(env.authenticatedContext('outsider').firestore(), 'brewCollaborations', 'collab-1'), {
      updatedAt: serverTimestamp(),
    }))
  })

  it('acepta join_brew_session externo con participant self-create en la misma escritura', async () => {
    await seedProfiles('host', 'guest', 'guest2')
    await env.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), 'recipes', 'recipe-join'), {
      authorId: 'host', visibility: 'public', status: 'stable', currentVersionId: 'version-1',
    }))
    const host = env.authenticatedContext('host').firestore()
    const createCollaboration = writeBatch(host)
    createCollaboration.set(doc(host, 'brewCollaborations', 'collab-external'), {
      id: 'collab-external', hostId: 'host', participantIds: ['host'], visibility: 'friends',
      status: 'planned', recipeId: 'recipe-join', recipeVersionId: 'version-1', coffeeId: 'coffee',
      title: 'Sesión por enlace', createdAt: serverTimestamp(), updatedAt: serverTimestamp(), completedAt: null,
    })
    createCollaboration.set(doc(host, 'brewCollaborations', 'collab-external', 'participants', 'host'), {
      userId: 'host', displayNameSnapshot: 'Anfitrión', photoUrlSnapshot: '', role: 'host',
      invitationStatus: 'accepted', sensoryNotes: [], joinedAt: serverTimestamp(),
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    await assertSucceeds(createCollaboration.commit())

    const invitationId = '7'.repeat(64)
    const createInvitation = writeBatch(host)
    rateWrite(createInvitation, host, 'host', 'invitation_external', invitationId)
    createInvitation.set(doc(host, 'socialInvitations', invitationId), {
      ...externalInvitation('host', invitationId, 2),
      type: 'join_brew_session', collaborationId: 'collab-external',
    })
    await assertSucceeds(createInvitation.commit())

    const accept = (participantInvitationId: string, notificationId?: string) => {
      const guest = env.authenticatedContext('guest').firestore()
      const batch = writeBatch(guest)
      batch.update(doc(guest, 'socialInvitations', invitationId), {
        status: 'active', usedCount: 1, acceptedByIds: ['guest'],
        acceptedAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })
      batch.update(doc(guest, 'brewCollaborations', 'collab-external'), {
        participantIds: ['host', 'guest'], updatedAt: serverTimestamp(),
      })
      batch.set(doc(guest, 'brewCollaborations', 'collab-external', 'participants', 'guest'), {
        invitationId: participantInvitationId, userId: 'guest', displayNameSnapshot: 'Invitada',
        photoUrlSnapshot: '', role: 'participant', invitationStatus: 'accepted', sensoryNotes: [],
        joinedAt: serverTimestamp(), createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })
      if (notificationId) batch.set(doc(guest, 'notifications', notificationId), {
        recipientId: 'host', actorId: 'guest', type: 'invitation_accepted', sourceType: 'socialInvitation',
        sourceId: invitationId, title: 'Invitación aceptada', body: '', route: '/sesiones/collab-external',
        createdAt: serverTimestamp(), readAt: null,
      })
      return batch.commit()
    }

    await assertFails(accept('6'.repeat(64)))
    await assertFails(accept(invitationId, `host_socialInvitation_${invitationId}_invitation_accepted`))
    await assertSucceeds(accept(invitationId, `host_socialInvitation_${invitationId}_invitation_accepted_guest`))

    const internalId = 'internal-join-session-01'
    await env.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), 'socialInvitations', internalId), {
      ...internalInvitation('host', 'guest2'), type: 'join_brew_session', collaborationId: 'collab-external',
      createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
    }))
    const guest2 = env.authenticatedContext('guest2').firestore()
    const internalSelfCreate = writeBatch(guest2)
    internalSelfCreate.update(doc(guest2, 'socialInvitations', internalId), {
      status: 'accepted', usedCount: 1, acceptedByIds: ['guest2'],
      acceptedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    internalSelfCreate.update(doc(guest2, 'brewCollaborations', 'collab-external'), {
      participantIds: ['host', 'guest', 'guest2'], updatedAt: serverTimestamp(),
    })
    internalSelfCreate.set(doc(guest2, 'brewCollaborations', 'collab-external', 'participants', 'guest2'), {
      invitationId: internalId, userId: 'guest2', displayNameSnapshot: 'Invitada 2', photoUrlSnapshot: '',
      role: 'participant', invitationStatus: 'accepted', sensoryNotes: [], joinedAt: serverTimestamp(),
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    await assertFails(internalSelfCreate.commit())
  })

  it('solo notifica al autor original cuando una versión pertenece a un fork real', async () => {
    await seedProfiles('owner', 'actor', 'spoof')
    await env.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), 'recipes', 'source-recipe'), {
      authorId: 'owner', visibility: 'public', rootRecipeId: 'source-recipe',
    }))
    const writeFork = (recipientId: string) => {
      const actor = env.authenticatedContext('actor').firestore()
      const batch = writeBatch(actor)
      batch.set(doc(actor, 'recipes', 'fork-recipe'), {
        authorId: 'actor', coffeeId: 'coffee', title: 'Fork V60', objective: 'Adaptar la receta',
        method: 'V60', description: '', slug: 'fork-v60', visibility: 'public', status: 'stable',
        rootRecipeId: 'source-recipe', parentRecipeId: 'source-recipe', forkedFromRecipeId: 'source-recipe',
        forkedFromVersionId: null, currentVersionId: 'fork-version', schemaVersion: 2,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })
      batch.set(doc(actor, 'recipeVersions', 'fork-version'), {
        recipeId: 'fork-recipe', versionNumber: 1, versionLabel: '1.0',
        parameters: { coffeeDoseGrams: 15, waterInputGrams: 250 },
        steps: [], equipmentRequirements: [], changeSummary: 'Adaptación inicial', status: 'stable',
        createdByUserId: 'actor', schemaVersion: 2, createdAt: serverTimestamp(),
      })
      batch.set(doc(actor, 'notifications', `${recipientId}_recipeVersion_fork-version_recipe_version_created`), {
        recipientId, actorId: 'actor', type: 'recipe_version_created', sourceType: 'recipeVersion',
        sourceId: 'fork-version', title: 'Crearon una versión de tu receta', body: '',
        route: '/recetas/fork-recipe', createdAt: serverTimestamp(), readAt: null,
      })
      return batch.commit()
    }
    await assertFails(writeFork('spoof'))
    await assertSucceeds(writeFork('owner'))
  })

  it('autoriza las consultas indexadas solo para el participante correspondiente', async () => {
    await seedProfiles('a', 'b', 'c')
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore(), now = Timestamp.now()
      await Promise.all([
        setDoc(doc(db, 'follows', 'b_a'), {
          followerId: 'b', followingId: 'a', createdAt: now,
        }),
        setDoc(doc(db, 'friendRequests', 'a_b'), {
          senderId: 'a', receiverId: 'b', status: 'pending', createdAt: now, respondedAt: null,
        }),
        setDoc(doc(db, 'friendships', 'b_c'), {
          memberIds: ['b', 'c'], status: 'active', createdAt: now,
        }),
        setDoc(doc(db, 'socialInvitations', 'internal-invitation-123'), {
          inviterId: 'a', recipientUserId: 'b', delivery: 'internal', type: 'brew_recipe',
          status: 'active', createdAt: now,
        }),
        setDoc(doc(db, 'notifications', 'notification-b'), {
          recipientId: 'b', actorId: 'a', type: 'friend_request', sourceType: 'friendRequest',
          sourceId: 'a_b', title: 'Solicitud', route: '/social', createdAt: now, readAt: null,
        }),
      ])
    })
    const b = env.authenticatedContext('b').firestore()
    await assertSucceeds(getDocs(query(
      collection(b, 'follows'), where('followerId', '==', 'b'), orderBy('createdAt', 'desc'),
    )))
    await assertSucceeds(getDocs(query(
      collection(b, 'friendRequests'), where('receiverId', '==', 'b'), where('status', '==', 'pending'), orderBy('createdAt', 'desc'),
    )))
    await assertSucceeds(getDocs(query(
      collection(b, 'friendships'), where('memberIds', 'array-contains', 'b'), where('status', '==', 'active'), orderBy('createdAt', 'desc'),
    )))
    await assertSucceeds(getDocs(query(
      collection(b, 'socialInvitations'), where('recipientUserId', '==', 'b'), where('status', '==', 'active'), orderBy('createdAt', 'desc'),
    )))
    await assertSucceeds(getDocs(query(
      collection(b, 'notifications'), where('recipientId', '==', 'b'), orderBy('createdAt', 'desc'),
    )))

    const outsider = env.authenticatedContext('c').firestore()
    await assertFails(getDocs(query(
      collection(outsider, 'notifications'), where('recipientId', '==', 'b'), orderBy('createdAt', 'desc'),
    )))
  })
})
