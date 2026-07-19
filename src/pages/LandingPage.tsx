import { ArrowRight, BookOpen, Coffee, Compass, Sparkles } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CoffeeCard } from '@/components/coffee/CoffeeCard'
import { InstallAppButton } from '@/components/pwa/InstallAppButton'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { useLanguage } from '@/lib/i18n'

const LogCard = lazy(() => import('@/components/cafelog/LogCard').then((module) => ({ default: module.LogCard })))

function useNearViewport<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [ready, setReady] = useState(() => typeof window === 'undefined' || !('IntersectionObserver' in window))

  useEffect(() => {
    const element = ref.current
    if (!element || ready) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setReady(true)
        observer.disconnect()
      },
      { rootMargin: '300px 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ready])

  return [ref, ready] as const
}

export function LandingPage() {
  const { t, language } = useLanguage()
  const [catalogRef, catalogReady] = useNearViewport<HTMLElement>()
  const [communityRef, communityReady] = useNearViewport<HTMLElement>()
  const {
    data: coffees = [],
    isLoading: loadingCoffees,
    isError: coffeesError,
  } = useQuery({
    queryKey: ['coffees', 'featured'],
    queryFn: async () => (await import('@/services/data')).listFeaturedCoffees(),
    enabled: catalogReady,
  })

  const {
    data: logs = [],
    isLoading: loadingLogs,
    isError: logsError,
  } = useQuery({
    queryKey: ['logs', 'recent', 'landing'],
    queryFn: async () => (await import('@/services/data')).listRecentLogs(),
    enabled: communityReady,
  })

  const features = [
    {
      icon: Compass,
      number: '01',
      title: t('landing.feature1Title'),
      copy: t('landing.feature1Desc'),
    },
    {
      icon: BookOpen,
      number: '02',
      title: t('landing.feature2Title'),
      copy: t('landing.feature2Desc'),
    },
    {
      icon: Sparkles,
      number: '03',
      title: t('landing.feature3Title'),
      copy: t('landing.feature3Desc'),
    },
  ]

  return (
    <>
      <section className="relative overflow-hidden px-4 pb-16 pt-12 md:px-8 md:pb-24 md:pt-20">
        <div className="pointer-events-none absolute left-1/2 top-[-18rem] h-[42rem] w-[42rem] rounded-full border-[1px] border-caramel/10 bg-caramel/[.035] blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.04fr_.96fr] lg:gap-16 landing-grid">
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-leaf/15 dark:border-leaf/30 bg-mint/70 dark:bg-leaf/10 px-3 py-2 text-[11px] font-extrabold uppercase tracking-[.15em] text-leaf dark:text-[#8AC294]">
              <span className="h-1.5 w-1.5 rounded-full bg-caramel" /> {t('landing.eyebrow')}
            </p>
            <h1 className="mt-7 max-w-3xl font-display text-[clamp(3.25rem,7.4vw,6.6rem)] font-extrabold leading-[.92] text-espresso dark:text-warm select-none">
              {language === 'brewpp' ? (
                <span className="flex flex-col gap-1 tracking-tight">
                  <span className="block">brew();</span>
                  <span className="text-leaf block overflow-wrap-anywhere whitespace-normal">
                    compare_and_
                    <br />
                    perfect();
                  </span>
                </span>
              ) : (
                <>
                  {t('landing.titlePart1')}<span className="text-leaf">{t('landing.titlePart2')}</span>
                </>
              )}
            </h1>

            <div className="code-block mt-7 font-mono text-sm sm:text-base border border-cream dark:border-white/10 bg-warm/80 dark:bg-white/5 rounded-2xl p-5 pl-7 max-w-md shadow-sm">
              <div className="text-soft">while not perfect:</div>
              <div className="pl-6 text-caramel font-semibold">brew.it.again();</div>
            </div>

            <p className="mt-7 max-w-xl text-base leading-8 text-soft md:text-lg">
              {t('landing.subtitle')}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login" className={buttonVariants({ variant: 'accent' })}>
                {t('landing.ctaStart')} <ArrowRight size={17} />
              </Link>
              <Link to="/explorar" className={buttonVariants({ variant: 'outline' })}>
                {t('landing.ctaExplore')}
              </Link>
              <InstallAppButton label={language === 'es' ? 'Instalar app' : 'Install app'} />
            </div>
            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-xs font-semibold text-soft">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-leaf" /> {t('landing.tagline1')}
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-caramel" /> {t('landing.tagline2')}
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-fruit" /> {t('landing.tagline3')}
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -left-5 top-12 h-28 w-28 rounded-[32px] bg-leaf/10 blur-xl" />
            <Card className="relative overflow-hidden border-[#E7E4DC] dark:border-white/10 bg-white dark:bg-[#1A1A18] p-5 shadow-card md:p-7 rounded-[24px]">

              {/* Reticle grid and minimal cup drawing */}
              <div className="relative my-6 flex justify-center items-center h-44">
                <div className="absolute h-40 w-40 rounded-full border border-dashed border-cream dark:border-white/10 opacity-70" />
                <div className="absolute h-28 w-28 rounded-full border border-dotted border-cream dark:border-white/10 opacity-50" />
                <div className="absolute w-48 h-px bg-cream dark:bg-white/10 opacity-60" />
                <div className="absolute h-48 w-px bg-cream dark:bg-white/10 opacity-60" />

                <svg
                  className="relative h-28 w-28 text-espresso dark:text-white"
                  viewBox="0 0 100 100"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {/* Steam */}
                  <path d="M 46,47 C 41,41 49,34 45,26 C 43,21 47,17 45,12" strokeWidth="3" />
                  <path d="M 51,47 C 47,42 54,37 50,30 C 48,26 52,22 50,18" strokeWidth="3" />

                  {/* Plus signs (steam ++ representation) */}
                  {/* First Plus */}
                  <path d="M 56,18 L 64,18" strokeWidth="3" />
                  <path d="M 60,14 L 60,22" strokeWidth="3" />
                  {/* Second Plus */}
                  <path d="M 62,28 L 68,28" strokeWidth="2.5" />
                  <path d="M 65,25 L 65,31" strokeWidth="2.5" />

                  {/* Cup Body */}
                  <path d="M 36,48 C 36,63 43,67 50,67 C 57,67 64,63 64,48 Z" strokeWidth="3.5" />

                  {/* Liquid inside */}
                  <path d="M 38,51 C 44,54 56,54 62,51" strokeWidth="2" />

                  {/* Handle */}
                  <path d="M 64,52 C 72,52 72,62 64,62" strokeWidth="3.5" />

                  {/* Saucer */}
                  <path d="M 30,65 C 28,73 45,75 58,74" strokeWidth="3.5" />

                  {/* Coffee Bean */}
                  <g transform="translate(68, 71) rotate(-30)">
                    <rect x="-6" y="-9" width="12" height="18" rx="6" strokeWidth="3.2" />
                    <path d="M -6,2 C -2,-2 2,6 6,2" strokeWidth="2.2" />
                  </g>
                </svg>
              </div>

              {/* Version info card mockup */}
              <div className="border border-cream dark:border-white/10 bg-warm dark:bg-[#242422] rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-soft">{t('landing.cardTitle')}</p>
                    <h3 className="text-2xl font-mono font-bold text-espresso dark:text-warm mt-1">v2.3.1</h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf/10 px-2.5 py-1 text-[11px] font-bold text-leaf">
                    <span className="h-1.5 w-1.5 rounded-full bg-leaf" /> {t('common.latest')}
                  </span>
                </div>

                <p className="text-xs text-soft mt-1">{t('landing.cardMethod')}</p>

                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-dashed border-cream pt-4 text-center text-[11px]">
                  <div>
                    <span className="block text-[14px] font-mono font-bold text-espresso dark:text-warm">12</span>
                    <span className="text-soft uppercase tracking-tight text-[9px]">{t('landing.cardIterations')}</span>
                  </div>
                  <div>
                    <span className="block text-[14px] font-mono font-bold text-espresso dark:text-warm">+1.32%</span>
                    <span className="text-soft uppercase tracking-tight text-[9px]">{t('landing.cardAdjustment')}</span>
                  </div>
                  <div>
                    <span className="block text-[14px] font-mono font-bold text-espresso dark:text-warm">8.7<span className="text-soft font-sans">/10</span></span>
                    <span className="text-soft uppercase tracking-tight text-[9px]">{t('landing.cardMaxRating')}</span>
                  </div>
                </div>
              </div>

              {/* Action mockup buttons */}
              <div className="mt-5 space-y-3">
                <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-caramel dark:bg-caramel/90 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-caramel/95 dark:hover:bg-caramel">
                  &gt; {t('landing.cardStartBrew')}
                </button>
                <div className="text-center">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-caramel dark:text-[#E2A677] cursor-pointer hover:underline">
                    {t('landing.cardContinue')} &rarr;
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      <section className="border-y border-espresso/[.07] dark:border-white/10 bg-warm/70 dark:bg-white/[.02] px-4 py-16 md:px-8 md:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-9 max-w-2xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-caramel">
              {t('landing.featuresEyebrow')}
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-espresso dark:text-warm md:text-5xl">
              {t('landing.featuresTitle')}
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {features.map(({ icon: Icon, number, title, copy }) => {
              const C = Icon
              return (
                <Card className="reveal group p-7 transition duration-300 hover:-translate-y-1 hover:shadow-card-hover" key={title}>
                  <div className="flex items-center">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-cream to-sage/50 text-caramel transition-transform duration-300 group-hover:scale-110">
                      <C size={20} />
                    </span>
                    <span className="ml-auto text-xs font-extrabold tracking-widest text-espresso/25 dark:text-warm/25">
                      {number}
                    </span>
                  </div>
                  <h3 className="mt-8 text-xl font-extrabold tracking-[-.035em] text-espresso dark:text-warm">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-soft">{copy}</p>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      <section ref={catalogRef} className="px-4 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex items-end">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-caramel">
                {t('landing.catalogEyebrow')}
              </p>
              <h2 className="mt-3 font-display text-4xl font-bold text-espresso dark:text-warm md:text-5xl">
                {t('landing.catalogTitle')}
              </h2>
            </div>
            {coffees.length > 0 && (
              <Link
                to="/explorar"
                className="ml-auto hidden items-center gap-2 text-sm font-bold text-caramel md:flex"
              >
                {language === 'es' ? 'Ver todos' : 'View all'} <ArrowRight size={16} />
              </Link>
            )}
          </div>
          {!catalogReady || loadingCoffees ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
              {Array.from({ length: 4 }, (_, index) => <div key={index} className="min-h-[22rem] animate-pulse rounded-[28px] bg-espresso/[.06]" />)}
            </div>
          ) : coffeesError ? (
            <Card className="p-10 text-center">
              <h3 className="text-xl font-extrabold text-espresso">{t('landing.catalogError')}</h3>
              <p className="mt-2 text-sm text-soft">
                {t('landing.catalogErrorDesc')}
              </p>
            </Card>
          ) : coffees.length ? (
            <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {coffees.map((coffee) => (
                <CoffeeCard key={coffee.id} coffee={coffee} compact />
              ))}
            </div>
          ) : (
            <EmptyState
              title={t('landing.catalogEmptyTitle')}
              description={t('landing.catalogEmptyDesc')}
              actionLabel={language === 'es' ? 'Quiero comenzar' : 'Get started'}
              actionTo="/login"
            />
          )}
        </div>
      </section>

      <section ref={communityRef} className="bg-espresso px-4 py-16 text-white md:px-8 md:py-24">
        <div className="mx-auto max-w-7xl">
          <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-[#d8875e]">
            {t('landing.communityEyebrow')}
          </p>
          <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">{t('landing.communityTitle')}</h2>
          <div className="mt-8">
            {!communityReady || loadingLogs ? (
              <div className="grid gap-5 lg:grid-cols-2" aria-hidden="true">
                {Array.from({ length: 2 }, (_, index) => <div key={index} className="min-h-72 animate-pulse rounded-[28px] bg-white/[.06]" />)}
              </div>
            ) : logsError ? (
              <Card className="border-white/10 bg-white/[.04] p-10 text-center text-white shadow-none">
                <h3 className="text-xl font-extrabold">{t('landing.communityError')}</h3>
                <p className="mt-2 text-sm text-white/60">
                  {t('landing.communityErrorDesc')}
                </p>
              </Card>
            ) : logs.length ? (
              <div className="stagger grid gap-5 lg:grid-cols-2">
                <Suspense fallback={logs.map((log) => <div key={log.id} className="min-h-72 animate-pulse rounded-[28px] bg-white/[.06]" />)}>
                  {logs.map((log) => <LogCard key={log.id} log={log} />)}
                </Suspense>
              </div>
            ) : (
              <EmptyState
                className="border-white/10 bg-white/[.04] text-white shadow-none [&_a]:bg-caramel [&_a:hover]:bg-[#7f391b] [&_h2]:text-white [&_p]:text-white/60"
                eyebrow={language === 'es' ? 'Todavía no hay publicaciones' : 'No publications yet'}
                title={t('landing.communityEmptyTitle')}
                description={t('landing.communityEmptyDesc')}
                actionLabel={t('landing.communityEmptyBtn')}
                actionTo="/login"
              />
            )}
          </div>
        </div>
      </section>

      <section className="px-4 py-20 text-center md:px-8 md:py-28">
        <span className="mx-auto grid h-12 w-12 animate-float place-items-center rounded-2xl bg-caramel/10 dark:bg-caramel/20 text-caramel dark:text-[#E2A677]">
          <Coffee />
        </span>
        <h2 className="mx-auto mt-6 max-w-3xl font-display text-4xl font-bold leading-tight text-espresso dark:text-warm md:text-6xl">
          {t('landing.finalTitle')}
        </h2>
        <p className="mx-auto mt-4 max-w-xl leading-7 text-soft">
          {t('landing.finalDesc')}
        </p>
        <Link to="/login" className={`${buttonVariants({ variant: 'accent' })} mt-8`}>
          {t('landing.finalCta')} <ArrowRight size={16} />
        </Link>
      </section>
    </>
  )
}
