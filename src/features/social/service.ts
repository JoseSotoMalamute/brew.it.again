import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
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
  type Transaction,
} from 'firebase/firestore'
import { db } from '@/firebase/client'
import { normalizeText } from '@/lib/utils'
import type { Recipe, RecipeVersion, UserProfile } from '@/types'
import type {
  BrewCollaboration,
  CollaborationParticipant,
  FriendRequest,
  Friendship,
  InvitationType,
  RelationshipState,
  SocialActivity,
  SocialCounts,
  SocialInvitation,
  SocialNotification,
  SocialRecipeSnapshot,
  SocialUserSnapshot,
} from './types'
import {
  blockId,
  buildInvitationUrl,
  followId,
  friendRequestId,
  friendshipId,
  friendshipIdCandidates,
  generateInvitationToken,
  getEffectiveInvitationStatus,
  hashInvitationToken,
} from './utils'

const invitationTypes: readonly InvitationType[] = [
  'friend',
  'brew_recipe',
  'try_coffee',
  'compare_versions',
  'join_challenge',
  'join_brew_session',
]
const invitationStatuses = ['active', 'accepted', 'declined', 'expired', 'revoked'] as const
const externalInvitationTokens = new WeakMap<object, string>()

const documents = <T>(snapshot: Awaited<ReturnType<typeof getDocs>>) =>
  snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as Record<string, unknown>) }) as T)

function withoutUndefined(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutUndefined)
  if (value instanceof Date || value instanceof Timestamp) return value
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, withoutUndefined(item)]),
    )
  return value
}

function userSnapshot(profile: UserProfile): SocialUserSnapshot {
  return {
    userId: profile.uid,
    displayName: profile.displayName,
    username: profile.username,
    avatarUrl: profile.avatarUrl,
  }
}

function recipeSnapshot(recipe?: Recipe, version?: RecipeVersion): SocialRecipeSnapshot | undefined {
  if (!recipe) return undefined
  const parameters = version?.parameters
  return {
    recipeId: recipe.id,
    recipeVersionId: version?.id,
    title: recipe.title,
    method: recipe.method,
    versionLabel: version?.versionLabel || (version ? String(version.versionNumber) : undefined),
    coffeeDoseGrams: parameters?.coffeeDoseGrams,
    waterInputGrams: parameters?.waterInputGrams,
    waterTemperatureC: parameters?.waterTemperatureC,
    brewTimeSeconds: parameters?.brewTimeSeconds,
  }
}

function publicInvitationSnapshot(input: InvitationInput, snapshot?: SocialRecipeSnapshot) {
  return {
    inviterDisplayName: input.inviter.displayName,
    inviterUsername: input.inviter.username,
    typeLabel: input.type,
    recipeTitle: snapshot?.title || '',
    versionLabel: snapshot?.versionLabel || '',
    method: snapshot?.method || '',
    message: input.message?.trim().slice(0, 240) || '',
  }
}

function invitationFromData(id: string, data: Record<string, unknown>): SocialInvitation {
  const publicSnapshot = (data.publicSnapshot || {}) as Record<string, unknown>
  const recipeId = typeof data.recipeId === 'string' ? data.recipeId : undefined
  const recipeVersionId = typeof data.recipeVersionId === 'string' ? data.recipeVersionId : undefined
  const type = invitationTypes.includes(data.type as InvitationType) ? (data.type as InvitationType) : 'brew_recipe'
  const status = invitationStatuses.includes(data.status as (typeof invitationStatuses)[number])
    ? (data.status as SocialInvitation['status'])
    : 'revoked'
  return {
    id,
    inviterId: String(data.inviterId || ''),
    inviterSnapshot: {
      userId: String(data.inviterId || ''),
      displayName: String(publicSnapshot.inviterDisplayName || ''),
      username: String(publicSnapshot.inviterUsername || ''),
      avatarUrl: null,
    },
    type,
    delivery: data.delivery === 'external' ? 'external' : 'internal',
    recipientUserId: typeof data.recipientUserId === 'string' ? data.recipientUserId : undefined,
    recipeId,
    recipeVersionId,
    brewId: typeof data.brewId === 'string' ? data.brewId : undefined,
    coffeeId: typeof data.coffeeId === 'string' ? data.coffeeId : undefined,
    challengeId: typeof data.challengeId === 'string' ? data.challengeId : undefined,
    brewSessionId: typeof data.brewSessionId === 'string' ? data.brewSessionId : undefined,
    comparisonId: typeof data.comparisonId === 'string' ? data.comparisonId : undefined,
    collaborationId: typeof data.collaborationId === 'string' ? data.collaborationId : undefined,
    recipeSnapshot: recipeId
      ? {
          recipeId,
          recipeVersionId,
          title: String(publicSnapshot.recipeTitle || ''),
          versionLabel: String(publicSnapshot.versionLabel || '') || undefined,
          method: String(publicSnapshot.method || '') || undefined,
        }
      : undefined,
    message: String(publicSnapshot.message || '') || undefined,
    status,
    expiresAt: data.expiresAt as SocialInvitation['expiresAt'],
    maxUses: Number(data.maxUses || 1),
    usedCount: Number(data.usedCount || 0),
    createdAt: data.createdAt as SocialInvitation['createdAt'],
    updatedAt: data.updatedAt as SocialInvitation['updatedAt'],
    acceptedAt: data.acceptedAt as SocialInvitation['acceptedAt'],
    revokedAt: data.revokedAt as SocialInvitation['revokedAt'],
    acceptedByUserId: Array.isArray(data.acceptedByIds)
      ? String((data.acceptedByIds as unknown[]).at(-1) || '') || undefined
      : undefined,
  }
}

function isPermissionDenied(error: unknown) {
  if (!error || typeof error !== 'object' || !('code' in error)) return false
  const code = String((error as { code?: unknown }).code || '')
  return code === 'permission-denied' || code === 'firestore/permission-denied'
}

function timestampMillis(value: unknown) {
  if (value instanceof Timestamp) return value.toMillis()
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'string') return Date.parse(value) || 0
  return 0
}

async function getBlockState(viewerId: string, targetId: string) {
  const [blockedByViewer, blockedByTarget] = await Promise.all([
    getDoc(doc(db, 'blocks', blockId(viewerId, targetId))),
    getDoc(doc(db, 'blocks', blockId(targetId, viewerId))),
  ])
  return { blockedByViewer: blockedByViewer.exists(), blockedByTarget: blockedByTarget.exists() }
}

async function blockedUserIds(userId: string) {
  const [blocked, blockedBy] = await Promise.all([
    getDocs(query(collection(db, 'blocks'), where('blockerId', '==', userId), limit(100))),
    getDocs(query(collection(db, 'blocks'), where('blockedId', '==', userId), limit(100))),
  ])
  return new Set([
    ...documents<{ blockedId: string }>(blocked).map((item) => item.blockedId),
    ...documents<{ blockerId: string }>(blockedBy).map((item) => item.blockerId),
  ])
}

async function profilesByIds(ids: string[]): Promise<UserProfile[]> {
  const unique = [...new Set(ids.filter(Boolean))].slice(0, 100)
  if (!unique.length) return []
  const profiles = await Promise.all(
    unique.map(async (id) => {
      try {
        const snapshot = await getDoc(doc(db, 'users', id))
        return snapshot.exists() ? ({ uid: id, ...snapshot.data() } as UserProfile) : null
      } catch (error) {
        if (isPermissionDenied(error)) return null
        throw error
      }
    }),
  )
  const byId = new Map(profiles.filter((profile): profile is UserProfile => profile !== null).map((profile) => [profile.uid, profile]))
  return unique.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []))
}

type RateAction = 'friend_request' | 'invitation_internal' | 'invitation_external' | 'comment'

const ratePolicies: Record<RateAction, { max: number; windowMs: number }> = {
  friend_request: { max: 20, windowMs: 60 * 60_000 },
  invitation_internal: { max: 50, windowMs: 24 * 60 * 60_000 },
  invitation_external: { max: 20, windowMs: 24 * 60 * 60_000 },
  comment: { max: 10, windowMs: 60_000 },
}

async function advanceRateLimit(
  transaction: Transaction,
  userId: string,
  action: RateAction,
  operationId: string,
) {
  const policy = ratePolicies[action]
  const ref = doc(db, 'socialRateLimits', `${userId}_${action}`)
  const snapshot = await transaction.get(ref)
  const now = Timestamp.now()
  const previousStart = snapshot.data()?.windowStartedAt as Timestamp | undefined
  const sameWindow = previousStart && now.toMillis() - previousStart.toMillis() < policy.windowMs
  const count = sameWindow ? Number(snapshot.data()?.count || 0) + 1 : 1
  if (count > policy.max) throw new Error('rate-limit')
  transaction.set(ref, {
    uid: userId,
    action,
    count,
    windowStartedAt: sameWindow ? previousStart : serverTimestamp(),
    lastOperationId: operationId,
    updatedAt: serverTimestamp(),
  })
}

function notificationRecord(input: {
  recipientId: string
  actor: UserProfile
  type: 'friend_request' | 'friend_request_accepted' | 'invitation' | 'invitation_accepted' | 'comment' | 'reaction' | 'collaboration_updated'
  sourceType: 'friendRequest' | 'socialInvitation' | 'comment' | 'reaction' | 'brewCollaboration'
  sourceId: string
  route: string
  title: string
  body: string
}) {
  return {
    recipientId: input.recipientId,
    actorId: input.actor.uid,
    type: input.type,
    sourceType: input.sourceType,
    sourceId: input.sourceId,
    route: input.route,
    title: input.title,
    body: input.body,
    readAt: null,
    createdAt: serverTimestamp(),
  }
}

export async function getRelationshipState(viewerId: string, targetId: string): Promise<RelationshipState> {
  if (viewerId === targetId)
    return {
      isSelf: true,
      isFollowing: false,
      isFollowedBy: false,
      areFriends: false,
      friendship: null,
      blockedByViewer: false,
      blockedByTarget: false,
      request: null,
      requestDirection: null,
    }

  const [
    blockedByViewerSnap,
    blockedByTargetSnap,
    followingSnap,
    followedBySnap,
    outgoingRequestSnap,
    incomingRequestSnap,
    friendshipSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'blocks', blockId(viewerId, targetId))),
    getDoc(doc(db, 'blocks', blockId(targetId, viewerId))),
    getDoc(doc(db, 'follows', followId(viewerId, targetId))),
    getDoc(doc(db, 'follows', followId(targetId, viewerId))),
    getDoc(doc(db, 'friendRequests', friendRequestId(viewerId, targetId))),
    getDoc(doc(db, 'friendRequests', friendRequestId(targetId, viewerId))),
    getDoc(doc(db, 'friendships', friendshipId(viewerId, targetId))),
  ])

  const blockedByViewer = blockedByViewerSnap.exists()
  const blockedByTarget = blockedByTargetSnap.exists()

  if (blockedByViewer || blockedByTarget)
    return {
      isSelf: false,
      isFollowing: false,
      isFollowedBy: false,
      areFriends: false,
      friendship: null,
      blockedByViewer,
      blockedByTarget,
      request: null,
      requestDirection: null,
    }

  const outgoingRequest = outgoingRequestSnap.exists() && outgoingRequestSnap.data()?.status === 'pending'
    ? ({ id: outgoingRequestSnap.id, ...outgoingRequestSnap.data() } as FriendRequest)
    : null
  const incomingRequest = incomingRequestSnap.exists() && incomingRequestSnap.data()?.status === 'pending'
    ? ({ id: incomingRequestSnap.id, ...incomingRequestSnap.data() } as FriendRequest)
    : null
  const request = outgoingRequest || incomingRequest

  const friendship = friendshipSnap.exists() && friendshipSnap.data()?.status === 'active'
    ? ({ id: friendshipSnap.id, ...friendshipSnap.data() } as Friendship)
    : null

  return {
    isSelf: false,
    isFollowing: followingSnap.exists(),
    isFollowedBy: followedBySnap.exists(),
    areFriends: Boolean(friendship),
    friendship,
    blockedByViewer,
    blockedByTarget,
    request,
    requestDirection: outgoingRequest ? 'outgoing' : incomingRequest ? 'incoming' : null,
  }
}

export async function setFollowState(followerId: string, followedUserId: string, active: boolean) {
  if (followerId === followedUserId) throw new Error('self-follow')
  const ref = doc(db, 'follows', followId(followerId, followedUserId))
  if (!active) {
    const existing = await getDocs(
      query(
        collection(db, 'follows'),
        where('followerId', '==', followerId),
        where('followingId', '==', followedUserId),
        limit(1),
      ),
    )
    const item = existing.docs[0]
    if (item) await deleteDoc(item.ref)
    return
  }
  const blockState = await getBlockState(followerId, followedUserId)
  if (blockState.blockedByViewer || blockState.blockedByTarget) throw new Error('blocked')
  return setDoc(ref, {
    followerId,
    followingId: followedUserId,
    followedUserId,
    createdAt: serverTimestamp(),
  })
}

async function countVisible(queryPromise: ReturnType<typeof getCountFromServer>) {
  try {
    return (await queryPromise).data().count
  } catch (error) {
    if (isPermissionDenied(error)) return 0
    throw error
  }
}

export async function getSocialCounts(userId: string, viewerId: string = userId): Promise<SocialCounts> {
  const [followers, following, friends] = await Promise.all([
    countVisible(getCountFromServer(query(collection(db, 'follows'), where('followingId', '==', userId)))),
    countVisible(getCountFromServer(query(collection(db, 'follows'), where('followerId', '==', userId)))),
    viewerId === userId
      ? countVisible(
          getCountFromServer(
            query(collection(db, 'friendships'), where('memberIds', 'array-contains', userId), where('status', '==', 'active')),
          ),
        )
      : Promise.resolve(0),
  ])
  return {
    followers,
    following,
    friends,
  }
}

export async function listFollowers(userId: string) {
  const snapshot = await getDocs(query(collection(db, 'follows'), where('followingId', '==', userId), limit(100)))
  return profilesByIds(documents<{ followerId: string }>(snapshot).map((item) => item.followerId))
}

export async function listFollowing(userId: string) {
  const snapshot = await getDocs(query(collection(db, 'follows'), where('followerId', '==', userId), limit(100)))
  return profilesByIds(
    documents<{ followingId: string; followedUserId?: string }>(snapshot).map(
      (item) => item.followedUserId || item.followingId,
    ),
  )
}

export async function listFriends(userId: string) {
  const snapshot = await getDocs(
    query(
      collection(db, 'friendships'),
      where('memberIds', 'array-contains', userId),
      where('status', '==', 'active'),
      limit(100),
    ),
  )
  const ids = documents<Friendship>(snapshot).map((item) => item.memberIds.find((id) => id !== userId) || '')
  return profilesByIds(ids)
}

export async function listFriendRequests(userId: string) {
  const [received, sent] = await Promise.all([
    getDocs(
      query(
        collection(db, 'friendRequests'),
        where('receiverId', '==', userId),
        where('status', '==', 'pending'),
        orderBy('createdAt', 'desc'),
        limit(50),
      ),
    ),
    getDocs(
      query(
        collection(db, 'friendRequests'),
        where('senderId', '==', userId),
        where('status', '==', 'pending'),
        orderBy('createdAt', 'desc'),
        limit(50),
      ),
    ),
  ])
  const receivedItems = documents<FriendRequest>(received)
  const sentItems = documents<FriendRequest>(sent)
  const profiles = await profilesByIds([
    ...receivedItems.map((item) => item.senderId),
    ...sentItems.map((item) => item.receiverId),
  ])
  const profileMap = new Map(profiles.map((profile) => [profile.uid, userSnapshot(profile)]))
  return {
    received: receivedItems.map((item) => ({ ...item, senderSnapshot: profileMap.get(item.senderId) })),
    sent: sentItems.map((item) => ({ ...item, receiverSnapshot: profileMap.get(item.receiverId) })),
  }
}

export async function sendFriendRequest(sender: UserProfile, receiver: UserProfile) {
  if (sender.uid === receiver.uid) throw new Error('self-request')
  const id = friendRequestId(sender.uid, receiver.uid)
  const state = await getRelationshipState(sender.uid, receiver.uid)
  if (state.blockedByViewer || state.blockedByTarget) throw new Error('blocked')
  if (state.areFriends) throw new Error('already-friends')
  if (state.request) throw new Error('duplicate-request')
  await runTransaction(db, async (transaction) => {
    await advanceRateLimit(transaction, sender.uid, 'friend_request', id)
    transaction.set(doc(db, 'friendRequests', id), {
      senderId: sender.uid,
      receiverId: receiver.uid,
      status: 'pending',
      createdAt: serverTimestamp(),
      respondedAt: null,
    })
    transaction.set(
      doc(db, 'notifications', `${receiver.uid}_friendRequest_${id}_friend_request`),
      notificationRecord({
        recipientId: receiver.uid,
        actor: sender,
        type: 'friend_request',
        sourceType: 'friendRequest',
        sourceId: id,
        route: `/usuarios/${sender.username}`,
        title: 'Nueva solicitud de amistad',
        body: `${sender.displayName} quiere preparar y comparar recetas contigo.`,
      }),
    )
  })
  return id
}

export async function cancelFriendRequest(actorId: string, request: FriendRequest) {
  if (request.senderId !== actorId || request.status !== 'pending') throw new Error('not-allowed')
  return updateDoc(doc(db, 'friendRequests', request.id), {
    status: 'cancelled',
    respondedAt: serverTimestamp(),
  })
}

export async function respondToFriendRequest(
  actor: UserProfile,
  request: FriendRequest,
  decision: 'accepted' | 'rejected',
) {
  if (request.receiverId !== actor.uid || request.status !== 'pending') throw new Error('not-allowed')
  const blockState = await getBlockState(actor.uid, request.senderId)
  if (blockState.blockedByViewer || blockState.blockedByTarget) throw new Error('blocked')
  await runTransaction(db, async (transaction) => {
    const requestRef = doc(db, 'friendRequests', request.id)
    const snapshot = await transaction.get(requestRef)
    if (!snapshot.exists() || snapshot.data().status !== 'pending') throw new Error('already-processed')
    transaction.update(requestRef, {
      status: decision,
      respondedAt: serverTimestamp(),
    })
    if (decision === 'accepted') {
      transaction.set(doc(db, 'friendships', request.id), {
        memberIds: [request.senderId, request.receiverId],
        status: 'active',
        createdAt: serverTimestamp(),
      })
      transaction.set(
        doc(db, 'notifications', `${request.senderId}_friendRequest_${request.id}_friend_request_accepted`),
        notificationRecord({
          recipientId: request.senderId,
          actor,
          type: 'friend_request_accepted',
          sourceType: 'friendRequest',
          sourceId: request.id,
          route: `/usuarios/${actor.username}`,
          title: 'Solicitud aceptada',
          body: `${actor.displayName} aceptó tu solicitud.`,
        }),
      )
    }
  })
}

export async function removeFriendship(actorId: string, friendship: Friendship) {
  if (!friendship.memberIds.includes(actorId)) throw new Error('not-allowed')
  const existing = await getDocs(
    query(
      collection(db, 'friendships'),
      where('memberIds', 'array-contains', actorId),
      where('status', '==', 'active'),
      limit(100),
    ),
  )
  const item = existing.docs.find((candidate) => candidate.id === friendship.id)
  if (item) await deleteDoc(item.ref)
}

export async function blockUser(blockerId: string, blockedUserId: string) {
  if (blockerId === blockedUserId) throw new Error('self-block')
  const blockState = await getBlockState(blockerId, blockedUserId)
  if (blockState.blockedByViewer) return
  const blockRef = doc(db, 'blocks', blockId(blockerId, blockedUserId))
  if (blockState.blockedByTarget) {
    await setDoc(blockRef, { blockerId, blockedId: blockedUserId, createdAt: serverTimestamp() })
    return
  }

  const [following, followedBy, sentRequests, receivedRequests, friendships] = await Promise.all([
    getDocs(query(collection(db, 'follows'), where('followerId', '==', blockerId), where('followingId', '==', blockedUserId), limit(1))),
    getDocs(query(collection(db, 'follows'), where('followerId', '==', blockedUserId), where('followingId', '==', blockerId), limit(1))),
    getDocs(query(collection(db, 'friendRequests'), where('senderId', '==', blockerId), where('receiverId', '==', blockedUserId), limit(10))),
    getDocs(query(collection(db, 'friendRequests'), where('senderId', '==', blockedUserId), where('receiverId', '==', blockerId), limit(10))),
    getDocs(query(collection(db, 'friendships'), where('memberIds', 'array-contains', blockerId), where('status', '==', 'active'), limit(100))),
  ])
  const batch = writeBatch(db)
  batch.set(blockRef, {
    blockerId,
    blockedId: blockedUserId,
    createdAt: serverTimestamp(),
  })
  for (const item of [...following.docs, ...followedBy.docs, ...sentRequests.docs, ...receivedRequests.docs])
    batch.delete(item.ref)
  for (const item of friendships.docs) {
    const memberIds = item.data().memberIds
    if (Array.isArray(memberIds) && memberIds.includes(blockedUserId)) batch.delete(item.ref)
  }
  await batch.commit()
}

export async function unblockUser(blockerId: string, blockedUserId: string) {
  const existing = await getDocs(
    query(
      collection(db, 'blocks'),
      where('blockerId', '==', blockerId),
      where('blockedId', '==', blockedUserId),
      limit(1),
    ),
  )
  const item = existing.docs[0]
  if (item) await deleteDoc(item.ref)
}

export async function searchUsers(term: string, viewerId?: string) {
  const normalized = normalizeText(term).replace(/^@/, '')
  const parts = normalized.split(' ').filter(Boolean)
  const queryTerm = parts[0]
  if (!queryTerm || queryTerm.length < 2) return []
  let profiles: UserProfile[] = []
  try {
    profiles = documents<UserProfile>(
      await getDocs(
        query(
          collection(db, 'users'),
          where('searchKeywords', 'array-contains', queryTerm),
          limit(40),
        ),
      ),
    )
  } catch {
    const snapshot = await getDocs(
      query(
        collection(db, 'users'),
        orderBy('usernameNormalized'),
        where('usernameNormalized', '>=', queryTerm),
        where('usernameNormalized', '<=', `${queryTerm}\uf8ff`),
        limit(40),
      ),
    )
    profiles = documents<UserProfile>(snapshot)
  }
  if (parts.length > 1) {
    profiles = profiles.filter((profile) => {
      const disp = profile.displayNameNormalized || normalizeText(profile.displayName || '')
      const usr = profile.usernameNormalized || normalizeText(profile.username || '')
      return parts.every((part) => disp.includes(part) || usr.includes(part))
    })
  }
  if (!viewerId) return profiles
  const [blocked, blockedBy] = await Promise.all([
    getDocs(query(collection(db, 'blocks'), where('blockerId', '==', viewerId), limit(100))),
    getDocs(query(collection(db, 'blocks'), where('blockedId', '==', viewerId), limit(100))),
  ])
  const hidden = new Set([
    ...documents<{ blockedId: string }>(blocked).map((item) => item.blockedId),
    ...documents<{ blockerId: string }>(blockedBy).map((item) => item.blockerId),
    viewerId,
  ])
  return profiles.filter((profile) => !hidden.has(profile.uid))
}

type InvitationInput = {
  inviter: UserProfile
  type: InvitationType
  recipe?: Recipe
  version?: RecipeVersion
  brewId?: string
  coffeeId?: string
  challengeId?: string
  brewSessionId?: string
  comparisonId?: string
  collaborationId?: string
  message?: string
}

export async function createInternalInvitation(
  input: InvitationInput & { recipient: UserProfile },
) {
  if (input.inviter.uid === input.recipient.uid) throw new Error('self-invitation')
  if (input.collaborationId && input.type !== 'join_brew_session') throw new Error('invalid-collaboration-invitation')
  const relationship = await getRelationshipState(input.inviter.uid, input.recipient.uid)
  if (relationship.blockedByViewer || relationship.blockedByTarget) throw new Error('blocked')
  const invitationPrivacy = input.recipient.invitationPrivacy || 'friends'
  if (
    invitationPrivacy === 'nobody' ||
    (invitationPrivacy === 'friends' && !relationship.areFriends) ||
    (invitationPrivacy === 'followers' && !relationship.isFollowing)
  )
    throw new Error('invitation-restricted')
  if (input.collaborationId && !relationship.areFriends) throw new Error('collaboration-requires-friend')
  const invitationRef = doc(collection(db, 'socialInvitations'))
  const snapshot = recipeSnapshot(input.recipe, input.version)
  const invitation = withoutUndefined({
    inviterId: input.inviter.uid,
    recipientUserId: input.recipient.uid,
    delivery: 'internal',
    type: input.type,
    status: 'active',
    recipeId: input.recipe?.id,
    recipeVersionId: input.version?.id,
    brewId: input.brewId,
    coffeeId: input.coffeeId,
    challengeId: input.challengeId,
    brewSessionId: input.brewSessionId,
    comparisonId: input.comparisonId,
    collaborationId: input.collaborationId,
    publicSnapshot: publicInvitationSnapshot(input, snapshot),
    tokenHash: null,
    expiresAt: Timestamp.fromMillis(Date.now() + 30 * 24 * 60 * 60_000),
    maxUses: 1,
    usedCount: 0,
    acceptedByIds: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    acceptedAt: null,
  }) as Record<string, unknown>
  await runTransaction(db, async (transaction) => {
    const collaboration = input.collaborationId
      ? await transaction.get(doc(db, 'brewCollaborations', input.collaborationId))
      : null
    if (collaboration && (!collaboration.exists() || collaboration.data().hostId !== input.inviter.uid))
      throw new Error('not-collaboration-host')
    if (collaboration && !['planned', 'active'].includes(String(collaboration.data().status)))
      throw new Error('collaboration-unavailable')
    if (collaboration && Array.isArray(collaboration.data().participantIds) && collaboration.data().participantIds.length >= 12)
      throw new Error('collaboration-full')
    const participantRef = input.collaborationId
      ? doc(db, 'brewCollaborations', input.collaborationId, 'participants', input.recipient.uid)
      : null
    const participant = participantRef ? await transaction.get(participantRef) : null
    if (participant?.exists()) throw new Error('already-participant')
    await advanceRateLimit(transaction, input.inviter.uid, 'invitation_internal', invitationRef.id)
    transaction.set(invitationRef, invitation)
    if (participantRef)
      transaction.set(
        participantRef,
        {
          userId: input.recipient.uid,
          displayNameSnapshot: input.recipient.displayName,
          photoUrlSnapshot: input.recipient.avatarUrl || '',
          role: 'participant',
          invitationStatus: 'invited',
          sensoryNotes: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      )
    transaction.set(
      doc(db, 'notifications', `${input.recipient.uid}_socialInvitation_${invitationRef.id}_invitation`),
      notificationRecord({
        recipientId: input.recipient.uid,
        actor: input.inviter,
        type: 'invitation',
        sourceType: 'socialInvitation',
        sourceId: invitationRef.id,
        route: '/comunidad?tab=invitations',
        title: input.type === 'compare_versions' ? 'Invitación a comparar' : 'Invitación a preparar',
        body: snapshot?.title
          ? `${input.inviter.displayName} te invitó: ${snapshot.title}.`
          : `${input.inviter.displayName} quiere preparar y comparar contigo.`,
      }),
    )
  })
  return invitationFromData(invitationRef.id, invitation)
}

export async function createExternalInvitation(
  input: InvitationInput & { expiresInDays?: number; maxUses?: number },
) {
  if (input.collaborationId && input.type !== 'join_brew_session') throw new Error('invalid-collaboration-invitation')
  const grantsCollaborationAccess = input.type === 'join_brew_session' && Boolean(input.collaborationId)
  if (
    input.recipe &&
    !['public', 'unlisted'].includes(input.recipe.visibility) &&
    !grantsCollaborationAccess
  )
    throw new Error('external-content-private')
  const rawToken = generateInvitationToken()
  const tokenHash = await hashInvitationToken(rawToken)
  const invitationRef = doc(db, 'socialInvitations', tokenHash)
  const expiresInDays = Math.min(30, Math.max(1, Math.round(input.expiresInDays ?? 7)))
  const maxUses = Math.min(20, Math.max(1, Math.round(input.maxUses ?? 1)))
  const snapshot = recipeSnapshot(input.recipe, input.version)
  const invitation = withoutUndefined({
    inviterId: input.inviter.uid,
    recipientUserId: null,
    delivery: 'external',
    type: input.type,
    status: 'active',
    recipeId: input.recipe?.id,
    recipeVersionId: input.version?.id,
    brewId: input.brewId,
    coffeeId: input.coffeeId,
    challengeId: input.challengeId,
    brewSessionId: input.brewSessionId,
    comparisonId: input.comparisonId,
    collaborationId: input.collaborationId,
    publicSnapshot: publicInvitationSnapshot(input, snapshot),
    tokenHash,
    expiresAt: Timestamp.fromMillis(Date.now() + expiresInDays * 24 * 60 * 60_000),
    maxUses,
    usedCount: 0,
    acceptedByIds: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    acceptedAt: null,
  }) as Record<string, unknown>
  await runTransaction(db, async (transaction) => {
    if (input.collaborationId) {
      const collaboration = await transaction.get(doc(db, 'brewCollaborations', input.collaborationId))
      if (!collaboration.exists() || collaboration.data().hostId !== input.inviter.uid)
        throw new Error('not-collaboration-host')
      if (!['planned', 'active'].includes(String(collaboration.data().status)))
        throw new Error('collaboration-unavailable')
      const participantIds = collaboration.data().participantIds
      if (Array.isArray(participantIds) && participantIds.length >= 12) throw new Error('collaboration-full')
    }
    await advanceRateLimit(transaction, input.inviter.uid, 'invitation_external', tokenHash)
    transaction.set(invitationRef, invitation)
  })
  return {
    invitation: invitationFromData(tokenHash, invitation),
    rawToken,
    token: rawToken,
    url: buildInvitationUrl(rawToken),
  }
}

export async function resolveExternalInvitation(token: string) {
  if (!/^[A-Za-z0-9_-]{43,128}$/u.test(token)) return null
  const tokenHash = await hashInvitationToken(token)
  let snapshot
  try {
    snapshot = await getDoc(doc(db, 'socialInvitations', tokenHash))
  } catch (error) {
    if (isPermissionDenied(error)) return null
    throw error
  }
  if (!snapshot.exists()) return null
  if (snapshot.data().delivery !== 'external' || snapshot.data().tokenHash !== tokenHash) return null
  const invitation = invitationFromData(snapshot.id, snapshot.data())
  const resolved = { ...invitation, effectiveStatus: getEffectiveInvitationStatus(invitation) }
  externalInvitationTokens.set(resolved, token)
  return resolved
}

export async function acceptInvitation(invitationOrToken: SocialInvitation | string, actor: UserProfile) {
  const rawToken =
    typeof invitationOrToken === 'string'
      ? invitationOrToken
      : invitationOrToken.delivery === 'external'
        ? externalInvitationTokens.get(invitationOrToken)
        : undefined
  if (typeof invitationOrToken !== 'string' && invitationOrToken.delivery === 'external' && !rawToken)
    throw new Error('external-token-required')
  const invitationId = rawToken ? await hashInvitationToken(rawToken) : (invitationOrToken as SocialInvitation).id
  if (typeof invitationOrToken !== 'string' && invitationOrToken.id !== invitationId)
    throw new Error('invalid-invitation')

  return runTransaction(db, async (transaction) => {
    const invitationRef = doc(db, 'socialInvitations', invitationId)
    const snapshot = await transaction.get(invitationRef)
    if (!snapshot.exists()) throw new Error('invalid-invitation')
    const invitation = invitationFromData(snapshot.id, snapshot.data())
    const data = snapshot.data()
    const inviterId = typeof data.inviterId === 'string' ? data.inviterId : ''
    if (!inviterId || inviterId === actor.uid) throw new Error('invalid-invitation')
    if (data.delivery === 'external' && (!rawToken || data.tokenHash !== invitationId))
      throw new Error('external-token-required')
    const acceptedByIds = Array.isArray(data.acceptedByIds) ? (data.acceptedByIds as string[]) : []
    if (acceptedByIds.includes(actor.uid)) return { alreadyAccepted: true, invitation }
    if (getEffectiveInvitationStatus(invitation) !== 'active') throw new Error('inactive-invitation')
    if (data.delivery === 'internal' && data.recipientUserId !== actor.uid) throw new Error('not-recipient')
    const usedCount = Number(data.usedCount || 0) + 1
    const maxUses = Number(data.maxUses || 1)
    const collaborationRef = data.collaborationId
      ? doc(db, 'brewCollaborations', String(data.collaborationId))
      : null
    const collaboration = collaborationRef ? await transaction.get(collaborationRef) : null
    const participantRef = collaborationRef
      ? doc(db, 'brewCollaborations', collaborationRef.id, 'participants', actor.uid)
      : null
    const participant = participantRef ? await transaction.get(participantRef) : null
    if (collaborationRef && data.type !== 'join_brew_session') throw new Error('invalid-collaboration-invitation')
    if (
      collaborationRef &&
      (!collaboration?.exists() ||
        collaboration.data().hostId !== inviterId ||
        !['planned', 'active'].includes(String(collaboration.data().status)))
    )
      throw new Error('collaboration-unavailable')
    const participantIds = collaboration?.exists() && Array.isArray(collaboration.data().participantIds)
      ? (collaboration.data().participantIds as string[])
      : []
    if (participantRef && data.delivery === 'internal') {
      if (
        !participant?.exists() ||
        participant.data().invitationStatus !== 'invited'
      )
        throw new Error('participant-invitation-missing')
    }
    if (participantRef && data.delivery === 'external') {
      if (participant?.exists() || participantIds.includes(actor.uid)) throw new Error('already-participant')
      if (participantIds.length >= 12) throw new Error('collaboration-full')
    }

    const friendshipIds = data.type === 'friend' ? friendshipIdCandidates(inviterId, actor.uid) : []
    const friendships = await Promise.all(
      friendshipIds.map((id) => transaction.get(doc(db, 'friendships', id))),
    )
    const activeFriendship = friendships.find((item) => item.exists() && item.data().status === 'active')
    const nextStatus = usedCount >= maxUses || data.delivery === 'internal' ? 'accepted' : 'active'
    transaction.update(invitationRef, {
      acceptedByIds: [...acceptedByIds, actor.uid],
      usedCount,
      status: nextStatus,
      acceptedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    if (data.type === 'friend' && !activeFriendship) {
      const memberIds = [inviterId, actor.uid].sort() as [string, string]
      transaction.set(doc(db, 'friendships', friendshipId(inviterId, actor.uid)), {
        memberIds,
        status: 'active',
        invitationId,
        createdAt: serverTimestamp(),
      })
    }
    if (collaborationRef && collaboration?.exists()) {
      transaction.update(collaborationRef, {
        participantIds: [...new Set([...participantIds, actor.uid])],
        updatedAt: serverTimestamp(),
      })
      if (data.delivery === 'internal')
        transaction.update(participantRef!, {
          invitationStatus: 'accepted',
          joinedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      else
        transaction.set(participantRef!, {
          userId: actor.uid,
          displayNameSnapshot: actor.displayName,
          photoUrlSnapshot: actor.avatarUrl || '',
          role: 'participant',
          invitationStatus: 'accepted',
          invitationId,
          sensoryNotes: [],
          joinedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
    }
    transaction.set(
      doc(db, 'notifications', `${inviterId}_socialInvitation_${invitationId}_invitation_accepted_${actor.uid}`),
      notificationRecord({
        recipientId: inviterId,
        actor,
        type: 'invitation_accepted',
        sourceType: 'socialInvitation',
        sourceId: invitationId,
        route: data.collaborationId ? `/sesiones/${String(data.collaborationId)}` : `/usuarios/${actor.username}`,
        title: 'Invitación aceptada',
        body: `${actor.displayName} aceptó tu invitación.`,
      }),
    )
    transaction.set(doc(db, 'socialActivities', `${actor.uid}_socialInvitation_${invitationId}_invitation_accepted`), {
      actorId: actor.uid,
      type: 'invitation_accepted',
      sourceType: 'socialInvitation',
      sourceId: invitationId,
      visibility: 'friends',
      summary: `${actor.displayName} aceptó una invitación para preparar.`,
      route: data.collaborationId ? `/sesiones/${String(data.collaborationId)}` : `/usuarios/${actor.username}`,
      createdAt: serverTimestamp(),
    })
    return {
      alreadyAccepted: false,
      invitation: { ...invitation, status: nextStatus, usedCount, acceptedByUserId: actor.uid },
    }
  })
}

export async function declineInvitation(userId: string, invitation: SocialInvitation) {
  if (
    invitation.delivery !== 'internal' ||
    invitation.recipientUserId !== userId ||
    invitation.status !== 'active'
  )
    throw new Error('not-recipient')
  return runTransaction(db, async (transaction) => {
    const ref = doc(db, 'socialInvitations', invitation.id)
    const snapshot = await transaction.get(ref)
    if (!snapshot.exists()) throw new Error('invalid-invitation')
    const current = invitationFromData(snapshot.id, snapshot.data())
    if (
      current.delivery !== 'internal' ||
      current.recipientUserId !== userId ||
      getEffectiveInvitationStatus(current) !== 'active'
    )
      throw new Error('inactive-invitation')
    transaction.update(ref, { status: 'declined', updatedAt: serverTimestamp() })
  })
}

export async function revokeInvitation(inviterId: string, invitationId: string) {
  return runTransaction(db, async (transaction) => {
    const ref = doc(db, 'socialInvitations', invitationId)
    const snapshot = await transaction.get(ref)
    if (!snapshot.exists()) throw new Error('invalid-invitation')
    if (snapshot.data().inviterId !== inviterId) throw new Error('not-inviter')
    if (snapshot.data().status === 'revoked') return
    if (snapshot.data().status !== 'active') throw new Error('inactive-invitation')
    transaction.update(ref, {
      status: 'revoked',
      revokedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  })
}

export async function listInvitations(userId: string) {
  const [received, sent, blocked] = await Promise.all([
    getDocs(
      query(
        collection(db, 'socialInvitations'),
        where('recipientUserId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(50),
      ),
    ),
    getDocs(
      query(
        collection(db, 'socialInvitations'),
        where('inviterId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(50),
      ),
    ),
    blockedUserIds(userId),
  ])
  const items = [
    ...received.docs.map((item) => invitationFromData(item.id, item.data())),
    ...sent.docs.map((item) => invitationFromData(item.id, item.data())),
  ].map((item) => {
    const effectiveStatus = getEffectiveInvitationStatus(item)
    return effectiveStatus === 'used'
      ? { ...item, status: 'accepted' as const }
      : { ...item, status: effectiveStatus }
  })
  return [...new Map(items.map((item) => [item.id, item])).values()].filter((item) => {
    const otherUserId = item.inviterId === userId ? item.recipientUserId : item.inviterId
    return !otherUserId || !blocked.has(otherUserId)
  })
}

export async function listNotifications(userId: string) {
  const [snapshot, blocked] = await Promise.all([
    getDocs(
      query(
        collection(db, 'notifications'),
        where('recipientId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(80),
      ),
    ),
    blockedUserIds(userId),
  ])
  const items = documents<Record<string, unknown>>(snapshot).filter(
    (item) => typeof item.actorId !== 'string' || !blocked.has(item.actorId),
  )
  return items.map((item): SocialNotification => {
    const rawType = String(item.type || '')
    const type: SocialNotification['type'] =
      rawType === 'friend_request'
        ? 'friend_request'
        : rawType === 'friend_request_accepted'
          ? 'friend_request_accepted'
          : rawType === 'invitation_accepted'
            ? 'external_invitation_accepted'
            : rawType === 'invitation'
              ? 'brew_recipe_invitation'
              : rawType === 'recipe_version_created'
                ? 'recipe_version_created'
              : rawType === 'comment'
                  ? 'comment'
                  : rawType === 'reaction'
                    ? 'reaction'
                    : 'collaboration_updated'
    const sourceType = String(item.sourceType || '')
    const sourceId = String(item.sourceId || '')
    return {
      id: String(item.id),
      recipientId: String(item.recipientId || ''),
      actorId: typeof item.actorId === 'string' ? item.actorId : undefined,
      type,
      title: String(item.title || ''),
      body: String(item.body || ''),
      actionUrl: String(item.route || ''),
      dedupeKey: String(item.id),
      friendRequestId: sourceType === 'friendRequest' ? sourceId : undefined,
      invitationId: sourceType === 'socialInvitation' ? sourceId : undefined,
      collaborationId: sourceType === 'brewCollaboration' ? sourceId : undefined,
      createdAt: item.createdAt as SocialNotification['createdAt'],
      readAt: item.readAt ? (item.readAt as SocialNotification['readAt']) : undefined,
    }
  })
}

export async function markNotificationRead(userId: string, notificationId: string) {
  return runTransaction(db, async (transaction) => {
    const ref = doc(db, 'notifications', notificationId)
    const snapshot = await transaction.get(ref)
    if (!snapshot.exists()) throw new Error('invalid-notification')
    if (snapshot.data().recipientId !== userId) throw new Error('not-recipient')
    if (snapshot.data().readAt) return
    transaction.update(ref, { readAt: serverTimestamp() })
  })
}

export async function listSocialActivity(userId: string) {
  const [friends, following] = await Promise.all([listFriends(userId), listFollowing(userId)])
  const relevantIds = [...new Set([userId, ...friends.map((item) => item.uid), ...following.map((item) => item.uid)])].slice(0, 50)
  const publicSnapshots = await Promise.all(
    relevantIds.map((actorId) =>
      getDocs(
        query(
          collection(db, 'socialActivities'),
          where('actorId', '==', actorId),
          where('visibility', '==', 'public'),
          orderBy('createdAt', 'desc'),
          limit(10),
        ),
      ).catch((error: unknown) => {
        if (isPermissionDenied(error)) return null
        throw error
      }),
    ),
  )
  const friendSnapshots = await Promise.all(
    friends.slice(0, 30).map((friend) =>
      getDocs(
        query(
          collection(db, 'socialActivities'),
          where('actorId', '==', friend.uid),
          where('visibility', '==', 'friends'),
          orderBy('createdAt', 'desc'),
          limit(10),
        ),
      ).catch((error: unknown) => {
        if (isPermissionDenied(error)) return null
        throw error
      }),
    ),
  )
  const followerSnapshots = await Promise.all(
    following.slice(0, 30).map((followed) =>
      getDocs(
        query(
          collection(db, 'socialActivities'),
          where('actorId', '==', followed.uid),
          where('visibility', '==', 'followers'),
          orderBy('createdAt', 'desc'),
          limit(10),
        ),
      ).catch((error: unknown) => {
        if (isPermissionDenied(error)) return null
        throw error
      }),
    ),
  )
  const rawItems = [
    ...publicSnapshots.flatMap((snapshot) => (snapshot ? documents<Record<string, unknown>>(snapshot) : [])),
    ...friendSnapshots.flatMap((snapshot) => (snapshot ? documents<Record<string, unknown>>(snapshot) : [])),
    ...followerSnapshots.flatMap((snapshot) => (snapshot ? documents<Record<string, unknown>>(snapshot) : [])),
  ]
  const actors = await profilesByIds(rawItems.map((item) => String(item.actorId || '')))
  const actorMap = new Map(actors.map((profile) => [profile.uid, userSnapshot(profile)]))
  const items = rawItems.map((item): SocialActivity => {
    const rawType = String(item.type || '')
    const type: SocialActivity['type'] =
      rawType === 'recipe_version_created'
        ? 'recipe_version_created'
        : rawType === 'invitation_accepted'
          ? 'invitation_accepted'
          : rawType === 'comparison_created'
            ? 'brew_comparison_completed'
            : rawType === 'comment_created'
              ? 'comment_created'
              : 'friend_brewed_shared_recipe'
    const actorId = String(item.actorId || '')
    const sourceType = String(item.sourceType || '')
    const sourceId = String(item.sourceId || '')
    return {
      id: String(item.id),
      actorId,
      actorSnapshot: actorMap.get(actorId) || {
        userId: actorId,
        displayName: 'Persona cafetera',
        username: '',
        avatarUrl: null,
      },
      type,
      visibility:
        item.visibility === 'friends' ? 'friends' : item.visibility === 'followers' ? 'followers' : 'public',
      ownerId: actorId,
      title: String(item.summary || ''),
      actionLabel: 'Abrir',
      actionUrl: String(item.route || ''),
      invitationId: sourceType === 'socialInvitation' ? sourceId : undefined,
      collaborationId: sourceType === 'brewCollaboration' ? sourceId : undefined,
      brewId: sourceType === 'brewAttempt' || sourceType === 'cafeLog' ? sourceId : undefined,
      recipeVersionId: sourceType === 'recipeVersion' ? sourceId : undefined,
      createdAt: item.createdAt as SocialActivity['createdAt'],
    }
  })
  return [...new Map(items.map((item) => [item.id, item])).values()]
    .sort((left, right) => timestampMillis(right.createdAt) - timestampMillis(left.createdAt))
    .slice(0, 80)
}

export async function createCollaboration(input: {
  host: UserProfile
  recipe: Recipe
  version: RecipeVersion
  title?: string
}) {
  const ref = doc(collection(db, 'brewCollaborations'))
  const recipe = recipeSnapshot(input.recipe, input.version)
  const batch = writeBatch(db)
  batch.set(ref, {
    id: ref.id,
    hostId: input.host.uid,
    participantIds: [input.host.uid],
    recipeId: input.recipe.id,
    recipeVersionId: input.version.id,
    coffeeId: input.recipe.coffeeId,
    title: input.title?.trim().slice(0, 120) || `Preparemos ${input.recipe.title}`,
    visibility: 'friends',
    status: 'planned',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    completedAt: null,
  })
  batch.set(doc(db, 'brewCollaborations', ref.id, 'participants', input.host.uid), {
    userId: input.host.uid,
    displayNameSnapshot: input.host.displayName,
    photoUrlSnapshot: input.host.avatarUrl || '',
    role: 'host',
    invitationStatus: 'accepted',
    sensoryNotes: [],
    joinedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  await batch.commit()
  return {
    id: ref.id,
    hostId: input.host.uid,
    hostSnapshot: userSnapshot(input.host),
    participantIds: [input.host.uid],
    recipeId: input.recipe.id,
    recipeVersionId: input.version.id,
    recipeSnapshot: recipe!,
    title: input.title?.trim().slice(0, 120) || `Preparemos ${input.recipe.title}`,
    visibility: 'friends',
    status: 'inviting',
    createdAt: new Date(),
    updatedAt: new Date(),
  } as BrewCollaboration
}

export async function getCollaboration(id: string) {
  const snapshot = await getDoc(doc(db, 'brewCollaborations', id))
  if (!snapshot.exists()) return null
  const data = snapshot.data()
  const [host] = await profilesByIds([String(data.hostId || '')])
  return {
    id: snapshot.id,
    ...data,
    hostSnapshot: host
      ? userSnapshot(host)
      : { userId: String(data.hostId || ''), displayName: 'Anfitrión', username: '', avatarUrl: null },
    recipeSnapshot: {
      recipeId: String(data.recipeId || ''),
      recipeVersionId: String(data.recipeVersionId || ''),
      title: String(data.title || ''),
    },
    status: data.status === 'planned' ? 'inviting' : data.status,
  } as BrewCollaboration
}

export async function listCollaborationParticipants(id: string) {
  const snapshot = await getDocs(query(collection(db, 'brewCollaborations', id, 'participants'), limit(20)))
  return snapshot.docs.map((item) => {
    const data = item.data()
    return {
      id: item.id,
      collaborationId: id,
      invitationId: typeof data.invitationId === 'string' ? data.invitationId : undefined,
      userId: String(data.userId || item.id),
      userSnapshot: {
        userId: String(data.userId || item.id),
        displayName: String(data.displayNameSnapshot || 'Participante'),
        username: '',
        avatarUrl: typeof data.photoUrlSnapshot === 'string' && data.photoUrlSnapshot ? data.photoUrlSnapshot : null,
      },
      role: data.role,
      status: data.invitationStatus,
      equipment: data.equipmentSnapshot,
      score: data.score,
      sensoryNotes: Array.isArray(data.sensoryNotes) ? data.sensoryNotes : [],
      comment: data.comment,
      photoUrl: data.photoUrl,
      brewSessionId: data.brewSessionId,
      brewAttemptId: data.brewAttemptId,
      joinedAt: data.joinedAt,
      completedAt: data.completedAt,
      updatedAt: data.updatedAt,
      parameters: data.parameters,
    } as CollaborationParticipant
  })
}

function assertOptionalNumber(value: number | undefined, minimum: number, maximum: number, code: string) {
  if (value !== undefined && (!Number.isFinite(value) || value < minimum || value > maximum))
    throw new Error(code)
}

function validHttpsUrl(value: string | undefined) {
  if (!value) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && value.length <= 1000
  } catch {
    return false
  }
}

export async function saveParticipantResult(
  collaborationId: string,
  profile: UserProfile,
  result: Partial<CollaborationParticipant>,
) {
  const ref = doc(db, 'brewCollaborations', collaborationId, 'participants', profile.uid)
  if (result.score !== undefined && (!Number.isFinite(result.score) || result.score < 0 || result.score > 10))
    throw new Error('invalid-score')
  if (result.sensoryNotes && (result.sensoryNotes.length > 20 || result.sensoryNotes.some((note) => typeof note !== 'string')))
    throw new Error('invalid-sensory-notes')
  if (result.comment && result.comment.length > 1000) throw new Error('invalid-comment')
  if (!validHttpsUrl(result.photoUrl)) throw new Error('invalid-photo-url')
  if (result.equipment) {
    const values = [
      result.equipment.brewer,
      result.equipment.grinder,
      result.equipment.grindSetting,
      result.equipment.scale,
      result.equipment.kettle,
      result.equipment.filter,
    ]
    if (values.some((value) => value !== undefined && (typeof value !== 'string' || value.length > 100)))
      throw new Error('invalid-equipment')
  }
  if (result.parameters) {
    assertOptionalNumber(result.parameters.doseG, Number.EPSILON, 500, 'invalid-dose')
    assertOptionalNumber(result.parameters.waterG, Number.EPSILON, 5000, 'invalid-water')
    assertOptionalNumber(result.parameters.ratio, Number.EPSILON, 100, 'invalid-ratio')
    assertOptionalNumber(result.parameters.temperatureC, 0, 110, 'invalid-temperature')
    assertOptionalNumber(result.parameters.brewTimeSeconds, 0, 7200, 'invalid-brew-time')
    if (result.parameters.technique && result.parameters.technique.length > 300) throw new Error('invalid-technique')
    if (
      result.parameters.pours &&
      (result.parameters.pours.length > 12 ||
        result.parameters.pours.some((pour) => typeof pour !== 'string' || pour.length > 120))
    )
      throw new Error('invalid-pours')
  }
  const equipmentSnapshot = result.equipment
    ? {
        brewer: result.equipment.brewer,
        grinder: result.equipment.grinder,
        grindSetting: result.equipment.grindSetting,
        scale: result.equipment.scale,
        kettle: result.equipment.kettle,
        filter: result.equipment.filter,
      }
    : undefined
  const payload = withoutUndefined({
    equipmentSnapshot,
    parameters: result.parameters,
    score: result.score,
    sensoryNotes: result.sensoryNotes,
    comment: result.comment,
    photoUrl: result.photoUrl,
    brewSessionId: result.brewSessionId,
    brewAttemptId: result.brewAttemptId,
    invitationStatus: 'completed',
    updatedAt: serverTimestamp(),
  }) as Record<string, unknown>
  await runTransaction(db, async (transaction) => {
    const collaborationRef = doc(db, 'brewCollaborations', collaborationId)
    const [collaboration, participant] = await Promise.all([
      transaction.get(collaborationRef),
      transaction.get(ref),
    ])
    if (!collaboration.exists() || collaboration.data().status === 'cancelled')
      throw new Error('collaboration-unavailable')
    if (!participant.exists() || participant.data().userId !== profile.uid) throw new Error('not-participant')
    if (!['accepted', 'completed'].includes(String(participant.data().invitationStatus)))
      throw new Error('participant-not-accepted')
    const firstCompletion = participant.data().invitationStatus === 'accepted'
    transaction.update(ref, {
      ...payload,
      ...(firstCompletion ? { completedAt: serverTimestamp() } : {}),
    })
    if (!firstCompletion) return

    transaction.update(collaborationRef, { updatedAt: serverTimestamp() })
    const hostId = String(collaboration.data().hostId || '')
    const route = `/sesiones/${collaborationId}`
    if (collaboration.data().visibility === 'friends')
      transaction.set(doc(db, 'socialActivities', `${profile.uid}_brewCollaboration_${collaborationId}_brew_completed`), {
        actorId: profile.uid,
        type: 'brew_completed',
        sourceType: 'brewCollaboration',
        sourceId: collaborationId,
        visibility: 'friends',
        summary: `${profile.displayName} completó su preparación grupal.`,
        route,
        createdAt: serverTimestamp(),
      })
    if (hostId && hostId !== profile.uid)
      transaction.set(
        doc(db, 'notifications', `${hostId}_brewCollaboration_${collaborationId}_collaboration_updated_${profile.uid}`),
        notificationRecord({
          recipientId: hostId,
          actor: profile,
          type: 'collaboration_updated',
          sourceType: 'brewCollaboration',
          sourceId: collaborationId,
          route,
          title: 'Preparación grupal actualizada',
          body: `${profile.displayName} completó su resultado.`,
        }),
      )
  })
}

export async function reportSocialContent(
  reporterUid: string,
  targetType: 'user' | 'recipe' | 'comment' | 'brewAttempt' | 'cafeLog' | 'coffee' | 'brewCollaboration',
  targetId: string,
  reason: string,
  description = '',
) {
  const normalizedReason = reason.trim().slice(0, 120)
  if (!reporterUid || !targetId || targetId.includes('/') || !normalizedReason) throw new Error('invalid-report')
  const id = `${reporterUid}_${targetType}_${targetId}`
  await runTransaction(db, async (transaction) => {
    const ref = doc(db, 'reports', id)
    const snapshot = await transaction.get(ref)
    if (snapshot.exists()) return
    transaction.set(ref, {
      reporterUid,
      targetType,
      targetId,
      reason: normalizedReason,
      description: description.trim().slice(0, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
      reviewedAt: null,
    })
  })
  return id
}
