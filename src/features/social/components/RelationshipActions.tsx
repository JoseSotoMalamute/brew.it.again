import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, Check, Clock3, LoaderCircle, UserMinus, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/lib/i18n'
import {
  blockUser,
  cancelFriendRequest,
  getRelationshipState,
  removeFriendship,
  respondToFriendRequest,
  sendFriendRequest,
  setFollowState,
  unblockUser,
} from '@/features/social/service'
import type { RelationshipState } from '@/features/social/types'
import type { UserProfile } from '@/types'

export interface RelationshipActionsProps {
  viewerProfile: UserProfile
  targetProfile: UserProfile
  compact?: boolean
  className?: string
}

export function RelationshipActions({
  viewerProfile,
  targetProfile,
  compact = false,
  className = '',
}: RelationshipActionsProps) {
  const { language } = useLanguage()
  const client = useQueryClient()
  const [pending, setPending] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const key = ['social', 'relationship', viewerProfile.uid, targetProfile.uid]
  const { data, isLoading, isError, refetch } = useQuery<RelationshipState>({
    queryKey: key,
    queryFn: () => getRelationshipState(viewerProfile.uid, targetProfile.uid),
    enabled: viewerProfile.uid !== targetProfile.uid,
  })

  if (viewerProfile.uid === targetProfile.uid) return null

  const state = data
  const ownRequest = state?.requestDirection === 'outgoing'
  const receivedRequest = state?.requestDirection === 'incoming'

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: key }),
      client.invalidateQueries({ queryKey: ['social', 'counts'] }),
      client.invalidateQueries({ queryKey: ['social', 'friends'] }),
      client.invalidateQueries({ queryKey: ['social', 'requests'] }),
      client.invalidateQueries({ queryKey: ['social', 'activity'] }),
      client.invalidateQueries({ queryKey: ['social', 'notifications'] }),
    ])
  }

  async function act(name: string, action: () => Promise<unknown>, success: string) {
    if (pending) return
    setPending(name)
    setFeedback('')
    setError('')
    try {
      await action()
      await refresh()
      setFeedback(success)
    } catch {
      setError(
        language === 'es'
          ? 'No pudimos completar la acción. Revisa tu conexión e inténtalo nuevamente.'
          : 'We could not complete the action. Check your connection and try again.',
      )
    } finally {
      setPending(null)
    }
  }

  if (isLoading) {
    return (
      <div className={`flex min-h-11 items-center gap-2 text-sm text-soft ${className}`} role="status">
        <LoaderCircle className="animate-spin" size={17} />
        {language === 'es' ? 'Cargando relación…' : 'Loading relationship…'}
      </div>
    )
  }

  if (isError || !state) {
    return (
      <div className={`flex flex-wrap items-center gap-2 ${className}`}>
        <span className="text-sm text-fruit">
          {language === 'es' ? 'No pudimos cargar la relación.' : 'We could not load this relationship.'}
        </span>
        <Button size="sm" variant="outline" onClick={() => void refetch()}>
          {language === 'es' ? 'Reintentar' : 'Retry'}
        </Button>
      </div>
    )
  }

  if (state.blockedByTarget) {
    return (
      <p className={`rounded-xl bg-espresso/[.05] px-4 py-3 text-sm text-soft ${className}`}>
        {language === 'es'
          ? 'No puedes interactuar con este perfil.'
          : 'You cannot interact with this profile.'}
      </p>
    )
  }

  const buttonSize = compact ? 'sm' : 'default'

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2">
        {state.blockedByViewer ? (
          <Button
            size={buttonSize}
            variant="outline"
            disabled={!!pending}
            onClick={() =>
              void act(
                'unblock',
                () => unblockUser(viewerProfile.uid, targetProfile.uid),
                language === 'es' ? 'Usuario desbloqueado.' : 'User unblocked.',
              )
            }
          >
            {pending === 'unblock' ? <LoaderCircle className="animate-spin" size={16} /> : <Ban size={16} />}
            {language === 'es' ? 'Desbloquear' : 'Unblock'}
          </Button>
        ) : (
          <>
            <Button
              size={buttonSize}
              variant={state.isFollowing ? 'outline' : 'default'}
              disabled={!!pending}
              aria-pressed={state.isFollowing}
              onClick={() =>
                void act(
                  'follow',
                  () => setFollowState(viewerProfile.uid, targetProfile.uid, !state.isFollowing),
                  state.isFollowing
                    ? language === 'es'
                      ? 'Dejaste de seguir este perfil.'
                      : 'You unfollowed this profile.'
                    : language === 'es'
                      ? 'Ahora sigues este perfil.'
                      : 'You now follow this profile.',
                )
              }
            >
              {pending === 'follow' ? (
                <LoaderCircle className="animate-spin" size={16} />
              ) : state.isFollowing ? (
                <UserMinus size={16} />
              ) : (
                <UserPlus size={16} />
              )}
              {state.isFollowing
                ? language === 'es'
                  ? 'Siguiendo'
                  : 'Following'
                : language === 'es'
                  ? 'Seguir'
                  : 'Follow'}
            </Button>

            {state.areFriends && state.friendship ? (
              <Button
                size={buttonSize}
                variant="outline"
                disabled={!!pending}
                onClick={() =>
                  void act(
                    'remove-friend',
                    () => removeFriendship(viewerProfile.uid, state.friendship!),
                    language === 'es' ? 'Amistad eliminada.' : 'Friendship removed.',
                  )
                }
              >
                {pending === 'remove-friend' ? (
                  <LoaderCircle className="animate-spin" size={16} />
                ) : (
                  <Check size={16} />
                )}
                {language === 'es' ? 'Amigos' : 'Friends'}
              </Button>
            ) : ownRequest && state.request ? (
              <Button
                size={buttonSize}
                variant="outline"
                disabled={!!pending}
                onClick={() =>
                  void act(
                    'cancel-request',
                    () => cancelFriendRequest(viewerProfile.uid, state.request!),
                    language === 'es' ? 'Solicitud cancelada.' : 'Request cancelled.',
                  )
                }
              >
                {pending === 'cancel-request' ? (
                  <LoaderCircle className="animate-spin" size={16} />
                ) : (
                  <Clock3 size={16} />
                )}
                {language === 'es' ? 'Solicitud enviada' : 'Request sent'}
              </Button>
            ) : receivedRequest && state.request ? (
              <>
                <Button
                  size={buttonSize}
                  disabled={!!pending}
                  onClick={() =>
                    void act(
                      'accept-request',
                      () => respondToFriendRequest(viewerProfile, state.request!, 'accepted'),
                      language === 'es' ? 'Ahora son amigos.' : 'You are now friends.',
                    )
                  }
                >
                  {pending === 'accept-request' ? (
                    <LoaderCircle className="animate-spin" size={16} />
                  ) : (
                    <Check size={16} />
                  )}
                  {language === 'es' ? 'Aceptar' : 'Accept'}
                </Button>
                <Button
                  size={buttonSize}
                  variant="ghost"
                  disabled={!!pending}
                  onClick={() =>
                    void act(
                      'reject-request',
                      () => respondToFriendRequest(viewerProfile, state.request!, 'rejected'),
                      language === 'es' ? 'Solicitud rechazada.' : 'Request declined.',
                    )
                  }
                >
                  <X size={16} /> {language === 'es' ? 'Rechazar' : 'Decline'}
                </Button>
              </>
            ) : (
              <Button
                size={buttonSize}
                variant="outline"
                disabled={!!pending}
                onClick={() =>
                  void act(
                    'send-request',
                    () => sendFriendRequest(viewerProfile, targetProfile),
                    language === 'es' ? 'Solicitud enviada.' : 'Request sent.',
                  )
                }
              >
                {pending === 'send-request' ? (
                  <LoaderCircle className="animate-spin" size={16} />
                ) : (
                  <UserPlus size={16} />
                )}
                {language === 'es' ? 'Agregar amigo' : 'Add friend'}
              </Button>
            )}

            <Button
              size={compact ? 'sm' : 'icon'}
              variant="ghost"
              aria-label={language === 'es' ? 'Bloquear usuario' : 'Block user'}
              disabled={!!pending}
              onClick={() => {
                const confirmed = window.confirm(
                  language === 'es'
                    ? `¿Bloquear a ${targetProfile.displayName}? Se suspenderán las relaciones activas.`
                    : `Block ${targetProfile.displayName}? Active relationships will be suspended.`,
                )
                if (!confirmed) return
                void act(
                  'block',
                  () => blockUser(viewerProfile.uid, targetProfile.uid),
                  language === 'es' ? 'Usuario bloqueado.' : 'User blocked.',
                )
              }}
            >
              {pending === 'block' ? <LoaderCircle className="animate-spin" size={16} /> : <Ban size={16} />}
              {compact && (language === 'es' ? 'Bloquear' : 'Block')}
            </Button>
          </>
        )}
      </div>

      {state.isFollowedBy && !state.areFriends && !state.blockedByViewer && (
        <p className="mt-2 text-xs text-soft">
          {language === 'es' ? 'Esta persona te sigue.' : 'This person follows you.'}
        </p>
      )}
      <div className="mt-2 min-h-5 text-xs" aria-live="polite">
        {feedback && <span className="font-semibold text-leaf">{feedback}</span>}
        {error && <span className="font-semibold text-fruit" role="alert">{error}</span>}
      </div>
    </div>
  )
}
