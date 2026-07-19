import { ArrowLeft, BadgeCheck, Bookmark, Coffee as CoffeeIcon, ExternalLink, EyeOff, MapPin, Pencil, ShoppingBag } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import type { CafeLog } from '@/types'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { SensoryBars } from '@/components/coffee/SensoryBars'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useLanguage } from '@/lib/i18n'
import { aggregateCommunity } from '@/lib/sensory'
import { formatRoastMonth } from '@/lib/utils'
import { safePurchaseUrl } from '@/lib/validation'
import { getCoffee, listLogs, saveCoffee } from '@/services/data'

export function CoffeePage() {
  const { coffeeId = '' } = useParams(), { user } = useAuth()
  const { t, language } = useLanguage()
  const { data: coffee, isLoading } = useQuery({ queryKey: ['coffee', coffeeId], queryFn: () => getCoffee(coffeeId) })
  const { data: logs = [] } = useQuery({ queryKey: ['logs', 'coffee', coffeeId], queryFn: () => listLogs(coffeeId), enabled: !!coffeeId })
  const stats = aggregateCommunity(logs)
  if (isLoading) return <Page narrow><div className="h-96 animate-pulse rounded-2xl bg-espresso/10" /></Page>
  if (!coffee) return (
    <Page narrow>
      <Card className="p-10 text-center">
        <h1 className="font-display text-3xl">{t('coffee.notFound')}</h1>
        <Link className="mt-4 inline-block text-caramel" to="/explorar">{t('coffee.backToCatalog')}</Link>
      </Card>
    </Page>
  )
  const purchaseUrl = safePurchaseUrl(coffee.purchaseUrl)
  return (
    <Page>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/explorar" className="inline-flex items-center gap-2 text-sm text-soft hover:text-caramel">
          <ArrowLeft size={16} /> {t('coffee.backToCatalog')}
        </Link>
        {user?.uid === coffee.createdByUid && (
          <Link to={`/cafes/${coffee.id}/editar`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <Pencil size={15} /> {t('coffee.editMyEntry')}
          </Link>
        )}
      </div>
      <div className="grid gap-8 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          <div className="relative min-h-80 overflow-hidden rounded-[24px] bg-gradient-to-br from-leaf to-espresso p-8 text-white">
            {coffee.imageDataUrl ? (
              <>
                <img src={coffee.imageDataUrl} alt={`${coffee.name}`} loading="eager" decoding="async" fetchPriority="high" width="960" height="640" className={`absolute inset-0 h-full w-full ${coffee.imageVariant === 'processed' ? 'object-contain p-8' : 'object-cover'}`} />
                <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/45 to-espresso/15" />
              </>
            ) : (
              <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full border-[36px] border-white/10" />
            )}
            <p className="relative z-10 flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em]">
              <MapPin size={14} /> {t('coffee.origin')} {coffee.country} · {coffee.process}
            </p>
            <div className="absolute bottom-8 left-8 right-8 z-10">
              <p className="text-white/75">
                {coffee.roasterName}
                {coffee.roastedInCountry ? ` · ${t('coffee.roastedIn')} ${coffee.roastedInCountry}` : ''}
                {coffee.roastMonth ? ` · ${formatRoastMonth(coffee.roastMonth)}` : ''}
              </p>
              <h1 className="mt-2 font-display text-5xl font-semibold">{coffee.name}</h1>
              <div className="mt-4 flex flex-wrap gap-2">
                {coffee.roasterFlavorNotes.map((note) => <span key={note} className="rounded-full bg-white/15 px-3 py-1 text-xs backdrop-blur">{note}</span>)}
              </div>
            </div>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <Card className="p-6">
              <p className="text-xs font-bold uppercase tracking-widest text-caramel">{t('coffee.declaredProfile')}</p>
              <h2 className="mt-2 font-display text-2xl text-espresso">{t('coffee.roasterInfo')}</h2>
              <p className="mt-4 leading-7 text-soft">{coffee.description}</p>
              <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                <div><dt className="text-soft">{t('coffee.variety')}</dt><dd>{coffee.varieties.join(', ') || t('coffee.notInformedF')}</dd></div>
                <div><dt className="text-soft">{t('coffee.roastLevel')}</dt><dd>{coffee.roastLevel}</dd></div>
                <div>
                  <dt className="text-soft">{t('coffee.altitude')}</dt>
                  <dd>{coffee.altitudeMin && coffee.altitudeMax ? `${coffee.altitudeMin}–${coffee.altitudeMax} msnm` : t('coffee.notInformedF')}</dd>
                </div>
                <div>
                  <dt className="text-soft">{t('coffee.availability')}</dt>
                  <dd>{coffee.availabilityStatus === 'available' ? t('coffee.available') : t('coffee.seasonal')}</dd>
                </div>
              </dl>
            </Card>
            <Card className="p-6">
              <p className="text-xs font-bold uppercase tracking-widest text-leaf">{t('coffee.traceability')}</p>
              <h2 className="mt-2 flex items-center gap-2 font-display text-2xl text-espresso">
                {t('coffee.entry')} {coffee.verificationStatus === 'verified' && <BadgeCheck className="text-leaf" />}
              </h2>
              <dl className="mt-5 grid gap-4 text-sm">
                <div><dt className="text-soft">{t('coffee.originCountry')}</dt><dd>{coffee.country}</dd></div>
                <div><dt className="text-soft">{t('coffee.roastCountry')}</dt><dd>{coffee.roastedInCountry || t('coffee.notInformed')}</dd></div>
                <div><dt className="text-soft">{t('coffee.roastMonth')}</dt><dd>{formatRoastMonth(coffee.roastMonth) || t('coffee.notInformed')}</dd></div>
                <div><dt className="text-soft">{t('coffee.originRegion')}</dt><dd>{coffee.originRegion || t('coffee.notInformedF')}</dd></div>
                <div><dt className="text-soft">{t('coffee.farm')}</dt><dd>{coffee.farm || coffee.producer || t('coffee.notInformed')}</dd></div>
                <div><dt className="text-soft">{t('coffee.harvest')}</dt><dd>{coffee.harvestYear || t('coffee.notInformedF')}</dd></div>
              </dl>
            </Card>
          </div>
        </div>
        <aside className="space-y-5">
          {purchaseUrl && (
            <Card className="border-caramel/20 bg-caramel/[.06] p-6">
              <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.18em] text-caramel">
                <ShoppingBag size={15} /> {t('coffee.purchaseShared')}
              </p>
              <h2 className="mt-3 font-display text-2xl text-espresso">{t('coffee.wantToTry')}</h2>
              <a className={`${buttonVariants({ variant: 'accent' })} mt-4 w-full`} href={purchaseUrl} target="_blank" rel="noopener noreferrer">
                {t('coffee.whereIBought')} <ExternalLink size={16} />
              </a>
              <p className="mt-3 text-xs leading-5 text-soft">{t('coffee.purchaseDisclaimer')}</p>
            </Card>
          )}
          <Card className="p-6">
            <div className="flex items-start">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-caramel">{t('coffee.collectiveFootprint')}</p>
                <p className="mt-3 font-display text-4xl font-bold text-espresso">
                  {stats.preparations ? stats.rating : '—'}{' '}
                  {stats.preparations > 0 && <span className="text-caramel">★</span>}
                </p>
                <p className="mt-1 text-xs text-soft">{stats.preparations} {t('coffee.preps')} · {stats.users} {t('coffee.people')}</p>
              </div>
              {stats.preparations > 0 && (
                <span className="ml-auto rounded-full bg-leaf/10 px-3 py-1.5 text-xs font-bold text-leaf">{stats.repurchase}% {t('coffee.repurchase')}</span>
              )}
            </div>
            {stats.preparations > 0 ? (
              <>
                <div className="mt-5 flex items-center justify-between rounded-xl bg-cream p-4">
                  <span className="text-sm font-bold">{stats.confidence.label}</span>
                  <span className="text-xs text-soft">{stats.confidence.score}/100</span>
                </div>
                <div className="mt-7"><SensoryBars values={stats.sensory} /></div>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  {Object.entries(stats.consensus).map(([key, value]) => (
                    <div className="rounded-xl border border-espresso/10 p-3" key={key}>
                      <span className="block text-xs capitalize text-soft">{key}</span>
                      <strong className="text-sm">{t('coffee.consensus')} {value.level.toLowerCase()}</strong>
                      <span className="block text-[11px] text-soft">{t('coffee.dispersion')} {value.dispersion}</span>
                    </div>
                  ))}
                </div>
                {!stats.reliable && (
                  <p className="mt-6 rounded-xl bg-caramel/10 p-4 text-sm leading-6 text-soft">{t('coffee.insufficientSample')}</p>
                )}
                {stats.polarization && (
                  <div className="mt-5 rounded-xl bg-fruit/10 p-4">
                    <strong className="text-fruit">{t('coffee.polarizingCoffee')}</strong>
                    <p className="mt-1 text-sm text-soft">
                      {t('coffee.polarizingDesc').replace('{high}', String(stats.polarization.high)).replace('{low}', String(stats.polarization.low))}
                    </p>
                  </div>
                )}
                <div className="mt-5">
                  <p className="text-xs font-bold text-soft">{t('coffee.mostFreqDesc')}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {stats.descriptors.map(({ value, count }) => (
                      <span className="rounded-full bg-cream px-3 py-1 text-xs" key={value}>{value} · {count}</span>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="mt-7 rounded-2xl border border-dashed border-espresso/15 p-5 text-sm leading-6 text-soft">
                {t('coffee.noCommunityExperience')}
              </div>
            )}
          </Card>
          {user && (
            <Card className="border-leaf/20 bg-leaf/5 p-6 animate-fade-in">
              <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-leaf">
                {language === 'es' ? 'Tu valoración de este café' : 'Your coffee rating'}
              </p>

              <div className="mt-3 flex items-end gap-3">
                <h3 className="font-display text-3xl font-bold text-espresso dark:text-warm">
                  {(() => {
                    const personalLogs = logs.filter((log) => log.userId === user.uid)
                    const ratedCoffeeLogs = personalLogs.filter((log) => typeof log.coffeeRating === 'number' && log.coffeeRating !== null)
                    const personalCoffeeRating = ratedCoffeeLogs.length
                      ? Number((ratedCoffeeLogs.reduce((acc, curr) => acc + (curr.coffeeRating ?? 0), 0) / ratedCoffeeLogs.length).toFixed(1))
                      : null
                    return personalCoffeeRating !== null ? `${personalCoffeeRating}/5` : '—'
                  })()}{' '}
                  {(() => {
                    const personalLogs = logs.filter((log) => log.userId === user.uid)
                    const ratedCoffeeLogs = personalLogs.filter((log) => typeof log.coffeeRating === 'number' && log.coffeeRating !== null)
                    return ratedCoffeeLogs.length > 0 ? <span className="text-caramel">★</span> : null
                  })()}
                </h3>
                {(() => {
                  const personalLogs = logs.filter((log) => log.userId === user.uid)
                  const ratedCoffeeLogs = personalLogs.filter((log) => typeof log.coffeeRating === 'number' && log.coffeeRating !== null)
                  return ratedCoffeeLogs.length === 0 ? (
                    <span className="text-xs text-soft mb-1">
                      {language === 'es' ? 'Sin valorar' : 'Not rated'}
                    </span>
                  ) : null
                })()}
              </div>

              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-soft">{language === 'es' ? 'Total de preparaciones' : 'Total brews'}</span>
                  <span className="font-bold">{logs.filter((log) => log.userId === user.uid).length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-soft">{language === 'es' ? 'Último registro' : 'Last brew'}</span>
                  <span className="font-bold">
                    {(() => {
                      const personalLogs = logs.filter((log) => log.userId === user.uid)
                      const getDateMs = (val: any) => {
                        if (!val) return 0
                        if (typeof val === 'string') return new Date(val).getTime()
                        if (val instanceof Date) return val.getTime()
                        if (val && typeof val.seconds === 'number') return val.seconds * 1000
                        if (val && typeof val.toDate === 'function') return val.toDate().getTime()
                        return new Date(val).getTime()
                      }
                      const lastBrewLog = personalLogs.reduce<CafeLog | null>((latest, curr) => {
                        if (!latest) return curr
                        const latestDate = getDateMs(latest.createdAt)
                        const currDate = getDateMs(curr.createdAt)
                        return currDate > latestDate ? curr : latest
                      }, null)
                      return lastBrewLog?.createdAt ? new Date(getDateMs(lastBrewLog.createdAt)).toLocaleDateString() : '—'
                    })()}
                  </span>
                </div>
                {(() => {
                  const personalLogs = logs.filter((log) => log.userId === user.uid)
                  const bestCupLog = personalLogs.reduce<CafeLog | null>((best, curr) => {
                    if (!best) return curr
                    return curr.overallRating > best.overallRating ? curr : best
                  }, null)
                  if (!bestCupLog) return null
                  return (
                    <div className="border-t border-caramel/10 pt-2 mt-2">
                      <span className="block text-xs font-bold text-caramel uppercase tracking-wider mb-1">
                        {language === 'es' ? 'Mejor taza' : 'Best cup'}
                      </span>
                      <div className="flex justify-between items-start gap-3">
                        <span className="text-soft">{bestCupLog.method}</span>
                        <span className="font-bold text-right">
                          {bestCupLog.overallRating.toFixed(1)}/5 <span className="text-caramel">★</span>
                        </span>
                      </div>
                      {bestCupLog.recipeText && (
                        <p className="mt-1 text-xs text-soft italic line-clamp-2">
                          {bestCupLog.recipeText}
                        </p>
                      )}
                    </div>
                  )
                })()}
              </div>
            </Card>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" disabled={!user} onClick={() => user && void saveCoffee(user.uid, coffee.id)}>
              <Bookmark size={17} /> {t('coffee.saveEntry')}
            </Button>
            <Link to={user ? `/mis-cafes?coffee=${coffee.id}` : '/login'} className={buttonVariants({ variant: 'accent' })}>
              <CoffeeIcon size={17} /> {t('coffee.addToMyCoffees')}
            </Link>
            <Link to={user ? `/mis-cafes?coffee=${coffee.id}&next=registrar&blind=1` : '/login'} className={`${buttonVariants({ variant: 'outline' })} col-span-2`}>
              <EyeOff size={17} /> {t('coffee.blindTaste')}
            </Link>
          </div>
          <Card className="p-5 text-sm text-soft">
            <strong className="text-espresso">{t('coffee.howWeCalculate')}</strong>
            <p className="mt-2">{t('coffee.howWeCalculateDesc')}</p>
            <Link className="mt-3 inline-block font-bold text-caramel" to="/metodologia">{t('coffee.seeMethodology')}</Link>
          </Card>
        </aside>
      </div>
    </Page>
  )
}
