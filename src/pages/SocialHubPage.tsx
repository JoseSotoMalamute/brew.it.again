import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  Check,
  Clock3,
  Coffee,
  LoaderCircle,
  Search,
  Send,
  UserRoundSearch,
  Users,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Avatar } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/field'
import { InvitationDialog } from '@/features/social/components/InvitationDialog'
import { RelationshipActions } from '@/features/social/components/RelationshipActions'
import {
  acceptInvitation,
  cancelFriendRequest,
  getSocialCounts,
  listFollowers,
  listFollowing,
  listFriendRequests,
  listFriends,
  listInvitations,
  listNotifications,
  listSocialActivity,
  markNotificationRead,
  respondToFriendRequest,
  revokeInvitation,
  searchUsers,
} from '@/features/social/service'
import type {
  FriendRequest,
  SocialActivity,
  SocialInvitation,
  SocialNotification,
  SocialUserSnapshot,
} from '@/features/social/types'
import { useLanguage, Language } from '@/lib/i18n'
import type { UserProfile } from '@/types'

type HubTab = 'activity' | 'people' | 'friends' | 'requests' | 'invitations' | 'notifications'
type PeopleMode = 'search' | 'followers' | 'following'

const tabs: Array<{ id: HubTab; icon: typeof Users }> = [
  { id: 'activity', icon: Coffee },
  { id: 'people', icon: UserRoundSearch },
  { id: 'friends', icon: Users },
  { id: 'requests', icon: Clock3 },
  { id: 'invitations', icon: Send },
  { id: 'notifications', icon: Bell },
]

export function SocialHubPage() {
  const { user, profile } = useAuth()
  const { language } = useLanguage()
  const [params, setParams] = useSearchParams()
  const requestedTab = params.get('tab') as HubTab | null
  const activeTab = tabs.some((tab) => tab.id === requestedTab) ? requestedTab! : 'activity'
  const [inviting, setInviting] = useState(false)
  const { data: counts } = useQuery({
    queryKey: ['social', 'counts', user?.uid],
    queryFn: () => getSocialCounts(user!.uid),
    enabled: !!user,
  })

  if (!user || !profile) {
    return (
      <Page narrow eyebrow={language === 'es' ? 'Comunidad' : 'Community'} title={language === 'es' ? 'Conecta desde una receta' : 'Connect through a recipe'}>
        <EmptyState
          eyebrow={language === 'es' ? 'Colaboración' : 'Collaboration'}
          title={language === 'es' ? 'Ingresa para ver tu comunidad' : 'Sign in to see your community'}
          description={language === 'es' ? 'Tus amistades, invitaciones y notificaciones se mantienen privadas.' : 'Your friendships, invitations and notifications remain private.'}
          actionLabel={language === 'es' ? 'Ingresar' : 'Sign in'}
          actionTo="/login"
        />
      </Page>
    )
  }

  const normalizedCounts = countValues(counts)

  return (
    <Page
      eyebrow={language === 'es' ? 'Preparar · comparar · mejorar' : 'Brew · compare · improve'}
      title={language === 'es' ? 'Tu comunidad de café' : 'Your coffee community'}
      description={language === 'es' ? 'Actividad útil y personas con quienes preparar recetas, comparar equipos y crear nuevas versiones.' : 'Useful activity and people to brew recipes, compare gear and create new versions with.'}
      action={<Button variant="accent" onClick={() => setInviting(true)}><Send size={17} /> {language === 'es' ? 'Invitar' : 'Invite'}</Button>}
    >
      <div className="mb-7 grid grid-cols-3 gap-3 sm:max-w-lg">
        <Stat value={normalizedCounts.followers} label={language === 'es' ? 'Seguidores' : 'Followers'} />
        <Stat value={normalizedCounts.following} label={language === 'es' ? 'Seguidos' : 'Following'} />
        <Stat value={normalizedCounts.friends} label={language === 'es' ? 'Amigos' : 'Friends'} />
      </div>

      <nav aria-label={language === 'es' ? 'Secciones de comunidad' : 'Community sections'} className="-mx-1 mb-7 flex gap-2 overflow-x-auto px-1 pb-2">
        {tabs.map(({ id, icon: Icon }) => (
          <button
            type="button"
            key={id}
            aria-current={activeTab === id ? 'page' : undefined}
            onClick={() => setParams({ tab: id })}
            className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf ${activeTab === id ? 'bg-espresso text-white dark:bg-warm dark:text-espresso' : 'bg-espresso/[.05] text-soft hover:bg-espresso/10 dark:bg-white/[.06] dark:hover:bg-white/10'}`}
          >
            <Icon size={16} /> {tabLabel(id, language)}
          </button>
        ))}
      </nav>

      {activeTab === 'activity' && <ActivityPanel profile={profile} language={language} />}
      {activeTab === 'people' && <PeoplePanel profile={profile} language={language} />}
      {activeTab === 'friends' && <FriendsPanel profile={profile} language={language} />}
      {activeTab === 'requests' && <RequestsPanel profile={profile} language={language} />}
      {activeTab === 'invitations' && <InvitationsPanel profile={profile} language={language} onInvite={() => setInviting(true)} />}
      {activeTab === 'notifications' && <NotificationsPanel profile={profile} language={language} />}

      <InvitationDialog
        open={inviting}
        onClose={() => setInviting(false)}
        inviterProfile={profile}
        defaultType="friend"
        defaultDelivery="external"
      />
    </Page>
  )
}

function ActivityPanel({ profile, language }: { profile: UserProfile; language: Language }) {
  const query = useQuery({ queryKey: ['social', 'activity', profile.uid], queryFn: () => listSocialActivity(profile.uid) })
  if (query.isLoading) return <Loading language={language} />
  if (query.isError) return <LoadError language={language} retry={() => void query.refetch()} />
  const items = query.data || []
  if (!items.length) return <EmptyState eyebrow={language === 'es' ? 'Actividad relevante' : 'Relevant activity'} title={language === 'es' ? 'Aún no hay actividad para mostrar' : 'No activity to show yet'} description={language === 'es' ? 'Sigue personas o invita a un amigo a preparar una receta contigo.' : 'Follow people or invite a friend to brew a recipe with you.'} actionLabel={language === 'es' ? 'Buscar personas' : 'Find people'} actionTo="/comunidad?tab=people" />
  return <div className="grid gap-4">{items.map((item) => <ActivityCard key={item.id} item={item} language={language} />)}</div>
}

function ActivityCard({ item, language }: { item: SocialActivity; language: Language }) {
  const record = asRecord(item)
  const actor = snapshotFrom(record.actor || record.user || record.actorSnapshot)
  const title = stringFrom(record.title) || activityLabel(stringFrom(record.type), language)
  const body = stringFrom(record.body) || stringFrom(record.description)
  const url = stringFrom(record.actionUrl) || entityUrl(record)
  return (
    <Card className="p-5 md:p-6">
      <div className="flex items-start gap-3">
        {actor && <Link to={`/usuarios/${actor.username}`}><Avatar name={actor.displayName} src={actor.avatarUrl} /></Link>}
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[.15em] text-leaf">{activityLabel(stringFrom(record.type), language)}</p>
          <h2 className="mt-1 text-lg font-extrabold">{title}</h2>
          {body && <p className="mt-1 text-sm leading-6 text-soft">{body}</p>}
          {actor && <p className="mt-2 text-xs text-soft">{actor.displayName} · @{actor.username}</p>}
        </div>
        <time className="ml-auto shrink-0 text-xs text-soft">{dateLabel(record.createdAt, language)}</time>
      </div>
      {url && <Link className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-caramel" to={url}>{stringFrom(record.actionLabel) || (language === 'es' ? 'Abrir' : 'Open')} →</Link>}
    </Card>
  )
}

function PeoplePanel({ profile, language }: { profile: UserProfile; language: Language }) {
  const [mode, setMode] = useState<PeopleMode>('search')
  const [term, setTerm] = useState('')
  const searchQuery = useQuery({ queryKey: ['social', 'people-search', term, profile.uid], queryFn: () => searchUsers(term.trim(), profile.uid), enabled: mode === 'search' && term.trim().length >= 2 })
  const followersQuery = useQuery({ queryKey: ['social', 'followers', profile.uid], queryFn: () => listFollowers(profile.uid), enabled: mode === 'followers' })
  const followingQuery = useQuery({ queryKey: ['social', 'following', profile.uid], queryFn: () => listFollowing(profile.uid), enabled: mode === 'following' })
  const current = mode === 'search' ? searchQuery : mode === 'followers' ? followersQuery : followingQuery
  const people = (current.data || []).map(profileFrom).filter((value): value is UserProfile => !!value)

  return (
    <section>
      <div className="mb-5 flex flex-wrap gap-2">
        {(['search', 'followers', 'following'] as PeopleMode[]).map((item) => <Button key={item} size="sm" variant={mode === item ? 'default' : 'outline'} onClick={() => setMode(item)}>{peopleModeLabel(item, language)}</Button>)}
      </div>
      {mode === 'search' && (
        <label className="relative mb-5 block max-w-2xl">
          <span className="sr-only">{language === 'es' ? 'Buscar usuarios' : 'Search users'}</span>
          <Search className="absolute left-4 top-3.5 text-soft" size={18} />
          <Input className="pl-11" type="search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder={language === 'es' ? 'Nombre o @username' : 'Name or @username'} />
        </label>
      )}
      {current.isLoading ? <Loading language={language} /> : current.isError ? <LoadError language={language} retry={() => void current.refetch()} /> : mode === 'search' && term.trim().length < 2 ? <EmptyState eyebrow={language === 'es' ? 'Personas' : 'People'} title={language === 'es' ? 'Busca por nombre o username' : 'Search by name or username'} description={language === 'es' ? 'El email no se utiliza para buscar personas.' : 'Email is not used to search for people.'} /> : people.length ? <PeopleList people={people} viewer={profile} /> : <EmptyState eyebrow={peopleModeLabel(mode, language)} title={language === 'es' ? 'No encontramos personas' : 'No people found'} description={language === 'es' ? 'Prueba una búsqueda más breve o invita a alguien mediante un enlace.' : 'Try a shorter search or invite someone with a link.'} />}
    </section>
  )
}

function FriendsPanel({ profile, language }: { profile: UserProfile; language: Language }) {
  const query = useQuery({ queryKey: ['social', 'friends', profile.uid], queryFn: () => listFriends(profile.uid) })
  if (query.isLoading) return <Loading language={language} />
  if (query.isError) return <LoadError language={language} retry={() => void query.refetch()} />
  const people = (query.data || []).map(profileFrom).filter((value): value is UserProfile => !!value)
  return people.length ? <PeopleList people={people} viewer={profile} /> : <EmptyState eyebrow={language === 'es' ? 'Amigos' : 'Friends'} title={language === 'es' ? 'Aún no tienes amigos' : 'No friends yet'} description={language === 'es' ? 'Agrega a alguien para compartir recetas, comparar resultados y preparar juntos.' : 'Add someone to share recipes, compare results and brew together.'} actionLabel={language === 'es' ? 'Buscar personas' : 'Find people'} actionTo="/comunidad?tab=people" />
}

function PeopleList({ people, viewer }: { people: UserProfile[]; viewer: UserProfile }) {
  return <div className="grid gap-4 lg:grid-cols-2">{people.map((person) => <Card className="p-5" key={person.uid}><div className="flex items-center gap-3"><Link to={`/usuarios/${person.username}`}><Avatar name={person.displayName} src={person.avatarUrl} /></Link><div className="min-w-0"><Link className="font-bold hover:text-caramel" to={`/usuarios/${person.username}`}>{person.displayName}</Link><p className="truncate text-xs text-soft">@{person.username}{person.region ? ` · ${person.region}` : ''}</p></div></div><RelationshipActions className="mt-4" compact viewerProfile={viewer} targetProfile={person} /></Card>)}</div>
}

function RequestsPanel({ profile, language }: { profile: UserProfile; language: Language }) {
  const client = useQueryClient()
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const query = useQuery({ queryKey: ['social', 'requests', profile.uid], queryFn: () => listFriendRequests(profile.uid) })
  if (query.isLoading) return <Loading language={language} />
  if (query.isError) return <LoadError language={language} retry={() => void query.refetch()} />
  const requests = [...(query.data?.received || []), ...(query.data?.sent || [])]
  if (!requests.length) return <EmptyState eyebrow={language === 'es' ? 'Solicitudes' : 'Requests'} title={language === 'es' ? 'No hay solicitudes pendientes' : 'No pending requests'} description={language === 'es' ? 'Cuando alguien quiera preparar y comparar contigo, aparecerá aquí.' : 'When someone wants to brew and compare with you, it will appear here.'} />

  async function update(request: FriendRequest, action: 'accepted' | 'rejected' | 'cancelled') {
    setPending(`${request.id}:${action}`)
    setError('')
    try {
      if (action === 'cancelled') await cancelFriendRequest(profile.uid, request)
      else await respondToFriendRequest(profile, request, action)
      await Promise.all([client.invalidateQueries({ queryKey: ['social', 'requests'] }), client.invalidateQueries({ queryKey: ['social', 'friends'] }), client.invalidateQueries({ queryKey: ['social', 'counts'] })])
    } catch {
      setError(language === 'es' ? 'No pudimos actualizar la solicitud.' : 'We could not update the request.')
    } finally { setPending('') }
  }

  return <div className="grid gap-4">{requests.map((request) => { const incoming = request.receiverId === profile.uid; const person = snapshotFrom(asRecord(incoming ? asRecord(request).sender : asRecord(request).receiver)) || snapshotFrom(asRecord(request)[incoming ? 'senderSnapshot' : 'receiverSnapshot']); return <Card className="p-5" key={request.id}><div className="flex items-center gap-3">{person && <Avatar name={person.displayName} src={person.avatarUrl} />}<div><p className="font-bold">{person?.displayName || (language === 'es' ? 'Usuario' : 'User')}</p><p className="text-xs text-soft">{incoming ? (language === 'es' ? 'Quiere agregarte como amigo/a' : 'Wants to add you as a friend') : (language === 'es' ? 'Solicitud enviada' : 'Request sent')}</p></div><div className="ml-auto flex flex-wrap gap-2">{incoming ? <><Button size="sm" disabled={!!pending} onClick={() => void update(request, 'accepted')}><Check size={15} /> {language === 'es' ? 'Aceptar' : 'Accept'}</Button><Button size="sm" variant="ghost" disabled={!!pending} onClick={() => void update(request, 'rejected')}><X size={15} /> {language === 'es' ? 'Rechazar' : 'Decline'}</Button></> : <Button size="sm" variant="outline" disabled={!!pending} onClick={() => void update(request, 'cancelled')}>{language === 'es' ? 'Cancelar' : 'Cancel'}</Button>}</div></div></Card> })}{error && <p role="alert" className="text-sm font-semibold text-fruit">{error}</p>}</div>
}

function InvitationsPanel({ profile, language, onInvite }: { profile: UserProfile; language: Language; onInvite: () => void }) {
  const client = useQueryClient()
  const [pending, setPending] = useState('')
  const query = useQuery({ queryKey: ['social', 'invitations', profile.uid], queryFn: () => listInvitations(profile.uid) })
  if (query.isLoading) return <Loading language={language} />
  if (query.isError) return <LoadError language={language} retry={() => void query.refetch()} />
  const invitations = query.data || []
  if (!invitations.length) return <div><EmptyState eyebrow={language === 'es' ? 'Invitaciones' : 'Invitations'} title={language === 'es' ? 'Todavía no hay invitaciones' : 'No invitations yet'} description={language === 'es' ? 'Invita a alguien a preparar una receta contigo.' : 'Invite someone to brew a recipe with you.'} /><Button className="mx-auto mt-5 flex" variant="accent" onClick={onInvite}><Send size={16} /> {language === 'es' ? 'Crear invitación' : 'Create invitation'}</Button></div>

  async function act(invitation: SocialInvitation, mode: 'accept' | 'revoke') {
    setPending(`${invitation.id}:${mode}`)
    try {
      if (mode === 'accept') await acceptInvitation(invitation, profile)
      else await revokeInvitation(profile.uid, invitation.id)
      await client.invalidateQueries({ queryKey: ['social', 'invitations'] })
    } finally { setPending('') }
  }

  return <div className="grid gap-4">{invitations.map((invitation) => { const record = asRecord(invitation); const incoming = invitation.recipientUserId === profile.uid; const person = incoming ? snapshotFrom(invitation.inviterSnapshot) : null; const recipe = asRecord(invitation.recipeSnapshot); const active = invitation.status === 'active'; return <Card className="p-5" key={invitation.id}><div className="flex items-start gap-3">{person && <Avatar name={person.displayName} src={person.avatarUrl} />}<div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wider text-leaf">{invitationTypeLabel(stringFrom(record.type), language)}</p><h2 className="mt-1 font-extrabold">{stringFrom(recipe.title) || (language === 'es' ? 'Invitación de café' : 'Coffee invitation')}</h2><p className="mt-1 text-sm text-soft">{stringFrom(record.message) || (person ? `${language === 'es' ? 'De' : 'From'} ${person.displayName}` : (language === 'es' ? 'Invitación enviada' : 'Invitation sent'))}</p></div><span className="ml-auto rounded-full bg-espresso/[.05] px-3 py-1 text-xs font-bold text-soft">{invitationStatusLabel(stringFrom(record.status), language)}</span></div>{active && <div className="mt-4 flex flex-wrap gap-2">{incoming ? <Button size="sm" disabled={!!pending} onClick={() => void act(invitation, 'accept')}><Check size={15} /> {language === 'es' ? 'Aceptar' : 'Accept'}</Button> : <Button size="sm" variant="outline" disabled={!!pending} onClick={() => void act(invitation, 'revoke')}>{language === 'es' ? 'Revocar' : 'Revoke'}</Button>}{entityUrl(record) && <Link className={buttonVariants({ variant: 'ghost', size: 'sm' })} to={entityUrl(record)}>{language === 'es' ? 'Ver contenido' : 'View content'}</Link>}</div>}</Card> })}</div>
}

function NotificationsPanel({ profile, language }: { profile: UserProfile; language: Language }) {
  const client = useQueryClient()
  const query = useQuery({ queryKey: ['social', 'notifications', profile.uid], queryFn: () => listNotifications(profile.uid) })
  if (query.isLoading) return <Loading language={language} />
  if (query.isError) return <LoadError language={language} retry={() => void query.refetch()} />
  const notifications = query.data || []
  if (!notifications.length) return <EmptyState eyebrow={language === 'es' ? 'Notificaciones' : 'Notifications'} title={language === 'es' ? 'Estás al día' : 'You are up to date'} description={language === 'es' ? 'Aquí aparecerán solicitudes e invitaciones que requieren una acción.' : 'Requests and invitations that need action will appear here.'} />

  async function mark(item: SocialNotification) {
    if (readState(asRecord(item))) return
    await markNotificationRead(profile.uid, item.id)
    await client.invalidateQueries({ queryKey: ['social', 'notifications'] })
  }

  return <div className="grid gap-3">{notifications.map((item) => { const record = asRecord(item); const unread = !readState(record); const url = stringFrom(record.actionUrl) || entityUrl(record); return <Card className={`p-5 ${unread ? 'border-leaf/25 bg-leaf/5' : ''}`} key={item.id}><div className="flex gap-3"><span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${unread ? 'bg-leaf' : 'bg-espresso/15'}`} /><div><p className="font-bold">{stringFrom(record.title) || notificationLabel(stringFrom(record.type), language)}</p><p className="mt-1 text-sm text-soft">{stringFrom(record.body) || stringFrom(record.message)}</p>{url && <Link className="mt-3 inline-flex text-sm font-bold text-caramel" to={url} onClick={() => void mark(item)}>{language === 'es' ? 'Abrir' : 'Open'} →</Link>}</div>{unread && <Button className="ml-auto" size="sm" variant="ghost" onClick={() => void mark(item)}>{language === 'es' ? 'Marcar leída' : 'Mark read'}</Button>}</div></Card> })}</div>
}

function Loading({ language }: { language: Language }) { return <div className="grid min-h-56 place-items-center rounded-3xl bg-espresso/[.04]" role="status"><p className="flex items-center gap-2 text-sm font-semibold text-soft"><LoaderCircle className="animate-spin" size={18} /> {language === 'es' ? 'Cargando…' : 'Loading…'}</p></div> }
function LoadError({ language, retry }: { language: Language; retry: () => void }) { return <Card className="p-9 text-center"><p className="font-bold text-fruit">{language === 'es' ? 'No pudimos cargar esta sección.' : 'We could not load this section.'}</p><Button className="mt-4" variant="outline" onClick={retry}>{language === 'es' ? 'Reintentar' : 'Retry'}</Button></Card> }
function Stat({ value, label }: { value: number; label: string }) { return <Card className="p-4 text-center"><strong className="font-display text-2xl">{value}</strong><span className="mt-1 block text-xs text-soft">{label}</span></Card> }

function tabLabel(tab: HubTab, language: Language) { const labels: Record<HubTab, [string, string]> = { activity: ['Actividad', 'Activity'], people: ['Personas', 'People'], friends: ['Amigos', 'Friends'], requests: ['Solicitudes', 'Requests'], invitations: ['Invitaciones', 'Invitations'], notifications: ['Notificaciones', 'Notifications'] }; return labels[tab][language === 'es' ? 0 : 1] }
function peopleModeLabel(mode: PeopleMode, language: Language) { const labels: Record<PeopleMode, [string, string]> = { search: ['Buscar', 'Search'], followers: ['Seguidores', 'Followers'], following: ['Seguidos', 'Following'] }; return labels[mode][language === 'es' ? 0 : 1] }
function activityLabel(type: string, language: Language) { const es: Record<string, string> = { friend_brewed_recipe: 'Un amigo preparó una receta', recipe_version_created: 'Nueva versión', recipe_published: 'Receta publicada', invitation_accepted: 'Invitación aceptada', comparison_completed: 'Comparación terminada', comment_added: 'Nuevo comentario' }; const en: Record<string, string> = { friend_brewed_recipe: 'A friend brewed a recipe', recipe_version_created: 'New version', recipe_published: 'Recipe published', invitation_accepted: 'Invitation accepted', comparison_completed: 'Comparison completed', comment_added: 'New comment' }; return (language === 'es' ? es[type] : en[type]) || (language === 'es' ? 'Actividad de la comunidad' : 'Community activity') }
function notificationLabel(type: string, language: Language) { return activityLabel(type, language) }
function invitationTypeLabel(type: string, language: Language) { const labels: Record<string, [string, string]> = { friend: ['Amistad', 'Friendship'], brew_recipe: ['Invitación a preparar', 'Brew invitation'], try_coffee: ['Probar café', 'Try coffee'], compare_versions: ['Comparar versiones', 'Compare versions'], join_challenge: ['Desafío', 'Challenge'], join_brew_session: ['Sesión compartida', 'Shared session'] }; return labels[type]?.[language === 'es' ? 0 : 1] || type }
function invitationStatusLabel(status: string, language: Language) { const labels: Record<string, [string, string]> = { active: ['Activa', 'Active'], pending: ['Pendiente', 'Pending'], accepted: ['Aceptada', 'Accepted'], expired: ['Expirada', 'Expired'], revoked: ['Revocada', 'Revoked'], used: ['Utilizada', 'Used'] }; return labels[status]?.[language === 'es' ? 0 : 1] || status }
function countValues(value: unknown) { const record = asRecord(value); return { followers: numberFrom(record.followers ?? record.followersCount), following: numberFrom(record.following ?? record.followingCount), friends: numberFrom(record.friends ?? record.friendsCount) } }
function asRecord(value: unknown): Record<string, unknown> { return value && typeof value === 'object' ? value as Record<string, unknown> : {} }
function stringFrom(value: unknown) { return typeof value === 'string' ? value : '' }
function numberFrom(value: unknown) { return typeof value === 'number' && Number.isFinite(value) ? value : 0 }
function profileFrom(value: unknown): UserProfile | null { const record = asRecord(value); if (stringFrom(record.uid) && stringFrom(record.displayName) && stringFrom(record.username)) return value as UserProfile; const snapshot = snapshotFrom(record.profile || value); if (!snapshot) return null; return { uid: snapshot.userId, displayName: snapshot.displayName, username: snapshot.username, usernameNormalized: snapshot.username.toLowerCase(), avatarUrl: snapshot.avatarUrl, bio: stringFrom(record.bio), region: stringFrom(record.region) || null, commune: null, experienceLevel: '', onboardingCompleted: true, profileVisibility: 'public' } }
function snapshotFrom(value: unknown): SocialUserSnapshot | null { const record = asRecord(value); const userId = stringFrom(record.userId) || stringFrom(record.uid); const displayName = stringFrom(record.displayName) || stringFrom(record.name); const username = stringFrom(record.username); if (!userId || !displayName) return null; return { userId, displayName, username: username || userId.slice(0, 8), avatarUrl: stringFrom(record.avatarUrl) || null } }
function readState(record: Record<string, unknown>) { return !!(record.readAt || record.read || record.isRead) }
function dateLabel(value: unknown, language: Language) { const record = asRecord(value); const raw = typeof value === 'string' || value instanceof Date ? value : typeof record.toDate === 'function' ? (record.toDate as () => Date)() : null; if (!raw) return ''; const date = raw instanceof Date ? raw : new Date(raw); return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(language === 'es' ? 'es-CL' : 'en-US', { dateStyle: 'medium' }).format(date) }
function entityUrl(record: Record<string, unknown>) { const recipeId = stringFrom(record.recipeId) || stringFrom(asRecord(record.recipe).id); const versionId = stringFrom(record.recipeVersionId) || stringFrom(asRecord(record.version).id); const collaborationId = stringFrom(record.collaborationId); const comparisonId = stringFrom(record.comparisonId); const brewId = stringFrom(record.brewId) || stringFrom(record.cafeLogId); if (comparisonId) return `/comparar/${comparisonId}`; if (collaborationId) return `/sesiones/${collaborationId}`; if (recipeId && versionId) return `/recetas/${recipeId}/versiones/${versionId}`; if (recipeId) return `/recetas/${recipeId}`; if (brewId) return `/resultados/${brewId}`; return '' }
