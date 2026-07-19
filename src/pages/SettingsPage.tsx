import { InstallAppButton } from '@/components/pwa/InstallAppButton'
import { Page } from '@/components/layout/Page'
import { Card } from '@/components/ui/card'
import { useLanguage } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export function SettingsPage() {
  const { language, setLanguage, t } = useLanguage()
  return (
    <Page narrow eyebrow={t('settings.eyebrow')} title={t('settings.title')}>
      <div className="space-y-4">
        <Card className="p-6">
          <h2 className="font-semibold text-espresso dark:text-warm">{t('settings.language')}</h2>
          <p className="mt-2 text-sm leading-6 text-soft">
            {t('settings.languageDesc')}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(['es', 'en', 'brewpp'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel",
                  language === lang
                    ? "bg-espresso text-warm border-espresso dark:bg-warm dark:text-espresso dark:border-warm"
                    : "bg-transparent text-espresso border-espresso/20 hover:bg-espresso/5 dark:text-warm dark:border-white/10 dark:hover:bg-white/5"
                )}
              >
                {lang === 'es' ? 'Español' : lang === 'en' ? 'English' : 'Brew++'}
              </button>
            ))}
          </div>
        </Card>

        <Card className="border-leaf/15 bg-mint/55 dark:bg-leaf/5 p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold text-espresso dark:text-warm">{t('settings.pwaTitle')}</h2>
              <p className="mt-2 text-sm leading-6 text-soft">
                {t('settings.pwaDesc')}
              </p>
            </div>
            <InstallAppButton className="shrink-0 sm:ml-auto" />
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold text-espresso dark:text-warm">{t('settings.privateData')}</h2>
          <p className="mt-2 text-sm leading-6 text-soft">
            {t('settings.privateDataDesc')}
          </p>
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold text-espresso dark:text-warm">{t('settings.photos')}</h2>
          <p className="mt-2 text-sm leading-6 text-soft">
            {t('settings.photosDesc')}
          </p>
        </Card>
      </div>
    </Page>
  )
}
