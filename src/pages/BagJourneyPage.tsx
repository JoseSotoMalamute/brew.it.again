import { ArrowLeft, Check, FlaskConical, RefreshCw, Scale } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useLanguage } from '@/lib/i18n'
import { compareBrewAttempts, interpretBrewDiff } from '@/analytics'
import { legacyCafeLogToBrewAttempt } from '@/adapters/legacyCafeLogToBrewAttempt'
import { coffeeEditionLabel } from '@/lib/utils'
import { getActiveBag, listBagLogs, setPreferredRecipe } from '@/services/data'

export function BagJourneyPage() {
  const { bagId = '' } = useParams(),
    { user } = useAuth(),
    client = useQueryClient()
  const { t, language } = useLanguage()
  const { data: bag, isLoading } = useQuery({
    queryKey: ['active-bag', bagId],
    queryFn: () => getActiveBag(bagId),
  })
  const { data: logs = [] } = useQuery({
    queryKey: ['bag-logs', bagId],
    queryFn: () => listBagLogs(bagId, user!.uid),
    enabled: !!user,
  })
  if (isLoading)
    return (
      <Page narrow>
        <div className="h-96 animate-pulse rounded-2xl bg-espresso/10" />
      </Page>
    )
  if (!bag)
    return (
      <Page narrow>
        <Card className="p-10 text-center">
          <h1 className="font-display text-3xl">{t('bagJourney.notFound')}</h1>
        </Card>
      </Page>
    )
  const currentBagId = bag.id
  const methods = [...new Set(logs.map((log) => log.method))]
  async function preferred(id: string) {
    if (!user) return
    await setPreferredRecipe(user.uid, currentBagId, id)
    await Promise.all([
      client.invalidateQueries({ queryKey: ['active-bag', currentBagId] }),
      client.invalidateQueries({ queryKey: ['active-bags'] }),
    ])
  }

  const comparabilityLabel = (level: string) => {
    const map: Record<string, string> = {
      high: t('bagJourney.comparabilityHigh'),
      medium: t('bagJourney.comparabilityMedium'),
      low: t('bagJourney.comparabilityLow'),
    }
    return map[level] ?? t('bagJourney.comparabilityNone')
  }

  return (
    <Page
      eyebrow={t('bagJourney.eyebrow')}
      title={coffeeEditionLabel({
        name: bag.coffeeName,
        roasterName: bag.roasterName,
        roastMonth: bag.roastMonth,
      })}
      description={`${t('coffee.origin')} ${bag.country}${bag.roastedInCountry ? ` · ${t('coffee.roastedIn')} ${bag.roastedInCountry}` : ''} · ${bag.process}`}
      action={
        <Link
          className={buttonVariants({ variant: 'accent' })}
          to={logs.length ? `/preparar/${logs.at(-1)!.id}` : `/preparar?bag=${bag.id}`}
        >
          <RefreshCw size={16} /> {t('bagJourney.newBrew')}
        </Link>
      }
    >
      <Link to="/inicio" className="mb-6 inline-flex items-center gap-2 text-sm text-soft hover:text-caramel">
        <ArrowLeft size={16} /> {t('bagJourney.backToHome')}
      </Link>
      <Card className="mb-6 grid gap-4 p-5 sm:grid-cols-3">
        <div>
          <p className="text-xs font-bold text-soft">{t('bagJourney.brews')}</p>
          <p className="mt-1 text-2xl font-extrabold">{logs.length}</p>
        </div>
        <div>
          <p className="text-xs font-bold text-soft">{t('bagJourney.methods')}</p>
          <p className="mt-1 text-2xl font-extrabold">{methods.length ? methods.join(', ') : '—'}</p>
        </div>
        <div>
          <p className="text-xs font-bold text-soft">{t('bagJourney.remainingWeight')}</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold">
            <Scale size={20} />
            {bag.remainingWeightGrams ?? '—'} g
          </p>
        </div>
      </Card>
      {logs.length ? (
        <div className="relative space-y-5 before:absolute before:bottom-8 before:left-6 before:top-8 before:w-px before:bg-caramel/25">
          {logs.map((log, index) => {
            const comparison = index
              ? compareBrewAttempts(
                  legacyCafeLogToBrewAttempt(logs[index - 1]!),
                  legacyCafeLogToBrewAttempt(log),
                )
              : null
            return (
              <Card
                className={`relative ml-12 p-6 ${bag.preferredCafeLogId === log.id ? 'border-leaf/30 bg-leaf/5' : ''}`}
                key={log.id}
              >
                <span className="absolute -left-[3.15rem] top-6 grid h-7 w-7 place-items-center rounded-full bg-caramel text-xs font-bold text-white">
                  {index + 1}
                </span>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[.16em] text-caramel">
                      {t('bagJourney.attempt')} {index + 1} · {String(log.brewedAt)}
                    </p>
                    <h2 className="mt-2 text-xl font-extrabold text-espresso">
                      {log.method}
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      <div>
                        <span className="text-soft mr-1">
                          {language === 'es' ? 'Taza:' : 'Cup:'}
                        </span>
                        <strong className="text-espresso dark:text-warm">
                          {log.overallRating.toFixed(1)} ★
                        </strong>
                      </div>
                      <div>
                        <span className="text-soft mr-1">
                          {language === 'es' ? 'Receta:' : 'Recipe:'}
                        </span>
                        <strong className="text-espresso dark:text-warm">
                          {typeof log.recipeRating === 'number' && log.recipeRating !== null
                            ? `${log.recipeRating.toFixed(1)} ★`
                            : language === 'es' ? 'Sin valorar' : 'Not rated'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-soft mr-1">
                          {language === 'es' ? 'Café:' : 'Coffee:'}
                        </span>
                        <strong className="text-espresso dark:text-warm">
                          {typeof log.coffeeRating === 'number' && log.coffeeRating !== null
                            ? `${log.coffeeRating.toFixed(1)} ★`
                            : language === 'es' ? 'Sin valorar' : 'Not rated'}
                        </strong>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-soft">
                      {log.coffeeDose
                        ? `${log.coffeeDose} g · 1:${log.ratio} · ${log.temperature} °C · ${log.brewTimeSeconds} s`
                        : t('bagJourney.quickLog')}
                      {log.grindSetting ? ` · ${t('bagJourney.grind')} ${log.grindSetting}` : ''}
                    </p>
                  </div>
                  <div className="sm:ml-auto">
                    {bag.preferredCafeLogId === log.id ? (
                      <span className="inline-flex items-center gap-2 rounded-full bg-leaf/10 px-3 py-2 text-xs font-bold text-leaf">
                        <Check size={15} /> {t('bagJourney.preferredRecipe')}
                      </span>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => void preferred(log.id)}>
                        {t('bagJourney.chooseRecipe')}
                      </Button>
                    )}
                  </div>
                </div>
                {comparison && (
                  <div className="mt-5 rounded-xl bg-cream p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-leaf">
                        <FlaskConical size={15} /> {t('bagJourney.whatChanged')}
                      </p>
                      <span className="rounded-full bg-white px-2 py-1 text-[11px] font-bold text-soft">
                        {comparison.comparabilityScore}/100 ·{' '}
                        {comparabilityLabel(comparison.comparabilityLevel)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-soft">{interpretBrewDiff(comparison)}</p>
                    <p className="mt-3 text-xs text-soft">
                      {comparison.modifiedVariables.length} {t('bagJourney.modified')} ·{' '}
                      {comparison.controlledVariables.length} {t('bagJourney.controlled')} ·{' '}
                      {t('bagJourney.method')} {comparison.analysisMethodVersion}
                    </p>
                  </div>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {log.flavorFamilies.map((item) => (
                    <span className="rounded-full bg-fruit/10 px-3 py-1 text-xs text-fruit" key={item}>
                      {item}
                    </span>
                  ))}
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card className="p-10 text-center">
          <h2 className="font-display text-3xl">{t('bagJourney.firstAttemptRef')}</h2>
          <p className="mt-2 text-soft">{t('bagJourney.firstAttemptDesc')}</p>
          <Link className={`${buttonVariants({ variant: 'accent' })} mt-6`} to={`/preparar?bag=${bag.id}`}>
            {t('bagJourney.logBrew')}
          </Link>
        </Card>
      )}
    </Page>
  )
}
