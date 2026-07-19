import { Coffee, Edit3, Flag, FlaskConical, GitFork, Medal, Send, Settings, Share2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { LogCard } from '@/components/cafelog/LogCard'
import { SensoryBars } from '@/components/coffee/SensoryBars'
import { Page } from '@/components/layout/Page'
import { Avatar } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { InvitationDialog } from '@/features/social/components/InvitationDialog'
import { RelationshipActions } from '@/features/social/components/RelationshipActions'
import { getRelationshipState, getSocialCounts, reportSocialContent } from '@/features/social/service'
import { PUBLIC_APP_URL } from '@/features/social/utils'
import { listRecipes } from '@/features/recipes/repository'
import { useLanguage } from '@/lib/i18n'
import { earnedBadges, palateAffinity, palateIdentity, replicability, splitPreferences } from '@/lib/lab'
import { coffeeEditionLabel } from '@/lib/utils'
import { getProfileByUsername, getUserPreferences, listActiveBags, listCoffees, listLogs } from '@/services/data'

export function ProfilePage({ own = false }: { own?: boolean }) {
  const { username = '' } = useParams(), { user, profile: ownProfile } = useAuth()
  const { t, language } = useLanguage()
  const [inviting, setInviting] = useState(false)
  const { data: publicProfile } = useQuery({ queryKey: ['profile', username], queryFn: () => getProfileByUsername(username), enabled: !own && !!username })
  const profile = own ? ownProfile : publicProfile
  const { data: logs = [] } = useQuery({ queryKey: ['logs', 'profile', profile?.uid], queryFn: () => listLogs(undefined, profile!.uid), enabled: !!profile })
  const { data: myLogs = [] } = useQuery({ queryKey: ['logs', 'profile', user?.uid], queryFn: () => listLogs(undefined, user!.uid), enabled: !!user && !own && profile?.uid !== user?.uid })
  const { data: communityLogs = [] } = useQuery({ queryKey: ['logs', 'recent'], queryFn: () => listLogs(), staleTime: 60_000 })
  const { data: coffees = [] } = useQuery({ queryKey: ['coffees'], queryFn: listCoffees })
  const { data: preferences = null } = useQuery({ queryKey: ['preferences', profile?.uid], queryFn: () => getUserPreferences(profile!.uid), enabled: own && !!profile })
  const { data: bags = [] } = useQuery({ queryKey: ['active-bags', user?.uid], queryFn: () => listActiveBags(user!.uid), enabled: own && !!user })
  const { data: socialCounts } = useQuery({ queryKey: ['social', 'counts', profile?.uid, ownProfile?.uid], queryFn: () => getSocialCounts(profile!.uid, ownProfile?.uid || ''), enabled: !!profile })
  const { data: publishedRecipes = [] } = useQuery({
    queryKey: ['recipes', 'profile', profile?.uid, profile?.uid === user?.uid ? 'own' : 'public'],
    queryFn: () => listRecipes({
      authorId: profile!.uid,
      ...(profile!.uid === user?.uid ? {} : { visibility: 'public' as const }),
      take: 20,
    }),
    enabled: !!profile,
  })
  const relationshipQuery = useQuery({
    queryKey: ['social', 'relationship', ownProfile?.uid, profile?.uid],
    queryFn: () => getRelationshipState(ownProfile!.uid, profile!.uid),
    enabled: !!ownProfile && !!profile && ownProfile.uid !== profile.uid,
  })
  if (!profile) return <Page narrow><Card className="p-10 text-center"><h1 className="text-2xl font-extrabold text-espresso">{own ? t('profile.loadingProfile') : t('profile.notFound')}</h1></Card></Page>
  const isOwnProfile = own || ownProfile?.uid === profile.uid
  const relationship = relationshipQuery.data
  const blocked = !!relationship && (relationship.blockedByViewer || relationship.blockedByTarget)
  const canViewProfile =
    isOwnProfile ||
    profile.profileVisibility === 'public' ||
    (profile.profileVisibility === 'limited' && !!user) ||
    (profile.profileVisibility === 'private' && relationship?.areFriends === true)
  if (!isOwnProfile && relationshipQuery.isLoading && profile.profileVisibility !== 'public')
    return <Page narrow><div className="h-72 animate-pulse rounded-[28px] bg-espresso/[.06]" /></Page>
  if (blocked || !canViewProfile)
    return (
      <Page narrow>
        <Card className="p-8 text-center md:p-10">
          <Avatar name={profile.displayName} src={profile.avatarUrl} size="lg" />
          <h1 className="mt-5 font-display text-3xl">{profile.displayName}</h1>
          <p className="mt-1 text-sm text-soft">@{profile.username}</p>
          <p className="mx-auto mt-5 max-w-md text-sm leading-6 text-soft">
            {blocked
              ? language === 'es' ? 'Este perfil no está disponible para interacciones.' : 'This profile is not available for interactions.'
              : language === 'es' ? 'Este perfil comparte su actividad solo con amigos.' : 'This profile shares activity with friends only.'}
          </p>
          {ownProfile && <RelationshipActions className="mt-6 flex justify-center" viewerProfile={ownProfile} targetProfile={profile} />}
        </Card>
      </Page>
    )
  const profileUsername = profile.username
  const identity = palateIdentity(logs), palate = splitPreferences(preferences, logs), affinity = !own && myLogs.length ? palateAffinity(myLogs, logs) : null
  const uniqueCoffees = new Set(logs.map((log) => log.coffeeId)).size, usedCoffees = coffees.filter((coffee) => logs.some((log) => log.coffeeId === coffee.id))
  const recipes = logs.filter((log) => log.isPreferredRecipe), replications = recipes.reduce((sum, recipe) => sum + replicability(recipe.id, communityLogs).total, 0)
  const badges = earnedBadges(logs, bags), recentFamilies = [...new Set(logs.slice(0, 5).flatMap((log) => log.flavorFamilies))]
  async function share() { await navigator.clipboard.writeText(`${PUBLIC_APP_URL}/users/${profileUsername}`).catch(() => undefined) }

  const statsRows: [string, number][] = [
    [t('profile.brews'), logs.length],
    [t('profile.coffees'), uniqueCoffees],
    [t('profile.countries'), new Set(usedCoffees.map((c) => c.country)).size],
    [t('profile.methods'), new Set(logs.map((l) => l.method)).size],
    [t('profile.recipes'), publishedRecipes.length + recipes.length],
    [t('profile.replications'), replications],
  ]

  const logsNeedCount = Math.max(0, 5 - logs.length)
  const palateEvolutionTitle = logs.length >= 10
    ? t('profile.consistentPattern')
    : logs.length >= 5
      ? t('profile.provisionalTrend')
      : t('profile.initialProfile')
  const palateEvolutionDesc = logs.length >= 5
    ? language === 'es'
      ? `Con ${logs.length} registros ya podemos observar qué métodos y familias aparecen en tus mejores resultados, sin convertirlos en una identidad permanente.`
      : `With ${logs.length} logs we can already observe which methods and families appear in your best results, without making them a permanent identity.`
    : language === 'es'
      ? `Necesitamos ${logsNeedCount} registros más antes de afirmar una tendencia temporal.`
      : `We need ${logsNeedCount} ${t('profile.logsNeeded')}`

  return <Page>
    <section className="rounded-[28px] border border-espresso/[.08] bg-warm p-6 shadow-card md:p-9">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <Avatar name={profile.displayName} src={profile.avatarUrl} size="lg"/>
        <div className="min-w-0">
          <h1 className="font-display text-4xl font-bold text-espresso">{profile.displayName}</h1>
          <p className="mt-1 text-sm text-soft">@{profile.username} {profile.region && `· ${profile.region}`}</p>
          <p className="mt-3 font-bold text-leaf">{identity.title}</p>
          {profile.bio && <p className="mt-3 max-w-xl leading-7">{profile.bio}</p>}
        </div>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          {isOwnProfile ? (
            <>
              <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} to="/mi-perfil/editar"><Edit3 size={15}/> {t('profile.edit')}</Link>
              <Link aria-label={t('common.settings')} className={buttonVariants({ variant: 'ghost', size: 'icon' })} to="/ajustes"><Settings size={17}/></Link>
            </>
          ) : ownProfile ? (
            <>
              <RelationshipActions compact viewerProfile={ownProfile} targetProfile={profile} />
              <Button size="sm" variant="outline" onClick={() => setInviting(true)}><Send size={16}/> {language === 'es' ? 'Invitar' : 'Invite'}</Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={language === 'es' ? 'Reportar usuario' : 'Report user'}
                title={language === 'es' ? 'Reportar usuario' : 'Report user'}
                onClick={() => {
                  const confirmed = window.confirm(
                    language === 'es'
                      ? `¿Reportar el perfil de ${profile.displayName} para revisión?`
                      : `Report ${profile.displayName}'s profile for review?`,
                  )
                  if (confirmed) void reportSocialContent(ownProfile.uid, 'user', profile.uid, 'Perfil inapropiado')
                }}
              >
                <Flag size={16}/>
              </Button>
            </>
          ) : (
            <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} to="/login">{language === 'es' ? 'Ingresa para conectar' : 'Sign in to connect'}</Link>
          )}
          <Button size="icon" variant="ghost" aria-label={t('profile.shareProfile')} onClick={() => void share()}><Share2 size={17}/></Button>
        </div>
      </div>
      <p className="mt-6 max-w-3xl text-sm leading-6 text-soft">{identity.description}</p>
      <div className="mt-6 grid max-w-md grid-cols-3 gap-3">
        <SocialStat value={socialCounts?.followers} label={language === 'es' ? 'Seguidores' : 'Followers'} />
        <SocialStat value={socialCounts?.following} label={language === 'es' ? 'Seguidos' : 'Following'} />
        <SocialStat value={socialCounts?.friends} label={language === 'es' ? 'Amigos' : 'Friends'} />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-5 border-t border-espresso/[.08] pt-7 md:grid-cols-6">
        {statsRows.map(([label, value]) => (
          <div key={label}>
            <p className="font-display text-3xl font-bold text-espresso">{value}</p>
            <p className="mt-1 text-xs font-semibold text-soft">{label}</p>
          </div>
        ))}
      </div>
    </section>

    {affinity && <Card className="mt-6 border-leaf/20 bg-leaf/5 p-6">
      <div className="flex flex-col gap-5 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-leaf">{t('profile.comparePalates')}</p>
          <h2 className="mt-2 text-3xl font-extrabold">{t('profile.affinity')} {affinity.score} %</h2>
          <p className="mt-1 text-sm text-soft">{affinity.confidence}; {t('profile.affinitySmall')}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 md:ml-auto">
          <div className="rounded-xl bg-warm p-4"><strong>{t('profile.agreeOn')}</strong><p className="mt-1 text-sm text-soft">{[...affinity.sharedFamilies, ...affinity.sharedMethods].join(', ') || t('profile.noConsistent')}</p></div>
          <div className="rounded-xl bg-warm p-4"><strong>{t('profile.complementOn')}</strong><p className="mt-1 text-sm text-soft">{affinity.differences.slice(0, 2).join(' · ') || t('profile.sensorySimilar')}</p></div>
        </div>
      </div>
    </Card>}

    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[.9fr_1.1fr]">
      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex items-start">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">{t('profile.myPalate')}</p>
              <h2 className="mt-2 text-2xl font-extrabold">{t('profile.livePref')}</h2>
            </div>
            {own && <Link className={`${buttonVariants({ variant: 'outline', size: 'sm' })} ml-auto`} to="/mi-perfil/preferencias">{t('profile.edit')}</Link>}
          </div>
          {palate.observed ? (
            <div className="mt-6">
              <p className="text-xs font-bold text-soft">{t('profile.observedPref')}</p>
              <div className="mt-4"><SensoryBars values={palate.observed.sensory}/></div>
              <div className="mt-4 flex flex-wrap gap-2">{palate.observed.families.map((item) => <span className="rounded-full bg-fruit/10 px-3 py-1.5 text-xs font-bold text-fruit" key={item}>{item}</span>)}</div>
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-dashed p-4 text-sm text-soft">{t('profile.firstLogPrompt')}</p>
          )}
          {palate.declared && <div className="mt-6 border-t border-espresso/10 pt-5"><p className="text-xs font-bold text-soft">{t('profile.declaredPref')}</p><div className="mt-4"><SensoryBars values={palate.declared}/></div><p className="mt-3 text-xs text-soft">{palate.declared.favoriteFamilies.join(', ')}</p></div>}
          {palate.exploration && <div className="mt-6 border-t border-espresso/10 pt-5"><p className="text-xs font-bold text-soft">{t('profile.currentExploration')}</p><p className="mt-2 text-sm text-soft">{t('profile.exploringFamilies')} {recentFamilies.slice(0, 4).join(', ').toLowerCase() || t('profile.newProfiles')}.</p></div>}
        </Card>
        <Card className="p-6">
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-leaf">{t('profile.palateEvolution')}</p>
          <h2 className="mt-2 text-2xl font-extrabold">{palateEvolutionTitle}</h2>
          <p className="mt-3 text-sm leading-6 text-soft">{palateEvolutionDesc}</p>
        </Card>
        {own && <Card className="p-6">
          <div className="flex items-center">
            <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">{t('nav.myCoffees')}</p>
            <Link className="ml-auto text-xs font-bold text-caramel" to="/mis-cafes">{t('home.manage')}</Link>
          </div>
          <div className="mt-4 grid gap-3">
            {bags.map((bag) => (
              <Link key={bag.id} to={`/bolsas/${bag.id}`} className="flex items-center justify-between rounded-xl bg-cream p-4">
                <span>
                  <strong>{coffeeEditionLabel({ name: bag.coffeeName, roasterName: bag.roasterName, roastMonth: bag.roastMonth })}</strong>
                  <small className="block text-soft">{bag.remainingWeightGrams ?? '—'} g {t('home.remainingGrams')}</small>
                </span>
                <FlaskConical size={18}/>
              </Link>
            ))}
            {!bags.length && <p className="text-sm text-soft">{t('profile.noBagsYet')}</p>}
          </div>
        </Card>}
        <Card className="p-6">
          <div className="flex items-center gap-2"><Medal className="text-caramel"/><h2 className="text-2xl font-extrabold">{t('profile.learningBadges')}</h2></div>
          <div className="mt-5 grid gap-3">
            {badges.map((badge) => (
              <div className="rounded-xl bg-cream p-4" key={badge.name}>
                <strong>{badge.name}</strong>
                <p className="mt-1 text-xs text-soft">{badge.earned ? t('profile.unlocked') : `${badge.progress}/${badge.target} · ${t('profile.nextStep')}`}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-soft">{t('profile.badgesNote')}</p>
        </Card>
      </div>

      <div className="space-y-6">
        {publishedRecipes.length > 0 && (
          <section>
            <div className="mb-4 flex items-center gap-2"><GitFork className="text-leaf"/><h2 className="font-display text-3xl">{language === 'es' ? 'Recetas publicadas' : 'Published recipes'}</h2></div>
            <div className="grid gap-4 sm:grid-cols-2">
              {publishedRecipes.map((recipe) => (
                <Link key={recipe.id} to={`/recetas/${recipe.id}`}>
                  <Card className="h-full p-5 transition hover:-translate-y-0.5 hover:shadow-card-hover">
                    <p className="text-[11px] font-extrabold uppercase tracking-[.16em] text-leaf">{recipe.method} · {recipe.status}</p>
                    <h3 className="mt-2 text-lg font-extrabold">{recipe.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-soft">{recipe.objective}</p>
                    {recipe.parentRecipeId && <p className="mt-3 text-xs font-bold text-caramel">{language === 'es' ? 'Versión derivada con genealogía' : 'Derived version with lineage'}</p>}
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}
        {recipes.length > 0 && (
          <section>
            <div className="mb-4 flex items-center gap-2"><GitFork className="text-leaf"/><h2 className="font-display text-3xl">{t('profile.myBestRecipes')}</h2></div>
            <div className="space-y-4">
              {recipes.map((recipe) => {
                const metric = replicability(recipe.id, communityLogs)
                return (
                  <Card className="p-5" key={recipe.id}>
                    <div className="flex items-start">
                      <div>
                        <strong className="text-lg">{recipe.coffeeName}</strong>
                        <p className="text-sm text-soft">{recipe.method} · {recipe.coffeeDose} g · 1:{recipe.ratio} · {recipe.temperature} °C</p>
                      </div>
                      <span className="ml-auto rounded-full bg-leaf/10 px-3 py-1 text-xs font-bold text-leaf">{t('profile.replicability')} {metric.successRate}%</span>
                    </div>
                    <p className="mt-3 text-xs text-soft">{metric.total} {t('profile.brews').toLowerCase()} · {metric.exact} {language === 'es' ? 'exactas' : 'exact'} · {metric.variants} {language === 'es' ? 'derivadas' : 'derived'}</p>
                    <Link className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-caramel" to={`/registrar?parent=${recipe.id}`}>{t('profile.createMyVersion')}</Link>
                  </Card>
                )
              })}
            </div>
          </section>
        )}
        <section>
          <div className="mb-5 flex items-center gap-2"><Coffee className="text-caramel"/><h2 className="font-display text-3xl font-bold">{t('profile.brews')}</h2></div>
          <div className="space-y-5">
            {logs.length ? logs.map((log) => <LogCard log={log} key={log.id}/>) : (
              <EmptyState
                title={t('profile.noPublicBrews')}
                description={own ? t('profile.publishFirstBrew') : t('profile.profileNoBrews')}
                actionLabel={own ? t('profile.logACup') : undefined}
                actionTo={own ? '/registrar' : undefined}
              />
            )}
          </div>
        </section>
      </div>
    </div>
    {ownProfile && !isOwnProfile && (
      <InvitationDialog open={inviting} onClose={() => setInviting(false)} inviterProfile={ownProfile} recipientProfile={profile} defaultType="friend" defaultDelivery="external" />
    )}
  </Page>
}

function SocialStat({ value, label }: { value?: number; label: string }) {
  return <div className="rounded-xl bg-cream p-3 text-center"><strong className="font-display text-2xl">{value ?? '—'}</strong><span className="mt-1 block text-xs text-soft">{label}</span></div>
}
