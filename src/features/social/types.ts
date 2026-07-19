import type { DateValue } from '@/types'

export type SocialVisibility = 'public' | 'followers' | 'friends' | 'private'

export type FriendRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled'

export interface SocialUserSnapshot {
  userId: string
  displayName: string
  username: string
  avatarUrl: string | null
}

export interface FriendRequest {
  id: string
  senderId: string
  receiverId: string
  senderSnapshot?: SocialUserSnapshot
  receiverSnapshot?: SocialUserSnapshot
  status: FriendRequestStatus
  createdAt: DateValue
  updatedAt?: DateValue
  respondedAt?: DateValue
}

export interface Friendship {
  id: string
  memberIds: [string, string]
  status: 'active'
  invitationId?: string
  createdAt: DateValue
  updatedAt?: DateValue
}

export interface RelationshipState {
  isSelf: boolean
  isFollowing: boolean
  isFollowedBy: boolean
  areFriends: boolean
  friendship: Friendship | null
  request: FriendRequest | null
  requestDirection: 'incoming' | 'outgoing' | null
  blockedByViewer: boolean
  blockedByTarget: boolean
}

export interface SocialCounts {
  followers: number
  following: number
  friends: number
}

export type InvitationType =
  | 'friend'
  | 'brew_recipe'
  | 'try_coffee'
  | 'compare_versions'
  | 'join_challenge'
  | 'join_brew_session'

export type InvitationDelivery = 'internal' | 'external'
export type InvitationStatus = 'active' | 'accepted' | 'declined' | 'expired' | 'revoked'
export type EffectiveInvitationStatus = InvitationStatus | 'used'

export interface SocialRecipeSnapshot {
  recipeId: string
  recipeVersionId?: string
  title: string
  versionLabel?: string
  method?: string
  coffeeName?: string
  coffeeDoseGrams?: number
  waterInputGrams?: number
  ratioWaterPerCoffee?: number
  waterTemperatureC?: number
  brewTimeSeconds?: number
  author?: SocialUserSnapshot
}

export interface SocialInvitation {
  id: string
  inviterId: string
  inviterSnapshot: SocialUserSnapshot
  type: InvitationType
  delivery: InvitationDelivery
  recipientUserId?: string
  recipientEmailHash?: string
  recipeId?: string
  recipeVersionId?: string
  brewId?: string
  coffeeId?: string
  challengeId?: string
  brewSessionId?: string
  comparisonId?: string
  collaborationId?: string
  recipeSnapshot?: SocialRecipeSnapshot
  message?: string
  tokenHash?: string
  status: InvitationStatus
  expiresAt?: DateValue
  maxUses: number
  usedCount: number
  createdAt: DateValue
  updatedAt?: DateValue
  acceptedAt?: DateValue
  acceptedByUserId?: string
  declinedAt?: DateValue
  revokedAt?: DateValue
}

export type SocialNotificationType =
  | 'friend_request'
  | 'friend_request_accepted'
  | 'brew_recipe_invitation'
  | 'compare_versions_invitation'
  | 'external_invitation_accepted'
  | 'friend_brewed_recipe'
  | 'recipe_version_created'
  | 'comment'
  | 'reaction'
  | 'brew_session_invitation'
  | 'collaboration_updated'

export interface SocialNotification {
  id: string
  recipientId: string
  actorId?: string
  actorSnapshot?: SocialUserSnapshot
  type: SocialNotificationType
  title: string
  body: string
  actionUrl: string
  dedupeKey: string
  friendRequestId?: string
  invitationId?: string
  recipeId?: string
  recipeVersionId?: string
  brewId?: string
  collaborationId?: string
  createdAt: DateValue
  readAt?: DateValue
}

export type SocialActivityType =
  | 'friend_brewed_shared_recipe'
  | 'recipe_version_created'
  | 'followed_user_published_recipe'
  | 'friend_adapted_recipe'
  | 'invitation_accepted'
  | 'brew_comparison_completed'
  | 'saved_recipe_version_created'
  | 'friend_published_coffee'
  | 'comment_created'

export interface SocialActivity {
  id: string
  actorId: string
  actorSnapshot: SocialUserSnapshot
  type: SocialActivityType
  visibility: SocialVisibility
  ownerId: string
  title: string
  body?: string
  actionLabel: string
  actionUrl: string
  recipeId?: string
  recipeVersionId?: string
  brewId?: string
  coffeeId?: string
  commentId?: string
  invitationId?: string
  collaborationId?: string
  createdAt: DateValue
}

export type CollaborationStatus = 'inviting' | 'active' | 'completed' | 'cancelled'
export type CollaborationParticipantStatus = 'invited' | 'accepted' | 'declined' | 'completed'

export interface CollaborationEquipmentSnapshot {
  brewSetupId?: string
  brewer?: string
  grinder?: string
  grindSetting?: string
  scale?: string
  kettle?: string
  filter?: string
}

export interface CollaborationBrewParameters {
  doseG?: number
  waterG?: number
  ratio?: number
  temperatureC?: number
  brewTimeSeconds?: number
  technique?: string
  pours?: string[]
}

export interface BrewCollaboration {
  id: string
  hostId: string
  hostSnapshot: SocialUserSnapshot
  participantIds: string[]
  recipeId: string
  recipeVersionId: string
  recipeSnapshot: SocialRecipeSnapshot
  coffeeId?: string
  title: string
  visibility: SocialVisibility
  status: CollaborationStatus
  maxParticipants?: number
  favoriteBrewAttemptId?: string
  createdAt: DateValue
  updatedAt: DateValue
  startedAt?: DateValue
  completedAt?: DateValue
}

export interface CollaborationParticipant {
  id: string
  collaborationId: string
  invitationId?: string
  userId: string
  userSnapshot: SocialUserSnapshot
  role: 'host' | 'participant'
  status: CollaborationParticipantStatus
  brewSessionId?: string
  brewAttemptId?: string
  equipment?: CollaborationEquipmentSnapshot
  parameters?: CollaborationBrewParameters
  score?: number
  sensoryNotes: string[]
  comment?: string
  photoUrl?: string
  invitedAt?: DateValue
  joinedAt?: DateValue
  completedAt?: DateValue
  updatedAt: DateValue
}

export interface GroupComparisonParticipant {
  userId: string
  displayName: string
  avatarUrl: string | null
  score?: number
  sensoryNotes: string[]
  comment?: string
  photoUrl?: string
  equipment?: CollaborationEquipmentSnapshot
  parameters?: CollaborationBrewParameters
  brewAttemptId?: string
}

export interface GroupComparisonSummary {
  participants: GroupComparisonParticipant[]
  ratedParticipants: number
  averageScore: number | null
  minimumScore: number | null
  maximumScore: number | null
  scoreRange: number | null
}

export interface VisibilityContext {
  viewerId?: string | null
  ownerId: string
  isFollower?: boolean
  isFriend?: boolean
  hasExplicitAccess?: boolean
  isBlocked?: boolean
}

export interface PendingInvitationTokenRecord {
  version: 1
  token: string
  savedAt: string
}
