import { Download, ExternalLink, X } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { getPwaInstallState, requestPwaInstall, subscribeToPwaInstall } from '@/lib/pwa-install'
import { useLanguage } from '@/lib/i18n'

function iosDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function InstallAppButton({
  className,
  variant = 'default',
  label,
}: {
  className?: string
  variant?: ButtonProps['variant']
  label?: string
}) {
  const { installed } = useSyncExternalStore(subscribeToPwaInstall, getPwaInstallState, getPwaInstallState)
  const [showHelp, setShowHelp] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const { language } = useLanguage()

  const defaultLabel = label || (language === 'es' ? 'Instalar brew.it.again()' : 'Install brew.it.again()')

  useEffect(() => {
    if (!showHelp) return
    const previous = document.activeElement as HTMLElement | null
    const dialog = dialogRef.current
    const focusable = () =>
      [
        ...(dialog?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        ) ?? []),
      ].filter((item) => !item.hasAttribute('disabled'))
    focusable()[0]?.focus()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowHelp(false)
        return
      }
      if (event.key !== 'Tab') return
      const items = focusable(),
        first = items[0],
        last = items.at(-1)
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      previous?.focus()
    }
  }, [showHelp])

  async function install() {
    if ((await requestPwaInstall()) === 'unavailable') setShowHelp(true)
  }

  if (installed) return null

  return (
    <>
      <Button ref={triggerRef} type="button" variant={variant} className={className} onClick={() => void install()}>
        <Download size={17} />
        {defaultLabel}
      </Button>
      {showHelp && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-espresso/55 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => event.target === event.currentTarget && setShowHelp(false)}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-title"
            className="w-full max-w-md rounded-[24px] border border-espresso/10 bg-warm p-6 shadow-card md:p-7 dark:bg-[#1C1C19] dark:border-white/10"
          >
            <div className="flex items-start gap-4">
              <img src="/icons/cafelog-icon-192.png" alt="" width="56" height="56" decoding="async" className="h-14 w-14 rounded-2xl" />
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[.16em] text-leaf">
                  {language === 'es' ? 'App instalable' : 'Installable app'}
                </p>
                <h2 id="install-title" className="mt-1 text-2xl font-extrabold tracking-[-.035em] text-espresso dark:text-warm">
                  {language === 'es' ? 'Abre brew.it.again() como una app' : 'Open brew.it.again() as an app'}
                </h2>
              </div>
              <button
                type="button"
                aria-label={language === 'es' ? 'Cerrar' : 'Close'}
                onClick={() => setShowHelp(false)}
                className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full text-soft hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-5 text-sm leading-6 text-soft">
              {iosDevice()
                ? language === 'es'
                  ? 'En Safari, toca Compartir y luego “Añadir a pantalla de inicio”.'
                  : 'In Safari, tap Share and then "Add to Home Screen".'
                : language === 'es'
                ? 'En Chrome, abre el menú ⋮ y elige “Instalar brew.it.again()” o “Añadir a pantalla principal”.'
                : 'In Chrome, open the ⋮ menu and choose "Install brew.it.again()" or "Add to Home Screen".'}
            </p>
            <div className="mt-5 rounded-2xl bg-mint dark:bg-leaf/10 p-4 text-sm leading-6 text-leaf dark:text-warm">
              <strong>{language === 'es' ? 'Después de instalarla,' : 'After installing,'}</strong>{' '}
              {language === 'es'
                ? 'ábrela desde su nuevo icono: se mostrará en una ventana independiente, sin la barra del navegador.'
                : 'open it from its new icon: it will run in a standalone window, without the browser address bar.'}
            </div>
            <Button className="mt-6 w-full" variant="outline" onClick={() => setShowHelp(false)}>
              {language === 'es' ? 'Entendido' : 'Got it'} <ExternalLink size={16} />
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
