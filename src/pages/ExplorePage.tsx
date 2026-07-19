import { SlidersHorizontal, X } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { CoffeeCard } from '@/components/coffee/CoffeeCard'
import { Page } from '@/components/layout/Page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/field'
import { formatRoastMonth, normalizeText } from '@/lib/utils'
import { listCoffees } from '@/services/data'
import { useLanguage } from '@/lib/i18n'

export function ExplorePage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const { language, t } = useLanguage()
  const { data: coffees = [], isLoading, isError } = useQuery({ queryKey: ['coffees'], queryFn: listCoffees })
  const search = params.get('q') || '', country = params.get('pais') || '', process = params.get('proceso') || ''

  const filtered = useMemo(() => {
    return coffees.filter(
      (coffee) =>
        (!search ||
          normalizeText(
            [
              coffee.name,
              coffee.roasterName,
              coffee.country,
              coffee.roastedInCountry,
              coffee.process,
              coffee.roastMonth,
              formatRoastMonth(coffee.roastMonth),
            ]
              .filter(Boolean)
              .join(' ')
          ).includes(normalizeText(search))) &&
        (!country || coffee.country === country) &&
        (!process || coffee.process === process)
    )
  }, [coffees, search, country, process])

  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const countries = [...new Set(coffees.map((c) => c.country))].sort()
  const processes = [...new Set(coffees.map((c) => c.process))].sort()

  return (
    <Page
      eyebrow={t('explore.catalogTitle')}
      title={t('explore.catalogSub')}
      description={t('explore.catalogDesc')}
    >
      <Card className="mb-8 grid gap-3 p-4 md:grid-cols-[1fr_12rem_12rem_auto]">
        <Input
          aria-label={language === 'es' ? 'Buscar cafés' : 'Search coffees'}
          type="search"
          placeholder={t('explore.searchPlaceholder')}
          value={search}
          onChange={(e) => update('q', e.target.value)}
        />
        <select
          aria-label={language === 'es' ? 'Filtrar por país de origen' : 'Filter by origin country'}
          className="min-h-11 rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-3 text-espresso dark:text-warm"
          value={country}
          onChange={(e) => update('pais', e.target.value)}
        >
          <option value="">{t('explore.allOrigins')}</option>
          {countries.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <select
          aria-label={language === 'es' ? 'Filtrar por proceso' : 'Filter by process'}
          className="min-h-11 rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-3 text-espresso dark:text-warm"
          value={process}
          onChange={(e) => update('proceso', e.target.value)}
        >
          <option value="">{t('explore.allProcesses')}</option>
          {processes.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <Button
          variant="outline"
          size="icon"
          title={t('explore.cleanFilters')}
          onClick={() => setParams({})}
        >
          <X size={18} />
        </Button>
      </Card>

      <div className="mb-5 flex items-center text-sm text-soft">
        <SlidersHorizontal size={16} className="mr-2" />
        {filtered.length} {t('explore.results')}
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-96 animate-pulse rounded-[22px] bg-espresso/[.06]" />
          <div className="h-96 animate-pulse rounded-[22px] bg-espresso/[.06]" />
        </div>
      ) : isError ? (
        <Card className="p-12 text-center">
          <h2 className="text-xl font-extrabold text-espresso dark:text-warm">{t('explore.errorTitle')}</h2>
          <p className="mt-2 text-soft">{t('explore.errorDesc')}</p>
        </Card>
      ) : coffees.length === 0 ? (
        <EmptyState
          title={t('explore.emptyTitle')}
          description={t('explore.emptyDesc')}
          actionLabel={
            user
              ? language === 'es'
                ? 'Añadir el primer café'
                : 'Add the first coffee'
              : language === 'es'
              ? 'Iniciar sesión para añadirlo'
              : 'Sign in to add coffee'
          }
          actionTo={user ? '/mis-cafes?new=1' : '/login'}
        />
      ) : filtered.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((coffee) => (
            <CoffeeCard key={coffee.id} coffee={coffee} />
          ))}
        </div>
      ) : (
        <Card className="p-12 text-center">
          <h2 className="text-xl font-extrabold text-espresso dark:text-warm">{t('explore.noMatches')}</h2>
          <p className="mt-2 text-soft">{t('explore.noMatchesDesc')}</p>
        </Card>
      )}
    </Page>
  )
}
