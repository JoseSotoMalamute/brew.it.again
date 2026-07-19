/* eslint-disable react-hooks/set-state-in-effect -- Firestore/local recovery can replace the loaded session once. */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Beaker, Check, Coffee, RefreshCw, Scale, Timer, TriangleAlert } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Page } from '@/components/layout/Page'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useLanguage } from '@/lib/i18n'
import {
  appendBrewSessionEvent,
  compareBrewPrints,
  completeBrewSession,
  generateBrewPrint,
  makeBrewSessionEvent,
  type BrewSession,
} from '@/features/brewprint'
import { BrewCurveChart } from '@/features/brewprint/components/BrewCurveChart'
import {
  findPreviousComparableSession,
  getBrewSession,
  persistBrewSession,
} from '@/features/brewprint/services/brewSessionRepository'
import { getLocalBrewSession } from '@/features/brewprint/services/localSessionStore'

const formatTime = (seconds?: number) =>
  seconds === undefined
    ? '—'
    : `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.round(seconds % 60)).padStart(2, '0')}`
const signed = (value?: number, unit = 's') =>
  value === undefined ? '—' : `${value > 0 ? '+' : ''}${value} ${unit}`

export function BrewPrintPage() {
  const { sessionId = '' } = useParams(),
    [params] = useSearchParams(),
    [session, setSession] = useState<BrewSession | null>(null)
  const client = useQueryClient()
  const { t, language } = useLanguage()
  const { data: loaded, isLoading } = useQuery({
    queryKey: ['brew-session-result', sessionId],
    queryFn: () => getBrewSession(sessionId),
  })
  useEffect(() => {
    if (loaded) setSession(loaded)
  }, [loaded])
  useEffect(() => {
    if (!session || params.get('finalize') !== '1' || ['completed', 'aborted'].includes(session.status))
      return
    let current = completeBrewSession(session, session.accumulatedElapsedMs)
    current = appendBrewSessionEvent(
      current,
      makeBrewSessionEvent('manual_correction', current.accumulatedElapsedMs, {
        note: 'Sesión finalizada manualmente durante la recuperación.',
      }),
    )
    setSession(current)
    void persistBrewSession(current).then(() => client.invalidateQueries({ queryKey: ['active-bags'] }))
  }, [client, params, session])
  const { data: previous } = useQuery({
    queryKey: ['previous-brew-session', session?.id],
    queryFn: () => findPreviousComparableSession(session!),
    enabled: !!session && session.status === 'completed',
  })
  const { data: localRecord } = useQuery({
    queryKey: ['brew-session-local-state', sessionId],
    queryFn: () => getLocalBrewSession(sessionId),
  })
  const brewPrint = useMemo(() => (session ? generateBrewPrint(session) : null), [session])
  const previousPrint = useMemo(() => (previous ? generateBrewPrint(previous) : null), [previous])

  const eventLabel = (type: string) => {
    const key = `brewprint.ev_${type}` as Parameters<typeof t>[0]
    try {
      const label = t(key)
      return label !== key ? label : type
    } catch {
      return type
    }
  }

  const statusLabel = (status: string) => {
    const map: Record<string, string> = {
      on_target: t('brewprint.onTarget'),
      early: t('brewprint.early'),
      late: t('brewprint.late'),
      under_target: t('brewprint.underTarget'),
      over_target: t('brewprint.overTarget'),
      missing: t('brewprint.missing'),
      not_measured: t('brewprint.notMeasured'),
    }
    return map[status] ?? status
  }

  if (isLoading || !session || !brewPrint)
    return (
      <Page narrow>
        <div className="h-96 animate-pulse rounded-2xl bg-espresso/10" />
      </Page>
    )
  const legacyId = session.recipeVersionId.startsWith('legacy-cafelog-')
    ? session.recipeVersionId.replace('legacy-cafelog-', '')
    : null
  const preflightHref = legacyId ? `/preparar/${legacyId}` : `/preparar/receta/${session.recipeVersionId}`
  const registerHref = `/registrar?brewSession=${session.id}${session.activeBagId ? `&bag=${session.activeBagId}` : ''}${legacyId ? `&parent=${legacyId}` : ''}`
  const differences = comparisonMessages(brewPrint, previousPrint, t, language)

  return (
    <Page
      eyebrow="BrewPrint"
      title={session.status === 'aborted' ? t('brewprint.aborted') : t('brewprint.title')}
      description={t('brewprint.description')}
    >
      {localRecord?.pendingSync && (
        <Card className="mb-6 border-caramel/20 bg-caramel/5 p-4 text-sm font-bold text-espresso">
          {t('brewprint.savedLocally')}
        </Card>
      )}
      {session.status === 'aborted' && (
        <Card className="mb-6 border-fruit/20 bg-fruit/5 p-5">
          <p className="flex items-center gap-2 font-bold text-fruit">
            <TriangleAlert /> {t('brewprint.sessionAborted')}
          </p>
          <p className="mt-1 text-sm text-soft">{t('brewprint.sessionAbortedDesc')}</p>
        </Card>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <div className="space-y-6">
          <Card className="p-5 md:p-7">
            <div className="flex flex-wrap items-start gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-caramel">
                  {session.protocolSnapshot.method}
                </p>
                <h2 className="mt-1 font-display text-3xl">{session.protocolSnapshot.title}</h2>
              </div>
              <span className="ml-auto rounded-full bg-leaf/10 px-3 py-1 text-xs font-bold text-leaf">
                {session.mode === 'timer_only' ? t('brewprint.timerOnly') : t('brewprint.manualCheckpoints')}
              </span>
            </div>
            <div className="mt-6">
              <BrewCurveChart
                target={brewPrint.targetCurve}
                observed={brewPrint.observedCurve}
                events={session.events}
              />
            </div>
          </Card>
          <Card className="p-5 md:p-7">
            <h2 className="font-display text-2xl">{t('brewprint.stepComparison')}</h2>
            <div className="mt-4 grid gap-3">
              {brewPrint.stepComparisons.map((step) => (
                <div key={step.stepId} className="rounded-2xl bg-cream p-4">
                  <div className="flex items-center gap-2">
                    <strong>
                      {step.stepOrder}. {step.title}
                    </strong>
                    <span className="ml-auto rounded-full bg-white px-2 py-1 text-[11px] font-bold">
                      {statusLabel(step.status)}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                    <Metric
                      label={t('brewprint.targetStart')}
                      value={`${formatTime(step.targetStartSeconds)} / ${formatTime(step.actualStartSeconds)}`}
                    />
                    <Metric label={t('brewprint.startDiff')} value={signed(step.startErrorSeconds)} />
                    <Metric
                      label={t('brewprint.targetDuration')}
                      value={`${formatTime(step.targetDurationSeconds)} / ${formatTime(step.actualDurationSeconds)}`}
                    />
                    {step.targetEndMassGrams !== undefined && (
                      <>
                        <Metric
                          label={t('brewprint.targetMass')}
                          value={`${step.targetEndMassGrams} g / ${step.actualEndMassGrams === undefined ? '—' : `${step.actualEndMassGrams} g`}`}
                        />
                        <Metric label={t('brewprint.massDiff')} value={signed(step.massErrorGrams, 'g')} />
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5 md:p-7">
            <h2 className="font-display text-2xl">{t('brewprint.loggedEvents')}</h2>
            <ol className="mt-4 grid gap-2">
              {session.events.map((event) => (
                <li
                  className="flex items-center gap-3 rounded-xl border border-espresso/10 px-3 py-2 text-sm"
                  key={event.id}
                >
                  <time className="font-mono font-bold">{formatTime(event.elapsedMs / 1000)}</time>
                  <span>{eventLabel(event.type)}</span>
                  {event.actualMassGrams !== undefined && (
                    <span className="ml-auto font-bold">{event.actualMassGrams} g</span>
                  )}
                </li>
              ))}
            </ol>
          </Card>
        </div>
        <aside className="space-y-6">
          <Card className="p-5">
            <h2 className="font-display text-2xl">{t('brewprint.summary')}</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Summary
                icon={Timer}
                label={t('brewprint.totalTime')}
                value={formatTime(brewPrint.actualDurationSeconds)}
              />
              <Summary
                icon={Check}
                label={t('brewprint.temporalAdherence')}
                value={
                  brewPrint.temporalMetrics.temporalAdherencePercent === undefined
                    ? '—'
                    : `${brewPrint.temporalMetrics.temporalAdherencePercent} %`
                }
              />
              {brewPrint.massMetrics && (
                <Summary
                  icon={Scale}
                  label={t('brewprint.massAdherence')}
                  value={
                    brewPrint.massMetrics.massAdherencePercent === undefined
                      ? '—'
                      : `${brewPrint.massMetrics.massAdherencePercent} %`
                  }
                />
              )}
              <Summary
                icon={Beaker}
                label={t('brewprint.completedStages')}
                value={`${brewPrint.temporalMetrics.completedSteps}/${brewPrint.temporalMetrics.expectedSteps}`}
              />
            </div>
            <details className="mt-4 rounded-xl border border-espresso/10 p-4">
              <summary className="cursor-pointer text-sm font-bold">{t('brewprint.howCalculated')}</summary>
              <p className="mt-3 text-xs leading-5 text-soft">
                {t('brewprint.howCalculatedDesc')} {language === 'es' ? 'Método' : 'Method'}{' '}
                {brewPrint.analysisMethodVersion}.
              </p>
            </details>
          </Card>
          {brewPrint.drawdownMetrics && (
            <Card className="p-5">
              <h2 className="font-display text-2xl">{t('brewprint.drawdown')}</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <Metric
                  label={t('brewprint.targetStart')}
                  value={`${formatTime(brewPrint.drawdownMetrics.targetStartSeconds)} / ${formatTime(brewPrint.drawdownMetrics.actualStartSeconds)}`}
                />
                <Metric
                  label={t('brewprint.targetDuration')}
                  value={`${formatTime(brewPrint.drawdownMetrics.targetDurationSeconds)} / ${formatTime(brewPrint.drawdownMetrics.actualDurationSeconds)}`}
                />
              </div>
              {brewPrint.drawdownMetrics.durationErrorSeconds !== undefined && (
                <p className="mt-3 text-sm text-soft">
                  {t('brewprint.drawdownWas')} {Math.abs(brewPrint.drawdownMetrics.durationErrorSeconds)}{' '}
                  {t('brewprint.seconds')}{' '}
                  {brewPrint.drawdownMetrics.durationErrorSeconds > 0
                    ? t('brewprint.longer')
                    : t('brewprint.shorter')}{' '}
                  {language === 'es' ? 'que el objetivo.' : 'than the target.'}
                </p>
              )}
            </Card>
          )}
          {brewPrint.flowMetrics && (
            <Card className="p-5">
              <h2 className="font-display text-2xl">{t('brewprint.flowBetweenCheckpoints')}</h2>
              <div className="mt-3 grid gap-2">
                {brewPrint.flowMetrics.segments.map((segment) => (
                  <p
                    className="rounded-xl bg-cream p-3 text-sm"
                    key={`${segment.fromElapsedMs}-${segment.toElapsedMs}`}
                  >
                    {t('brewprint.estimatedAverageFlow')} {formatTime(segment.fromElapsedMs / 1000)}{' '}
                    {t('brewprint.and')} {formatTime(segment.toElapsedMs / 1000)}:{' '}
                    <strong>
                      {segment.averageFlowGramsPerSecond.toLocaleString(
                        language === 'es' ? 'es-CL' : 'en-US',
                      )}{' '}
                      g/s
                    </strong>
                    .
                  </p>
                ))}
              </div>
            </Card>
          )}
          <Card className="p-5">
            <h2 className="font-display text-2xl">{t('brewprint.previousAttempt')}</h2>
            {previousPrint ? (
              <>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <Metric
                    label={t('brewprint.previous')}
                    value={formatTime(previousPrint.actualDurationSeconds)}
                  />
                  <Metric
                    label={t('brewprint.current')}
                    value={formatTime(brewPrint.actualDurationSeconds)}
                  />
                </div>
                <ul className="mt-4 grid gap-2 text-sm text-soft">
                  {differences.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-3 text-sm text-soft">{t('brewprint.previousRef')}</p>
            )}
          </Card>
          <Card className="p-5">
            <h2 className="font-display text-2xl">{t('brewprint.sourceAndLimitations')}</h2>
            <p className="mt-3 text-sm font-bold">
              {session.measurementSource === 'timer_only'
                ? t('brewprint.timerSource')
                : t('brewprint.scaleSource')}
            </p>
            <ul className="mt-3 grid gap-2 text-sm text-soft">
              {brewPrint.limitations.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </Card>
          {session.status === 'completed' && (
            <Link
              className={`${buttonVariants({ variant: 'accent' })} min-h-14 w-full text-base`}
              to={registerHref}
            >
              <Coffee /> {t('brewprint.howDidItTaste')}
            </Link>
          )}
          <div className="grid gap-2">
            <Link className={buttonVariants({ variant: 'outline' })} to={preflightHref}>
              <RefreshCw /> {t('brewprint.repeatRecipe')}
            </Link>
            {legacyId && (
              <Link
                className={buttonVariants({ variant: 'outline' })}
                to={`/registrar?parent=${legacyId}${session.activeBagId ? `&bag=${session.activeBagId}` : ''}`}
              >
                {t('brewprint.createVariant')} <ArrowRight />
              </Link>
            )}
          </div>
        </aside>
      </div>
    </Page>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white p-3">
      <span className="block text-soft">{label}</span>
      <strong className="mt-1 block">{value}</strong>
    </div>
  )
}
function Summary({ icon: Icon, label, value }: { icon: typeof Timer; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-cream p-3">
      <Icon size={17} className="text-caramel" />
      <strong className="mt-2 block text-lg">{value}</strong>
      <span className="text-xs text-soft">{label}</span>
    </div>
  )
}

function comparisonMessages(
  current: ReturnType<typeof generateBrewPrint>,
  previous: ReturnType<typeof generateBrewPrint> | null | undefined,
  t: (key: string) => string,
  language: string,
): string[] {
  if (!previous) return []
  const comparison = compareBrewPrints(current, previous)
  const messages: string[] = []
  if (comparison.totalDurationDeltaSeconds !== undefined) {
    const delta = comparison.totalDurationDeltaSeconds
    const dir =
      delta <= 0 ? (language === 'es' ? 'más corto' : 'shorter') : language === 'es' ? 'más largo' : 'longer'
    messages.push(
      `${language === 'es' ? 'El tiempo total fue' : 'Total time was'} ${Math.abs(delta)} s ${dir}.`,
    )
  }
  if (comparison.temporalAdherenceDeltaPoints !== undefined) {
    const delta = comparison.temporalAdherenceDeltaPoints
    const dir =
      delta >= 0 ? (language === 'es' ? 'mejoró' : 'improved') : language === 'es' ? 'bajó' : 'dropped'
    messages.push(
      `${language === 'es' ? 'La adherencia temporal' : 'Temporal adherence'} ${dir} ${Math.abs(delta)} ${language === 'es' ? 'puntos.' : 'points.'}`,
    )
  }
  if (comparison.finalMassAbsoluteErrorDeltaGrams !== undefined) {
    messages.push(
      comparison.finalMassAbsoluteErrorDeltaGrams <= 0
        ? language === 'es'
          ? 'La masa final quedó más cerca del objetivo.'
          : 'Final mass was closer to target.'
        : language === 'es'
          ? 'La masa final quedó menos cerca del objetivo.'
          : 'Final mass was farther from target.',
    )
  }
  if (comparison.drawdownDurationDeltaSeconds !== undefined) {
    const delta = comparison.drawdownDurationDeltaSeconds
    const dir =
      delta <= 0 ? (language === 'es' ? 'más corto' : 'shorter') : language === 'es' ? 'más largo' : 'longer'
    messages.push(
      `${language === 'es' ? 'El drawdown fue' : 'The drawdown was'} ${Math.abs(delta)} s ${dir}.`,
    )
  }
  return messages
}
