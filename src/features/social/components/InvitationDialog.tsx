/* eslint-disable react-hooks/set-state-in-effect -- Reset transient modal and QR state when dialog inputs change. */
import { useQuery } from '@tanstack/react-query'
import { Check, Copy, ExternalLink, FileText, Link2, LoaderCircle, Mail, MessageCircle, QrCode, Send, Users, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Avatar } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, Input, Textarea } from '@/components/ui/field'
import { ShareButton } from '@/features/share/components/ShareButton'
import { useLanguage } from '@/lib/i18n'
import {
  createExternalInvitation,
  createInternalInvitation,
  listFriends,
} from '@/features/social/service'
import { buildInvitationUrl } from '@/features/social/utils'
import type { InvitationDelivery, InvitationType, SocialInvitation } from '@/features/social/types'
import type { Recipe, RecipeVersion, UserProfile } from '@/types'

export interface InvitationDialogProps {
  open: boolean
  onClose: () => void
  inviterProfile: UserProfile
  recipe?: Recipe | null
  recipeVersion?: RecipeVersion | null
  collaborationId?: string
  defaultType?: InvitationType
  defaultDelivery?: InvitationDelivery
  recipientProfile?: UserProfile | null
  qrImageUrl?: string | ((invitationUrl: string) => string)
}

const invitationTypes: InvitationType[] = [
  'friend',
  'brew_recipe',
  'try_coffee',
  'compare_versions',
  'join_challenge',
  'join_brew_session',
]

export function InvitationDialog({
  open,
  onClose,
  inviterProfile,
  recipe,
  recipeVersion,
  collaborationId,
  defaultType = 'brew_recipe',
  defaultDelivery = 'internal',
  recipientProfile,
  qrImageUrl,
}: InvitationDialogProps) {
  const { language } = useLanguage()
  const titleId = useId()
  const descriptionId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const [delivery, setDelivery] = useState<InvitationDelivery>(defaultDelivery)
  const [type, setType] = useState<InvitationType>(defaultType)
  const [recipientId, setRecipientId] = useState(recipientProfile?.uid || '')
  const [message, setMessage] = useState('')
  const [expiresInDays, setExpiresInDays] = useState(7)
  const [maxUses, setMaxUses] = useState(1)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [internalSent, setInternalSent] = useState(false)
  const [externalResult, setExternalResult] = useState<unknown>(null)
  const [generatedQrUrl, setGeneratedQrUrl] = useState('')
  const { data: friends = [], isLoading: loadingFriends } = useQuery({
    queryKey: ['social', 'friends', inviterProfile.uid],
    queryFn: () => listFriends(inviterProfile.uid),
    enabled: open && delivery === 'internal',
  })

  const recipients = useMemo(
    () => recipientProfile
      ? [recipientProfile, ...friends.filter((friend) => friend.uid !== recipientProfile.uid)]
      : friends,
    [friends, recipientProfile],
  )
  const selectedFriend = recipients.find((friend) => friend.uid === recipientId)
  const invitationUrl = useMemo(() => getInvitationUrl(externalResult), [externalResult])
  const resolvedQrUrl = invitationUrl
    ? typeof qrImageUrl === 'function'
      ? qrImageUrl(invitationUrl)
      : qrImageUrl || generatedQrUrl
    : undefined

  useEffect(() => {
    if (!invitationUrl || qrImageUrl) {
      setGeneratedQrUrl('')
      return
    }
    let cancelled = false
    void import('qrcode')
      .then(({ toDataURL }) => toDataURL(invitationUrl, { width: 320, margin: 2, errorCorrectionLevel: 'M' }))
      .then((dataUrl) => {
        if (!cancelled) setGeneratedQrUrl(dataUrl)
      })
      .catch(() => {
        if (!cancelled) setGeneratedQrUrl('')
      })
    return () => {
      cancelled = true
    }
  }, [invitationUrl, qrImageUrl])

  useEffect(() => {
    if (!open) return
    setDelivery(defaultDelivery)
    setType(defaultType)
    setRecipientId(recipientProfile?.uid || '')
    setMessage('')
    setError('')
    setInternalSent(false)
    setExternalResult(null)
  }, [defaultDelivery, defaultType, open, recipientProfile?.uid])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const dialog = dialogRef.current
    const focusable = () =>
      [...(dialog?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ) ?? [])].filter((element) => !element.hasAttribute('disabled'))
    focusable()[0]?.focus()

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusable()
      const first = items[0]
      const last = items.at(-1)
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
      previous?.focus()
    }
  }, [onClose, open])

  if (!open || typeof document === 'undefined') return null

  const title = typeLabel(type, language)
  const recipeSummary = recipe
    ? `${recipe.title}${recipeVersion ? ` · v${recipeVersion.versionLabel || recipeVersion.versionNumber}` : ''}`
    : null

  async function createInvitation() {
    setPending(true)
    setError('')
    try {
      if (delivery === 'internal') {
        if (!selectedFriend) throw new Error('missing-recipient')
        await createInternalInvitation({
          inviter: inviterProfile,
          recipient: selectedFriend,
          type,
          recipe: recipe || undefined,
          version: recipeVersion || undefined,
          collaborationId,
          message: message.trim() || undefined,
        })
        setInternalSent(true)
      } else {
        const created = await createExternalInvitation({
          inviter: inviterProfile,
          type,
          recipe: recipe || undefined,
          version: recipeVersion || undefined,
          collaborationId,
          expiresInDays,
          maxUses,
          message: message.trim() || undefined,
        })
        setExternalResult(created)
      }
    } catch {
      setError(
        language === 'es'
          ? 'No pudimos crear la invitación. Revisa los datos y vuelve a intentarlo.'
          : 'We could not create the invitation. Check the details and try again.',
      )
    } finally {
      setPending(false)
    }
  }

  async function copyLink() {
    if (!invitationUrl) return
    try {
      await navigator.clipboard.writeText(invitationUrl)
    } catch {
      setError(language === 'es' ? 'No pudimos copiar el enlace.' : 'We could not copy the link.')
    }
  }

  async function shareLink() {
    if (!invitationUrl) return
    const text = invitationText(inviterProfile.displayName, title, recipeSummary, language)
    if (!navigator.share) {
      await copyLink()
      return
    }
    try {
      await navigator.share({ title, text, url: invitationUrl })
    } catch (caught) {
      if (caught instanceof Error && caught.name === 'AbortError') return
      setError(language === 'es' ? 'No pudimos abrir el menú para compartir.' : 'We could not open sharing.')
    }
  }

  async function copyText() {
    if (!invitationUrl) return
    const text = `${invitationText(inviterProfile.displayName, title, recipeSummary, language)}\n${invitationUrl}`
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      setError(language === 'es' ? 'No pudimos copiar el texto.' : 'We could not copy the text.')
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] grid place-items-end bg-espresso/55 p-0 backdrop-blur-sm sm:place-items-center sm:p-4"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] border border-espresso/10 bg-warm p-5 shadow-card sm:max-w-xl sm:rounded-[28px] sm:p-7 dark:border-white/10 dark:bg-[#1C1C19]"
      >
        <div className="flex items-start gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-caramel/10 text-caramel">
            <Send size={20} />
          </span>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-leaf">
              {language === 'es' ? 'Colaborar alrededor del café' : 'Collaborate around coffee'}
            </p>
            <h2 id={titleId} className="mt-1 text-2xl font-extrabold text-espresso dark:text-warm">
              {title}
            </h2>
            <p id={descriptionId} className="mt-1 text-sm leading-6 text-soft">
              {language === 'es'
                ? 'Invita a preparar, comparar y mejorar una receta contigo.'
                : 'Invite someone to brew, compare and improve a recipe with you.'}
            </p>
          </div>
          <button
            type="button"
            aria-label={language === 'es' ? 'Cerrar invitación' : 'Close invitation'}
            className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full text-soft hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        {recipeSummary && (
          <div className="mt-5 rounded-2xl bg-mint p-4 dark:bg-leaf/10">
            <p className="font-bold text-espresso dark:text-warm">{recipeSummary}</p>
            <p className="mt-1 font-mono text-xs text-leaf">
              {recipe?.method}{recipeVersion?.parameters.coffeeDoseGrams ? ` · ${recipeVersion.parameters.coffeeDoseGrams} g` : ''}
              {recipeVersion?.parameters.waterInputGrams ? ` / ${recipeVersion.parameters.waterInputGrams} g` : ''}
            </p>
          </div>
        )}

        {internalSent ? (
          <SuccessState
            text={
              language === 'es'
                ? `Invitación enviada a ${selectedFriend?.displayName || 'tu amigo/a'}.`
                : `Invitation sent to ${selectedFriend?.displayName || 'your friend'}.`
            }
            onClose={onClose}
            language={language}
          />
        ) : invitationUrl ? (
          <div className="mt-6">
            <div className="rounded-2xl border border-leaf/20 bg-leaf/5 p-5">
              <p className="flex items-center gap-2 font-bold text-leaf">
                <Check size={18} /> {language === 'es' ? 'Enlace listo' : 'Link ready'}
              </p>
              <p className="mt-2 break-all font-mono text-xs text-soft">{invitationUrl}</p>
            </div>
            {resolvedQrUrl && (
              <div className="mt-4 flex items-center gap-4 rounded-2xl border border-espresso/10 p-4">
                <img className="h-28 w-28 rounded-xl bg-white object-contain p-2" src={resolvedQrUrl} alt={language === 'es' ? 'Código QR de la invitación' : 'Invitation QR code'} />
                <div>
                  <p className="flex items-center gap-2 font-bold"><QrCode size={18} /> QR</p>
                  <p className="mt-1 text-sm text-soft">
                    {language === 'es' ? 'La otra persona puede escanearlo desde su teléfono.' : 'The other person can scan it from their phone.'}
                  </p>
                </div>
              </div>
            )}
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <Button variant="outline" onClick={() => void copyLink()}>
                <Copy size={16} /> {language === 'es' ? 'Copiar enlace' : 'Copy link'}
              </Button>
              <Button variant="outline" onClick={() => void copyText()}>
                <FileText size={16} /> {language === 'es' ? 'Copiar texto' : 'Copy text'}
              </Button>
              <Button onClick={() => void shareLink()}>
                <ExternalLink size={16} /> {language === 'es' ? 'Compartir' : 'Share'}
              </Button>
              <ShareButton
                variant="full"
                data={{
                  contentType: recipeVersion ? 'recipe_version' : 'recipe',
                  title: invitationText(inviterProfile.displayName, title, null, language),
                  subtitle: recipeSummary || title,
                  recipeId: recipe?.id || externalResultId(externalResult),
                  recipeName: recipe?.title || title,
                  versionName: recipeVersion?.versionLabel || (recipeVersion ? `v${recipeVersion.versionNumber}` : undefined),
                  method: recipe?.method,
                  parameters: recipeVersion
                    ? {
                        doseG: recipeVersion.parameters.coffeeDoseGrams,
                        waterG: recipeVersion.parameters.waterInputGrams,
                        temperatureC: recipeVersion.parameters.waterTemperatureC,
                        ratio: recipeVersion.parameters.ratioWaterPerCoffee
                          ? `1:${recipeVersion.parameters.ratioWaterPerCoffee}`
                          : undefined,
                      }
                    : undefined,
                  attribution: { originalAuthor: inviterProfile.displayName },
                  publicUrl: invitationUrl,
                }}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                href={`https://wa.me/?text=${encodeURIComponent(`${invitationText(inviterProfile.displayName, title, recipeSummary, language)}\n${invitationUrl}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={15} /> WhatsApp
              </a>
              <a
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                href={`https://t.me/share/url?url=${encodeURIComponent(invitationUrl)}&text=${encodeURIComponent(invitationText(inviterProfile.displayName, title, recipeSummary, language))}`}
                target="_blank"
                rel="noreferrer"
              >
                <Send size={15} /> Telegram
              </a>
              <a
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${invitationText(inviterProfile.displayName, title, recipeSummary, language)}\n${invitationUrl}`)}`}
              >
                <Mail size={15} /> {language === 'es' ? 'Correo' : 'Email'}
              </a>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-2" role="group" aria-label={language === 'es' ? 'Tipo de destinatario' : 'Recipient type'}>
              <Button
                type="button"
                variant={delivery === 'internal' ? 'default' : 'outline'}
                aria-pressed={delivery === 'internal'}
                onClick={() => setDelivery('internal')}
              >
                <Users size={17} /> {language === 'es' ? 'Un amigo' : 'A friend'}
              </Button>
              <Button
                type="button"
                variant={delivery === 'external' ? 'default' : 'outline'}
                aria-pressed={delivery === 'external'}
                onClick={() => setDelivery('external')}
              >
                <Link2 size={17} /> {language === 'es' ? 'Por enlace' : 'By link'}
              </Button>
            </div>

            <div className="mt-5 grid gap-4">
              <Field label={language === 'es' ? 'Qué quieres proponer' : 'What you want to propose'}>
                <select
                  className="min-h-11 w-full rounded-xl border border-espresso/15 bg-white px-4 text-ink outline-none focus:border-caramel focus:ring-2 focus:ring-caramel/20 dark:border-white/10 dark:bg-white/5 dark:text-warm"
                  value={type}
                  onChange={(event) => setType(event.target.value as InvitationType)}
                >
                  {invitationTypes.map((item) => (
                    <option value={item} key={item}>{typeLabel(item, language)}</option>
                  ))}
                </select>
              </Field>

              {delivery === 'internal' ? (
                <Field
                  label={language === 'es' ? 'Destinatario' : 'Recipient'}
                  hint={
                    !loadingFriends && recipients.length === 0
                      ? language === 'es'
                        ? 'Aún no tienes amigos. Usa la opción por enlace.'
                        : 'You have no friends yet. Use the link option.'
                      : undefined
                  }
                >
                  <select
                    className="min-h-11 w-full rounded-xl border border-espresso/15 bg-white px-4 text-ink outline-none focus:border-caramel focus:ring-2 focus:ring-caramel/20 dark:border-white/10 dark:bg-white/5 dark:text-warm"
                    value={recipientId}
                    onChange={(event) => setRecipientId(event.target.value)}
                    disabled={loadingFriends && recipients.length === 0}
                  >
                    <option value="">{loadingFriends && recipients.length === 0 ? (language === 'es' ? 'Cargando amigos…' : 'Loading friends…') : (language === 'es' ? 'Selecciona una persona' : 'Choose someone')}</option>
                    {recipients.map((friend) => (
                      <option value={friend.uid} key={friend.uid}>{friend.displayName} · @{friend.username}</option>
                    ))}
                  </select>
                </Field>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Field label={language === 'es' ? 'Expira en días' : 'Expires in days'}>
                    <Input type="number" min={1} max={30} value={expiresInDays} onChange={(event) => setExpiresInDays(Number(event.target.value))} />
                  </Field>
                  <Field label={language === 'es' ? 'Usos máximos' : 'Maximum uses'}>
                    <Input type="number" min={1} max={20} value={maxUses} onChange={(event) => setMaxUses(Number(event.target.value))} />
                  </Field>
                </div>
              )}

              <Field label={language === 'es' ? 'Mensaje opcional' : 'Optional message'}>
                <Textarea
                  value={message}
                  maxLength={280}
                  placeholder={
                    language === 'es'
                      ? 'Ej. Preparemos el mismo café con equipos distintos.'
                      : 'E.g. Let’s brew the same coffee with different gear.'
                  }
                  onChange={(event) => setMessage(event.target.value)}
                />
              </Field>
            </div>

            {selectedFriend && delivery === 'internal' && (
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-cream p-3">
                <Avatar name={selectedFriend.displayName} src={selectedFriend.avatarUrl} size="sm" />
                <div>
                  <p className="text-sm font-bold">{selectedFriend.displayName}</p>
                  <p className="text-xs text-soft">@{selectedFriend.username}</p>
                </div>
              </div>
            )}

            <Button
              className="mt-6 w-full"
              variant="accent"
              disabled={pending || (delivery === 'internal' && !selectedFriend)}
              onClick={() => void createInvitation()}
            >
              {pending ? <LoaderCircle className="animate-spin" size={17} /> : <Send size={17} />}
              {pending
                ? language === 'es' ? 'Creando…' : 'Creating…'
                : delivery === 'internal'
                  ? language === 'es' ? 'Enviar invitación' : 'Send invitation'
                  : language === 'es' ? 'Crear enlace' : 'Create link'}
            </Button>
          </>
        )}

        {error && <p role="alert" className="mt-4 rounded-xl bg-fruit/10 p-3 text-sm font-semibold text-fruit">{error}</p>}
      </div>
    </div>,
    document.body,
  )
}

function externalResultId(value: unknown) {
  if (!value || typeof value !== 'object') return undefined
  const invitation = (value as { invitation?: { id?: unknown } }).invitation
  return typeof invitation?.id === 'string' ? invitation.id : undefined
}

function SuccessState({ text, onClose, language }: { text: string; onClose: () => void; language: 'es' | 'en' | 'brewpp' }) {
  return (
    <div className="mt-6 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-leaf/10 text-leaf"><Check /></span>
      <p className="mt-4 font-bold">{text}</p>
      <Button className="mt-5" variant="outline" onClick={onClose}>{language === 'es' ? 'Listo' : 'Done'}</Button>
    </div>
  )
}

function typeLabel(type: InvitationType, language: 'es' | 'en' | 'brewpp') {
  const labels: Record<InvitationType, [string, string]> = {
    friend: ['Conectar como amigos', 'Connect as friends'],
    brew_recipe: ['Preparar una receta', 'Brew a recipe'],
    try_coffee: ['Probar un café', 'Try a coffee'],
    compare_versions: ['Comparar versiones', 'Compare versions'],
    join_challenge: ['Unirse a un desafío', 'Join a challenge'],
    join_brew_session: ['Unirse a una sesión', 'Join a session'],
  }
  return labels[type]?.[language === 'es' ? 0 : 1] || type
}

function invitationText(name: string, title: string, recipe: string | null, language: 'es' | 'en' | 'brewpp') {
  return language === 'es'
    ? `${name} te invitó a ${title.toLowerCase()} en brew.it.again().${recipe ? `\n${recipe}` : ''}`
    : `${name} invited you to ${title.toLowerCase()} on brew.it.again().${recipe ? `\n${recipe}` : ''}`
}

function getInvitationUrl(result: unknown): string {
  if (!result || typeof result !== 'object') return ''
  const record = result as Record<string, unknown>
  for (const field of ['url', 'inviteUrl', 'shareUrl']) {
    if (typeof record[field] === 'string') return record[field]
  }
  for (const field of ['token', 'rawToken', 'publicToken']) {
    if (typeof record[field] === 'string') return buildInvitationUrl(record[field])
  }
  const invitation = record.invitation as SocialInvitation | undefined
  if (invitation && typeof (invitation as unknown as Record<string, unknown>).publicToken === 'string') {
    return buildInvitationUrl(String((invitation as unknown as Record<string, unknown>).publicToken))
  }
  return ''
}
