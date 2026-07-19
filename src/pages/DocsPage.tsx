import { Page } from '@/components/layout/Page'
import { Card } from '@/components/ui/card'
import { useLanguage } from '@/lib/i18n'

export function DocsPage() {
  const { t } = useLanguage()
  return (
    <Page narrow eyebrow={t('methodology.eyebrow')} title={t('methodology.title')}>
      <div className="space-y-4">
        <Card className="p-6">
          <h2 className="font-display text-2xl text-espresso dark:text-warm">{t('methodology.sensoryTitle')}</h2>
          <p className="mt-3 leading-7 text-soft">
            {t('methodology.sensoryDesc')}
          </p>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-2xl text-espresso dark:text-warm">{t('methodology.recommendTitle')}</h2>
          <p className="mt-3 leading-7 text-soft">
            {t('methodology.recommendDesc')}
          </p>
        </Card>
      </div>
    </Page>
  )
}
