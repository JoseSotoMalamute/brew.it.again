import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Flag, Lightbulb, MessageCircle, Sparkles, Users } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/field'
import { reportSocialContent } from '@/features/social/service'
import { useLanguage } from '@/lib/i18n'
import { formatDate } from '@/lib/utils'
import {
  addSocialComment,
  listReactions,
  listSocialComments,
  setReaction,
  type SocialTargetType,
} from '@/services/data'
import type { ReactionType } from '@/types'

export function SocialDiscussion({
  targetType,
  targetId,
}: {
  targetType: Extract<SocialTargetType, 'recipe' | 'brewCollaboration'>
  targetId: string
}) {
  const { user, profile } = useAuth()
  const { language } = useLanguage()
  const client = useQueryClient()
  const [comment, setComment] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const commentsKey = ['social-comments', targetType, targetId]
  const reactionsKey = ['reactions', targetType, targetId]
  const commentsQuery = useQuery({
    queryKey: commentsKey,
    queryFn: () => listSocialComments(targetType, targetId),
  })
  const reactionsQuery = useQuery({
    queryKey: reactionsKey,
    queryFn: () => listReactions(targetId, targetType),
    staleTime: 30_000,
  })
  const reactions = reactionsQuery.data || []

  function reaction(type: ReactionType) {
    return {
      active: reactions.some((item) => item.userId === user?.uid && item.reactionType === type),
      count: reactions.filter((item) => item.reactionType === type).length,
    }
  }

  async function react(type: ReactionType) {
    if (!user || pending) return
    setPending(true)
    setError('')
    try {
      await setReaction(user.uid, targetId, type, !reaction(type).active, null, targetType)
      await client.invalidateQueries({ queryKey: reactionsKey })
    } catch {
      setError(language === 'es' ? 'No pudimos guardar tu reacción.' : 'We could not save your reaction.')
    } finally {
      setPending(false)
    }
  }

  async function submitComment(event: FormEvent) {
    event.preventDefault()
    if (!profile || !comment.trim() || pending) return
    setPending(true)
    setError('')
    try {
      await addSocialComment(profile, targetType, targetId, comment)
      setComment('')
      await client.invalidateQueries({ queryKey: commentsKey })
    } catch {
      setError(language === 'es' ? 'No pudimos publicar el comentario.' : 'We could not post the comment.')
    } finally {
      setPending(false)
    }
  }

  const reactionOptions: Array<{ type: ReactionType; label: [string, string]; icon: typeof Lightbulb }> = [
    { type: 'useful', label: ['Útil', 'Useful'], icon: Lightbulb },
    { type: 'prepared', label: ['La preparé', 'I brewed it'], icon: Users },
    { type: 'want_to_try', label: ['Quiero probarla', 'Want to try'], icon: Sparkles },
  ]

  return (
    <Card className="mt-5 p-5 md:p-6">
      <div className="flex items-center gap-2">
        <MessageCircle className="text-leaf" size={19} />
        <h2 className="font-extrabold">
          {targetType === 'recipe'
            ? language === 'es' ? 'Conversación sobre la receta' : 'Recipe conversation'
            : language === 'es' ? 'Conversación sobre esta preparación' : 'Conversation about this brew'}
        </h2>
        {user && (
          <Button
            className="ml-auto"
            size="icon"
            variant="ghost"
            aria-label={language === 'es' ? 'Reportar contenido' : 'Report content'}
            onClick={() =>
              void reportSocialContent(
                user.uid,
                targetType,
                targetId,
                targetType === 'recipe' ? 'Receta inapropiada' : 'Sesión inapropiada',
              )
            }
          >
            <Flag size={15} />
          </Button>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {reactionOptions.map(({ type, label, icon: Icon }) => {
          const state = reaction(type)
          return (
            <Button key={type} size="sm" variant="ghost" disabled={!user || pending} aria-pressed={state.active} onClick={() => void react(type)}>
              <Icon size={15} /> {label[language === 'es' ? 0 : 1]} {state.count || ''}
            </Button>
          )
        })}
      </div>
      <div className="mt-5 grid gap-3">
        {commentsQuery.isLoading ? (
          <p className="text-sm text-soft" role="status">{language === 'es' ? 'Cargando comentarios…' : 'Loading comments…'}</p>
        ) : commentsQuery.isError ? (
          <p className="text-sm text-fruit">{language === 'es' ? 'No pudimos cargar los comentarios.' : 'We could not load comments.'}</p>
        ) : commentsQuery.data?.length ? (
          commentsQuery.data.map((item) => (
            <div className="rounded-xl bg-cream px-4 py-3" key={item.id}>
              <div className="flex items-center gap-2 text-xs">
                <strong>{item.userDisplayName}</strong>
                <span className="text-soft">@{item.username} · {formatDate(item.createdAt as Parameters<typeof formatDate>[0])}</span>
                {user && user.uid !== item.userId && (
                  <button
                    className="ml-auto text-soft hover:text-fruit"
                    aria-label={language === 'es' ? 'Reportar comentario' : 'Report comment'}
                    onClick={() => void reportSocialContent(user.uid, 'comment', item.id, 'Comentario inapropiado')}
                  >
                    <Flag size={13} />
                  </button>
                )}
              </div>
              <p className="mt-1 text-sm leading-6">{item.body}</p>
            </div>
          ))
        ) : (
          <p className="text-sm text-soft">{language === 'es' ? 'Todavía no hay comentarios.' : 'No comments yet.'}</p>
        )}
      </div>
      {profile ? (
        <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={submitComment}>
          <Input maxLength={500} value={comment} onChange={(event) => setComment(event.target.value)} placeholder={language === 'es' ? 'Comparte un ajuste o hallazgo…' : 'Share an adjustment or finding…'} />
          <Button type="submit" disabled={pending || !comment.trim()}>{language === 'es' ? 'Comentar' : 'Comment'}</Button>
        </form>
      ) : (
        <Link className="mt-4 inline-flex text-sm font-bold text-caramel" to="/login">
          {language === 'es' ? 'Ingresa para comentar' : 'Sign in to comment'}
        </Link>
      )}
      {error && <p className="mt-3 text-sm font-semibold text-fruit" role="alert">{error}</p>}
    </Card>
  )
}
