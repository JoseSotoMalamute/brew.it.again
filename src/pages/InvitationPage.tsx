import { useQuery } from '@tanstack/react-query'
import { Check, Link2Off, LoaderCircle, ShieldCheck, UserPlus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Avatar } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { acceptInvitation, resolveExternalInvitation } from '@/features/social/service'
import type { EffectiveInvitationStatus, SocialInvitation, SocialUserSnapshot } from '@/features/social/types'
import { clearPendingInvitationToken, persistPendingInvitationToken } from '@/features/social/utils'
import { useLanguage, Language } from '@/lib/i18n'

const autoAcceptKey = 'brewitagain-auto-accept-social-invitation'

export function InvitationPage() {
  const { token = '' } = useParams()
  const { user, profile } = useAuth()
  const { language } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const autoAttempted = useRef(false)
  const [accepting, setAccepting] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState('')
  const query = useQuery({
    queryKey: ['social', 'external-invitation', token],
    queryFn: () => resolveExternalInvitation(token),
    enabled: !!token,
    retry: 1,
  })

  const resolved = resolvedInvitation(query.data)
  const invitation = resolved.invitation
  const status = resolved.status
  const destination = invitation ? invitationDestination(invitation) : ''

  useEffect(() => {
    if (!token) return
    try {
      persistPendingInvitationToken(token)
    } catch {
      clearPendingInvitationToken()
    }
  }, [location.pathname, token])

  useEffect(() => {
    if (
      !profile ||
      !invitation ||
      status !== 'active' ||
      autoAttempted.current ||
      localStorage.getItem(autoAcceptKey) !== token
    ) return
    autoAttempted.current = true
    void completeAcceptance(true)
    // completeAcceptance intentionally reads the current resolved invitation once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitation, profile, status, token])

  async function completeAcceptance(autoContinue = false) {
    if (!profile || !invitation || accepting) return
    setAccepting(true)
    setError('')
    try {
      const result = await acceptInvitation(token, profile)
      clearPendingInvitationToken()
      localStorage.removeItem(autoAcceptKey)
      setAccepted(true)
      const next = invitationDestination(resolvedInvitation(result).invitation || invitation)
      if (autoContinue && next) navigate(next, { replace: true })
    } catch {
      setError(
        language === 'es'
          ? 'No pudimos aceptar la invitación. Puede haber cambiado o ya haberse utilizado.'
          : 'We could not accept the invitation. It may have changed or already been used.',
      )
    } finally {
      setAccepting(false)
    }
  }

  function rememberAndSignIn() {
    localStorage.setItem(autoAcceptKey, token)
  }

  if (!token) return <InvitationState status="invalid" language={language} />

  if (query.isLoading) {
    return (
      <Page narrow>
        <Card className="grid min-h-80 place-items-center p-8" role="status">
          <p className="flex items-center gap-2 text-sm font-semibold text-soft"><LoaderCircle className="animate-spin" /> {language === 'es' ? 'Validando invitación…' : 'Checking invitation…'}</p>
        </Card>
      </Page>
    )
  }

  if (query.isError) {
    return (
      <Page narrow>
        <Card className="p-9 text-center">
          <Link2Off className="mx-auto text-fruit" />
          <h1 className="mt-4 font-display text-3xl">{language === 'es' ? 'No pudimos validar el enlace' : 'We could not verify the link'}</h1>
          <p className="mt-3 text-sm leading-6 text-soft">{language === 'es' ? 'Revisa tu conexión. No procesaremos la invitación hasta confirmar su estado.' : 'Check your connection. We will not process the invitation until its state is confirmed.'}</p>
          <Button className="mt-5" variant="outline" onClick={() => void query.refetch()}>{language === 'es' ? 'Reintentar' : 'Retry'}</Button>
        </Card>
      </Page>
    )
  }

  if (!invitation || status !== 'active') return <InvitationState status={status || 'invalid'} language={language} destination={destination} />

  if (accepted) {
    return (
      <Page narrow>
        <Card className="p-8 text-center md:p-10">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-leaf/10 text-leaf"><Check size={28} /></span>
          <h1 className="mt-5 font-display text-4xl">{language === 'es' ? 'Invitación aceptada' : 'Invitation accepted'}</h1>
          <p className="mt-3 text-soft">{language === 'es' ? 'Ya puedes continuar con la receta o actividad compartida.' : 'You can now continue with the shared recipe or activity.'}</p>
          <Link className={`${buttonVariants({ variant: 'accent' })} mt-6`} to={destination || '/comunidad'}>{language === 'es' ? 'Continuar' : 'Continue'} →</Link>
        </Card>
      </Page>
    )
  }

  const record = asRecord(invitation)
  const inviter = snapshot(record.inviter || record.inviterSnapshot)
  const recipe = asRecord(record.recipe || record.recipeSnapshot)
  const version = asRecord(record.version || record.recipeVersionSnapshot)
  const title = stringFrom(recipe.title) || stringFrom(record.title)

  return (
    <Page narrow eyebrow={language === 'es' ? 'Invitación a colaborar' : 'Collaboration invitation'} title={invitationHeading(stringFrom(record.type), language)} description={language === 'es' ? 'La invitación se aplica una sola vez y conserva la autoría de la receta.' : 'The invitation is applied once and preserves recipe authorship.'}>
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-leaf to-espresso p-6 text-white md:p-8">
          {inviter && <div className="flex items-center gap-3"><Avatar name={inviter.displayName} src={inviter.avatarUrl} /><div><p className="font-bold">{inviter.displayName}</p><p className="text-xs text-white/70">@{inviter.username}</p></div></div>}
          <p className="mt-6 text-xs font-bold uppercase tracking-[.16em] text-white/70">{language === 'es' ? 'Te invitó a' : 'Invited you to'}</p>
          <h1 className="mt-2 font-display text-3xl">{invitationHeading(stringFrom(record.type), language)}</h1>
          {stringFrom(record.message) && <p className="mt-3 max-w-xl text-sm leading-6 text-white/80">{stringFrom(record.message)}</p>}
        </div>
        {(title || stringFrom(version.versionLabel)) && <div className="p-6 md:p-8"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">{language === 'es' ? 'Contenido compartido' : 'Shared content'}</p><h2 className="mt-2 text-2xl font-extrabold">{title || (language === 'es' ? 'Receta compartida' : 'Shared recipe')}</h2><p className="mt-2 font-mono text-sm text-soft">{stringFrom(version.versionLabel) && `v${stringFrom(version.versionLabel)}`}{numberFrom(version.coffeeDoseGrams ?? asRecord(version.parameters).coffeeDoseGrams) ? ` · ${numberFrom(version.coffeeDoseGrams ?? asRecord(version.parameters).coffeeDoseGrams)} g` : ''}{numberFrom(version.totalWaterGrams ?? asRecord(version.parameters).waterInputGrams) ? ` / ${numberFrom(version.totalWaterGrams ?? asRecord(version.parameters).waterInputGrams)} g` : ''}</p></div>}
        <div className="border-t border-espresso/10 p-6 md:p-8">
          <p className="flex items-center gap-2 text-xs text-soft"><ShieldCheck className="text-leaf" size={17} /> {language === 'es' ? 'Solo se asociará a tu cuenta si aceptas.' : 'It will only be linked to your account if you accept.'}</p>
          {user && profile ? (
            <Button className="mt-5 w-full" variant="accent" disabled={accepting} onClick={() => void completeAcceptance()}>{accepting ? <LoaderCircle className="animate-spin" size={17} /> : <Check size={17} />} {accepting ? (language === 'es' ? 'Aceptando…' : 'Accepting…') : (language === 'es' ? 'Aceptar y continuar' : 'Accept and continue')}</Button>
          ) : (
            <Link className={`${buttonVariants({ variant: 'accent' })} mt-5 w-full`} to="/login" state={{ from: location }} onClick={rememberAndSignIn}><UserPlus size={17} /> {language === 'es' ? 'Ingresar y continuar' : 'Sign in and continue'}</Link>
          )}
          {error && <p role="alert" className="mt-4 rounded-xl bg-fruit/10 p-3 text-sm font-semibold text-fruit">{error}</p>}
        </div>
      </Card>
    </Page>
  )
}

function InvitationState({ status, language, destination = '' }: { status: EffectiveInvitationStatus | string; language: Language; destination?: string }) {
  const content: Record<string, { title: [string, string]; description: [string, string] }> = {
    expired: { title: ['Esta invitación expiró', 'This invitation expired'], description: ['Pide a la persona que te envíe un enlace nuevo.', 'Ask the sender for a new link.'] },
    revoked: { title: ['Esta invitación fue revocada', 'This invitation was revoked'], description: ['El enlace ya no puede utilizarse.', 'This link can no longer be used.'] },
    used: { title: ['Esta invitación ya fue utilizada', 'This invitation was already used'], description: ['No se procesará nuevamente.', 'It will not be processed again.'] },
    accepted: { title: ['Invitación aceptada', 'Invitation accepted'], description: ['La actividad ya está asociada a tu cuenta.', 'The activity is already linked to your account.'] },
    declined: { title: ['Invitación rechazada', 'Invitation declined'], description: ['Esta invitación ya no está activa.', 'This invitation is no longer active.'] },
    invalid: { title: ['Enlace no válido', 'Invalid link'], description: ['No encontramos una invitación segura asociada a este enlace.', 'We found no secure invitation associated with this link.'] },
  }
  const selected = content[status] || content.invalid!
  return <Page narrow><EmptyState eyebrow={language === 'es' ? 'Invitación' : 'Invitation'} title={selected.title[language === 'es' ? 0 : 1]} description={selected.description[language === 'es' ? 0 : 1]} actionLabel={destination ? (language === 'es' ? 'Abrir actividad' : 'Open activity') : (language === 'es' ? 'Volver al inicio' : 'Back home')} actionTo={destination || '/'} /></Page>
}

function resolvedInvitation(value: unknown): { invitation: SocialInvitation | null; status: EffectiveInvitationStatus | string } { if (!value || typeof value !== 'object') return { invitation: null, status: 'invalid' }; const record = asRecord(value); const candidate = record.invitation && typeof record.invitation === 'object' ? record.invitation : value; const invitation = candidate as SocialInvitation; const status = stringFrom(record.effectiveStatus) || stringFrom(record.status) || stringFrom(asRecord(candidate).status) || 'active'; return { invitation, status } }
function snapshot(value: unknown): SocialUserSnapshot | null { const record = asRecord(value); const userId = stringFrom(record.userId) || stringFrom(record.uid); const displayName = stringFrom(record.displayName) || stringFrom(record.name); if (!userId || !displayName) return null; return { userId, displayName, username: stringFrom(record.username) || userId.slice(0, 8), avatarUrl: stringFrom(record.avatarUrl) || null } }
function invitationHeading(type: string, language: Language) { const labels: Record<string, [string, string]> = { friend: ['Conectar como amigos', 'Connect as friends'], brew_recipe: ['Preparar una receta', 'Brew a recipe'], try_coffee: ['Probar un café', 'Try a coffee'], compare_versions: ['Comparar versiones', 'Compare versions'], join_challenge: ['Unirse a un desafío', 'Join a challenge'], join_brew_session: ['Preparar juntos', 'Brew together'] }; return labels[type]?.[language === 'es' ? 0 : 1] || (language === 'es' ? 'Colaborar en brew.it.again()' : 'Collaborate on brew.it.again()') }
function invitationDestination(invitation: SocialInvitation) { const record = asRecord(invitation); const collaborationId = stringFrom(record.collaborationId); const comparisonId = stringFrom(record.comparisonId); const recipeId = stringFrom(record.recipeId) || stringFrom(asRecord(record.recipe).id); const versionId = stringFrom(record.recipeVersionId) || stringFrom(asRecord(record.version).id); if (comparisonId) return `/comparar/${comparisonId}`; if (collaborationId) return `/sesiones/${collaborationId}`; if (recipeId && versionId) return `/recetas/${recipeId}/versiones/${versionId}`; if (recipeId) return `/recetas/${recipeId}`; return '/comunidad?tab=invitations' }
function asRecord(value: unknown): Record<string, unknown> { return value && typeof value === 'object' ? value as Record<string, unknown> : {} }
function stringFrom(value: unknown) { return typeof value === 'string' ? value : '' }
function numberFrom(value: unknown) { return typeof value === 'number' && Number.isFinite(value) ? value : 0 }
