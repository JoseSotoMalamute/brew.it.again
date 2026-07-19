import { Coffee, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { loginWithGoogle } from '@/services/auth'
import { useLanguage, Language } from '@/lib/i18n'
import { readPendingInvitationToken } from '@/features/social/utils'

export function LoginPage() {
  const { user, profile, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { t, language } = useLanguage()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!user || !profile) return
    const from = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from
    const pendingInvite = readPendingInvitationToken()
    const destination = profile.onboardingCompleted
      ? from?.pathname
        ? `${from.pathname}${from.search || ''}`
        : pendingInvite
          ? `/invite/${pendingInvite.token}`
          : '/inicio'
      : '/onboarding'
    navigate(destination, { replace: true })
  }, [user, profile, navigate, location.state])

  if (!loading && user && profile) return null

  async function login() {
    setPending(true)
    setError('')
    try {
      await loginWithGoogle()
    } catch (caught) {
      setError(authErrorMessage((caught as { code?: string })?.code, language))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.2em] text-leaf">
          {language === 'es' ? 'Bienvenido a brew.it.again()' : 'Welcome to brew.it.again()'}
        </p>
        <h1 className="mt-4 font-display text-5xl font-semibold leading-tight text-espresso dark:text-warm md:text-6xl">
          {language === 'es' ? 'Tu paladar también cuenta una historia.' : 'Your palate tells a story too.'}
        </h1>
        <p className="mt-5 max-w-lg text-lg leading-8 text-soft">
          {language === 'es'
            ? 'Guarda recetas, descubre patrones y participa en una comunidad que describe el café desde la experiencia personal.'
            : 'Save recipes, discover patterns and participate in a community that describes coffee from personal experience.'}
        </p>
        <div className="mt-8 flex gap-3 text-sm text-soft">
          <ShieldCheck className="shrink-0 text-leaf" />
          <p>
            {language === 'es'
              ? 'Solo usamos tu cuenta para identificar tu perfil. Tus preferencias privadas quedan protegidas por reglas de Firestore.'
              : 'We only use your account to identify your profile. Your private preferences are protected by Firestore rules.'}
          </p>
        </div>
      </div>
      <Card className="border-leaf/15 bg-white/80 p-7 md:p-9">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-mint text-leaf">
          <Coffee />
        </span>
        <h2 className="mt-6 font-display text-3xl font-semibold text-espresso dark:text-warm">{t('auth.registerTitle')}</h2>
        <p className="mt-3 text-soft">{t('auth.registerDesc')}</p>
        <Button className="mt-7 w-full" onClick={() => void login()} disabled={pending}>
          {pending ? (language === 'es' ? 'Abriendo Google…' : 'Opening Google...') : <><GoogleMark /> {t('auth.registerGoogle')}</>}
        </Button>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-fruit/10 p-3 text-sm text-fruit">
            {error}
          </p>
        )}
        <p className="mt-5 text-center text-xs text-soft">
          {t('auth.registerSecure')}
        </p>
      </Card>
    </div>
  )
}

function authErrorMessage(code?: string, language: Language = 'es') {
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return language === 'es'
      ? 'Cerraste la ventana de Google antes de terminar. Puedes intentarlo nuevamente.'
      : 'You closed the Google window before finishing. You can try again.'
  }
  if (code === 'auth/popup-blocked') {
    return language === 'es'
      ? 'Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes para brew.it.again() e inténtalo otra vez.'
      : 'Your browser blocked the Google window. Allow popups for brew.it.again() and try again.'
  }
  if (code === 'auth/network-request-failed') {
    return language === 'es'
      ? 'No pudimos conectar con Google. Revisa tu conexión e inténtalo otra vez.'
      : 'We could not connect with Google. Check your connection and try again.'
  }
  if (code === 'auth/unauthorized-domain') {
    return language === 'es'
      ? 'Este dominio aún no está autorizado para ingresar. Actualiza la página e inténtalo nuevamente.'
      : 'This domain is not yet authorized. Refresh the page and try again.'
  }
  if (code === 'auth/operation-not-allowed') {
    return language === 'es'
      ? 'El acceso con Google no está disponible en este momento.'
      : 'Sign in with Google is not available right now.'
  }
  return language === 'es'
    ? 'No pudimos completar el acceso con Google. Inténtalo nuevamente.'
    : 'We could not complete Google sign-in. Try again.'
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M21.6 12.2c0-.7-.1-1.5-.2-2.2H12v4.3h5.4a4.6 4.6 0 0 1-2 3v2.8h3.3c1.9-1.8 2.9-4.4 2.9-7.9Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.8c-.9.6-2.1 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3v2.9A10 10 0 0 0 12 22Z"
      />
      <path fill="#FBBC05" d="M6.4 13.7A6 6 0 0 1 6.1 12c0-.6.1-1.2.3-1.7V7.4H3A10 10 0 0 0 3 16.6l3.4-2.9Z" />
      <path
        fill="#EA4335"
        d="M12 6.1c1.5 0 2.8.5 3.9 1.5l2.9-2.9A9.7 9.7 0 0 0 12 2a10 10 0 0 0-9 5.4l3.4 2.9c.8-2.4 3-4.2 5.6-4.2Z"
      />
    </svg>
  )
}
