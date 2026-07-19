import { Flame, Sparkles } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { LogCard } from '@/components/cafelog/LogCard'
import { Page } from '@/components/layout/Page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { useAuth } from '@/app/AuthProvider'
import { SocialHubPage } from '@/pages/SocialHubPage'
import { listLogs } from '@/services/data'
import { useLanguage } from '@/lib/i18n'

export function CommunityPage() {
  const { user, profile, loading } = useAuth()
  if (loading) return <Page><div className="h-96 animate-pulse rounded-[22px] bg-espresso/[.06]" /></Page>
  if (user && profile) return <SocialHubPage />
  return <PublicCommunityFeed />
}

function PublicCommunityFeed() {
  const [tab, setTab] = useState<'for-you' | 'recent'>('recent')
  const { t } = useLanguage()
  const { data: logs = [], isLoading, isError } = useQuery({ queryKey: ['logs', 'recent'], queryFn: () => listLogs() })
  const shown = tab === 'for-you' ? [...logs].sort((a, b) => b.overallRating - a.overallRating) : logs

  return (
    <Page
      eyebrow={t('nav.community')}
      title={t('explore.communityTitle')}
      description={t('explore.communityDesc')}
    >
      <div className="mb-7 flex gap-2">
        <Button variant={tab === 'for-you' ? 'default' : 'outline'} onClick={() => setTab('for-you')}>
          <Sparkles size={16} /> {t('explore.bestRated')}
        </Button>
        <Button variant={tab === 'recent' ? 'default' : 'outline'} onClick={() => setTab('recent')}>
          <Flame size={16} /> {t('explore.recent')}
        </Button>
      </div>

      {isError ? (
        <Card className="p-10 text-center">
          <h2 className="text-xl font-extrabold text-espresso dark:text-warm">{t('explore.errorCommunity')}</h2>
          <p className="mt-2 text-sm text-soft">{t('explore.errorCommunityDesc')}</p>
        </Card>
      ) : !isLoading && shown.length === 0 ? (
        <EmptyState
          title={t('explore.emptyCommunityTitle')}
          description={t('explore.emptyCommunityDesc')}
          actionLabel={t('explore.emptyCommunityBtn')}
          actionTo="/login"
        />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-5">
            {isLoading ? (
              <div className="h-96 animate-pulse rounded-[22px] bg-espresso/[.06]" />
            ) : (
              shown.map((log) => <LogCard key={log.id} log={log} />)
            )}
          </div>
          <aside className="sticky top-24 hidden space-y-4 lg:block">
            <Card className="p-5">
              <h2 className="font-extrabold text-espresso dark:text-warm">{t('explore.howItIsSorted')}</h2>
              <p className="mt-2 text-sm leading-6 text-soft">
                {t('explore.sortDesc')}
              </p>
            </Card>
          </aside>
        </div>
      )}
    </Page>
  )
}
