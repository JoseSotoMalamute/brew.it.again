import { ArrowRight, CheckCircle2, Coffee, FlaskConical, Plus, Scale, Sparkles, Target } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { LogCard } from '@/components/cafelog/LogCard'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/field'
import { useLanguage } from '@/lib/i18n'
import { earnedBadges, routeProgress, weeklySummary } from '@/lib/lab'
import { coffeeEditionLabel } from '@/lib/utils'
import { getSavedCoffeeIds, listActiveBags, listCoffees, listLogs, updateActiveBag } from '@/services/data'
import type { ActiveBag, CafeLog } from '@/types'

export function HomePage() {
  const { user, profile } = useAuth(), client = useQueryClient()
  const { t, language } = useLanguage()
  const { data: coffees = [] } = useQuery({ queryKey: ['coffees'], queryFn: listCoffees })
  const { data: logs = [] } = useQuery({ queryKey: ['logs', 'profile', user?.uid], queryFn: () => listLogs(undefined, user!.uid), enabled: !!user })
  const { data: community = [] } = useQuery({ queryKey: ['logs', 'recent'], queryFn: () => listLogs(), staleTime: 60_000 })
  const { data: bags = [] } = useQuery({ queryKey: ['active-bags', user?.uid], queryFn: () => listActiveBags(user!.uid), enabled: !!user })
  const { data: savedIds = [] } = useQuery({ queryKey: ['saved', user?.uid], queryFn: () => getSavedCoffeeIds(user!.uid), enabled: !!user })
  const week = weeklySummary(logs, coffees), mission = routeProgress(logs, coffees), badges = earnedBadges(logs, bags)
  const recent = logs[0], active = bags[0], recommendations = coffees.filter((coffee) => !logs.some((log) => log.coffeeId === coffee.id)).slice(0, 3)
  const greeting = language === 'brewpp'
    ? `// Hola, ${profile?.displayName?.split(' ')[0] || 'cafetera/o'}. Cada taza puede dejarte una pista útil.`
    : language === 'es'
      ? `Hola, ${profile?.displayName?.split(' ')[0] || 'cafetera/o'}. Cada taza puede dejarte una pista útil.`
      : `Hi, ${profile?.displayName?.split(' ')[0] || 'brewer'}. Every cup can leave you a useful clue.`
  return (
    <Page eyebrow={t('home.eyebrow')} title={t('home.title')} description={greeting}
      action={
        <div className="flex flex-wrap gap-2">
          <Link to="/mis-cafes?new=1" className={buttonVariants({ variant: bags.length ? 'outline' : 'accent' })}>
            <Plus size={17} /> {t('home.addCoffee')}
          </Link>
          {bags.length > 0 && (
            <Link to={active ? `/preparar?bag=${active.id}` : '/preparar'} className={buttonVariants({ variant: 'accent' })}>
              <Coffee size={17} /> {t('home.brewACup')}
            </Link>
          )}
        </div>
      }
    >
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">{t('home.myCoffees')}</p>
            <h2 className="mt-1 font-display text-3xl text-espresso">{t('home.available')}</h2>
          </div>
          <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} to="/mis-cafes">{t('home.manage')}</Link>
        </div>
        {bags.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {bags.map((bag) => (
              <BagCard key={bag.id} bag={bag} logs={logs.filter((log) => log.activeBagId === bag.id)} onChange={() => client.invalidateQueries({ queryKey: ['active-bags', user?.uid] })} />
            ))}
          </div>
        ) : (
          <Card className="border-dashed p-8 text-center">
            <Coffee className="mx-auto text-caramel" />
            <h3 className="mt-4 font-display text-2xl">{t('home.addCoffeePrompt')}</h3>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-soft">{t('home.addCoffeeDesc')}</p>
            <Link className={`${buttonVariants({ variant: 'accent' })} mt-5`} to="/mis-cafes?new=1">
              <Plus size={16} /> {t('home.addCoffee')}
            </Link>
          </Card>
        )}
      </section>

      <div className="mt-9 grid gap-5 lg:grid-cols-2">
        <Card className="p-6">
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-leaf">{t('home.nextBrew')}</p>
          {active ? (
            <>
              <h2 className="mt-3 text-2xl font-extrabold">{coffeeEditionLabel({ name: active.coffeeName, roasterName: active.roasterName, roastMonth: active.roastMonth })}</h2>
              <p className="mt-2 text-sm text-soft">{logs.some((log) => log.activeBagId === active.id) ? t('home.changeOneVar') : t('home.firstAttempt')}</p>
              <Link className={`${buttonVariants({ variant: 'accent' })} mt-5`} to={`/preparar?bag=${active.id}`}>{t('home.brewNow')} <ArrowRight size={16} /></Link>
            </>
          ) : (
            <>
              <h2 className="mt-3 text-2xl font-extrabold">{t('home.addFirstPurchase')}</h2>
              <p className="mt-2 text-sm text-soft">{t('home.addFirstPurchaseDesc')}</p>
              <Link className={`${buttonVariants({ variant: 'outline' })} mt-5`} to="/mis-cafes?new=1">{t('home.goToMyCoffees')}</Link>
            </>
          )}
        </Card>
        <Card className="p-6">
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-fruit">{t('home.yourWeek')}</p>
          <h2 className="mt-3 text-2xl font-extrabold">
            {week.count
              ? language === 'es'
                ? `${week.count} ${week.count === 1 ? 'preparación' : 'preparaciones'}`
                : `${week.count} ${week.count === 1 ? 'brew' : 'brews'}`
              : t('home.noBrews')}
          </h2>
          {week.best && <p className="mt-2 text-sm text-soft">{t('home.bestCupWas')} <strong className="text-espresso">{week.best}</strong>.</p>}
          {week.descriptor && <p className="mt-2 text-sm text-soft">{t('home.topDescriptor')} <strong className="text-espresso">{week.descriptor}</strong>.</p>}
          <p className="mt-4 text-xs text-soft">{t('home.weekCalculated')}</p>
        </Card>
      </div>

      {recent && (
        <section className="mt-9">
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">{t('home.recentDiscovery')}</p>
          <Card className="mt-3 flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-extrabold">{recent.coffeeName} · {recent.overallRating.toFixed(1)}/5</h2>
              <p className="mt-1 text-sm text-soft">{t('home.reviewResult')}</p>
            </div>
            <Link to={`/resultados/${recent.id}`} className={`${buttonVariants({ variant: 'outline' })} sm:ml-auto`}>
              {t('home.seeResult')} <ArrowRight size={16} />
            </Link>
          </Card>
        </section>
      )}

      <div className="mt-9 grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
        <section>
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">{t('home.relevantCommunity')}</p>
          <div className="mt-3 space-y-4">
            {community.filter((log) => log.userId !== user?.uid).slice(0, 2).map((log) => <LogCard log={log} key={log.id} />)}
            {!community.some((log) => log.userId !== user?.uid) && (
              <Card className="p-6 text-sm text-soft">{t('home.communityPlaceholder')}</Card>
            )}
          </div>
        </section>
        <aside className="space-y-5">
          <Card className="p-6">
            <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.18em] text-leaf">
              <Target size={16} /> {t('home.activeMission')}
            </p>
            <h2 className="mt-3 text-xl font-extrabold">{mission.name}</h2>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-espresso/10">
              <span className="block h-full bg-leaf" style={{ width: `${(mission.completed / mission.total) * 100}%` }} />
            </div>
            <p className="mt-2 text-sm text-soft">{mission.completed} {language === 'es' ? 'de' : 'of'} {mission.total} {t('home.processesExplored')}</p>
            <Link className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-leaf" to="/experimentos">
              {t('home.compareTwo')} <ArrowRight size={15} />
            </Link>
          </Card>
          <Card className="p-6">
            <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.18em] text-caramel">
              <Sparkles size={16} /> {t('home.nextLearning')}
            </p>
            {badges.find((item) => !item.earned) ? (
              <>
                <h2 className="mt-3 font-bold">{badges.find((item) => !item.earned)!.name}</h2>
                <p className="mt-2 text-sm text-soft">
                  {language === 'es' ? 'Progreso:' : 'Progress:'} {badges.find((item) => !item.earned)!.progress}/{badges.find((item) => !item.earned)!.target}. {t('home.badgeProgress')}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-soft">{t('home.allMilestonesCompleted')}</p>
            )}
          </Card>
          <Card className="p-6">
            <p className="text-xs font-extrabold uppercase tracking-[.18em] text-fruit">{t('home.coffeeToExplore')}</p>
            <div className="mt-4 grid gap-3">
              {recommendations.map((coffee) => (
                <Link className="flex items-center justify-between rounded-xl bg-cream p-3 text-sm font-bold" to={`/cafes/${coffee.id}`} key={coffee.id}>
                  <span>
                    {coffeeEditionLabel(coffee)}
                    <small className="block font-normal text-soft">{t('home.origin')} {coffee.country} · {coffee.process}</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
              ))}
              {!recommendations.length && (
                <p className="text-sm text-soft">{t('home.emptyCatalog')} {savedIds.length} {t('home.savedCoffees')}</p>
              )}
            </div>
          </Card>
        </aside>
      </div>
    </Page>
  )
}

function BagCard({ bag, logs, onChange }: { bag: ActiveBag; logs: CafeLog[]; onChange: () => Promise<unknown> }) {
  const { user } = useAuth(), [editingWeight, setEditingWeight] = useState(false), [weight, setWeight] = useState(String(bag.remainingWeightGrams ?? ''))
  const { t } = useLanguage()
  const statusKey = `home.bagStatus_${bag.status}` as Parameters<typeof t>[0]
  const best = [...logs].sort((a, b) => b.overallRating - a.overallRating)[0], last = logs.at(-1), preferred = logs.find((log) => log.id === bag.preferredCafeLogId)
  async function update(changes: Parameters<typeof updateActiveBag>[2]) {
    if (!user) return
    await updateActiveBag(user.uid, bag.id, changes)
    await onChange()
  }
  return (
    <Card className="p-6">
      <div className="flex items-start gap-4">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-caramel/10 text-caramel"><Coffee /></span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-caramel">{t(statusKey)}</p>
          <h3 className="mt-1 text-xl font-extrabold">{coffeeEditionLabel({ name: bag.coffeeName, roasterName: bag.roasterName, roastMonth: bag.roastMonth })}</h3>
          <p className="text-sm text-soft">{t('home.origin')} {bag.country}{bag.roastedInCountry ? ` · ${t('home.roastedIn')} ${bag.roastedInCountry}` : ''} · {bag.process}</p>
        </div>
        <span className="ml-auto text-right text-sm">
          <strong className="block text-espresso">{bag.remainingWeightGrams ?? '—'} g</strong>
          <span className="text-xs text-soft">{t('home.remainingGrams')}</span>
        </span>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl bg-cream p-3"><strong className="block text-lg">{logs.length}</strong>{t('home.brews')}</div>
        <div className="rounded-xl bg-cream p-3"><strong className="block text-lg">{best ? best.overallRating.toFixed(1) : '—'}</strong>{t('home.bestScore')}</div>
        <div className="rounded-xl bg-cream p-3"><strong className="block truncate text-sm">{last?.method ?? '—'}</strong>{t('home.method')}</div>
      </div>
      {preferred && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-leaf/10 p-3 text-sm font-bold text-leaf">
          <CheckCircle2 size={16} /> {t('home.currentRecipe')} {preferred.method} · 1:{preferred.ratio}
        </p>
      )}
      {editingWeight && (
        <div className="mt-4 flex gap-2">
          <Input aria-label={t('home.adjustGrams')} type="number" min="0" value={weight} onChange={(event) => setWeight(event.target.value)} />
          <Button size="sm" onClick={() => { void update({ remainingWeightGrams: weight ? Number(weight) : null }); setEditingWeight(false) }}>{t('common.save')}</Button>
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <Link className={buttonVariants({ variant: 'accent', size: 'sm' })} to={`/preparar?bag=${bag.id}`}>
          <Coffee size={15} /> {preferred ? t('home.brewAgain') : t('home.newBrew')}
        </Link>
        <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} to={`/bolsas/${bag.id}`}>
          <FlaskConical size={15} /> {t('home.seeEvolution')}
        </Link>
        <Button size="sm" variant="ghost" onClick={() => setEditingWeight(!editingWeight)}><Scale size={15} /> {t('home.adjustGrams')}</Button>
        <Button size="sm" variant="ghost" onClick={() => void update({ status: 'finished' })}>{t('home.finishCoffee')}</Button>
      </div>
    </Card>
  )
}
