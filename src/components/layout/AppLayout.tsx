import { Bell, BookOpen, Coffee, Compass, Home, LogOut, Moon, Plus, Search, Sun, Users } from 'lucide-react'
import { signOut } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Avatar } from '@/components/ui/avatar'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { auth } from '@/firebase/auth'
import { Logo } from './Logo'
import { useLanguage } from '@/lib/i18n'

export function AppLayout() {
  const { user, profile } = useAuth()
  const location = useLocation()
  const { language, setLanguage, t } = useLanguage()
  const [dark, setDark] = useState(() => localStorage.getItem('cafelog-theme') === 'dark')
  const [menuOpen, setMenuOpen] = useState(false)
  const [langMenuOpen, setLangMenuOpen] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('cafelog-theme', dark ? 'dark' : 'light')
  }, [dark])

  if (location.pathname.startsWith('/live/')) return <main><Outlet /></main>
  const publicHeader = !user && ['/', '/login'].includes(location.pathname)

  const mobileNav = [
    { to: '/inicio', label: t('nav.home'), icon: Home },
    { to: '/recetas/explorar', label: t('nav.explore'), icon: Compass },
    { to: '/preparar', label: t('nav.brew'), icon: Plus, central: true },
    { to: '/comunidad', label: t('nav.community'), icon: Users },
    { to: '/mis-cafes', label: t('nav.myCoffees'), icon: Coffee },
  ]

  return (
    <div className={cn('min-h-dvh md:pb-0', user && 'pb-24')}>
      <header className="header-glow sticky top-0 z-40 border-b border-espresso/[.05] glass dark:border-white/[.06]">
        <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center gap-5 px-4 md:px-8">
          <Logo />
          <nav aria-label="Navegación principal" className="ml-auto hidden items-center gap-1 md:flex">
            {user && (
              <NavLink to="/mi-cafelog/recetas" className={({ isActive }) => cn(buttonVariants({ variant: 'ghost', size: 'sm' }), isActive && 'bg-espresso/5')}>{t('nav.myRecipes')}</NavLink>
            )}
            {user && (
              <NavLink
                to="/mis-cafes"
                className={({ isActive }) =>
                  cn(buttonVariants({ variant: 'ghost', size: 'sm' }), isActive && 'bg-espresso/5')
                }
              >
                {t('nav.myCoffees')}
              </NavLink>
            )}
            <NavLink
              to="/recetas/explorar"
              className={({ isActive }) =>
                cn(buttonVariants({ variant: 'ghost', size: 'sm' }), isActive && 'bg-espresso/5')
              }
            >
              {t('nav.explore')}
            </NavLink>
            <NavLink
              to="/comunidad"
              className={({ isActive }) =>
                cn(buttonVariants({ variant: 'ghost', size: 'sm' }), isActive && 'bg-espresso/5')
              }
            >
              {t('nav.community')}
            </NavLink>
            {user && (
              <NavLink
                to="/experimentos"
                className={({ isActive }) =>
                  cn(buttonVariants({ variant: 'ghost', size: 'sm' }), isActive && 'bg-espresso/5')
                }
              >
                {t('nav.compare')}
              </NavLink>
            )}
            {user && (
              <NavLink to="/preparar" className={buttonVariants({ variant: 'accent', size: 'sm' })}>
                <Plus size={16} /> {t('nav.brewACup')}
              </NavLink>
            )}
          </nav>

          <button
            className="ml-auto grid h-11 w-11 place-items-center rounded-full hover:bg-espresso/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel md:ml-0"
            onClick={() => setDark((value) => !value)}
            aria-label={dark ? t('nav.useLightMode') : t('nav.useDarkMode')}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <div className="relative">
            <button
              aria-haspopup="menu"
              aria-expanded={langMenuOpen}
              aria-label={t('settings.language')}
              onClick={() => setLangMenuOpen((value) => !value)}
              className="px-2.5 py-1.5 rounded-xl text-xs font-extrabold uppercase hover:bg-espresso/5 dark:hover:bg-white/5 text-espresso dark:text-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel"
            >
              {language === 'es' ? 'ES' : language === 'en' ? 'EN' : (
                <>
                  <span className="md:inline hidden">Brew++</span>
                  <span className="md:hidden inline">B++</span>
                </>
              )}
            </button>
            {langMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-12 z-50 grid min-w-32 gap-1 rounded-2xl border border-espresso/[.06] dark:border-white/[.08] glass p-2 shadow-card animate-scale-in origin-top-right"
              >
                <button
                  role="menuitem"
                  onClick={() => {
                    setLanguage('es')
                    setLangMenuOpen(false)
                  }}
                  className={cn(
                    "rounded-xl px-3 py-2 text-left text-xs font-bold text-espresso hover:bg-cream/50 dark:hover:bg-white/5",
                    language === 'es' && "bg-espresso/5 dark:bg-white/5"
                  )}
                >
                  Español
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setLanguage('en')
                    setLangMenuOpen(false)
                  }}
                  className={cn(
                    "rounded-xl px-3 py-2 text-left text-xs font-bold text-espresso hover:bg-cream/50 dark:hover:bg-white/5",
                    language === 'en' && "bg-espresso/5 dark:bg-white/5"
                  )}
                >
                  English
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setLanguage('brewpp')
                    setLangMenuOpen(false)
                  }}
                  className={cn(
                    "rounded-xl px-3 py-2 text-left text-xs font-bold text-espresso hover:bg-cream/50 dark:hover:bg-white/5",
                    language === 'brewpp' && "bg-espresso/5 dark:bg-white/5"
                  )}
                >
                  Brew++
                </button>
              </div>
            )}
          </div>

          {user && (
            <Link
              to="/comunidad?tab=notifications"
              aria-label={t('nav.notifications')}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-espresso/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel"
            >
              <Bell size={18} />
            </Link>
          )}

          {user ? (
            <div className="relative">
              <button
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label={t('nav.openUserMenu')}
                onClick={() => setMenuOpen((value) => !value)}
                className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel focus-visible:ring-offset-2"
              >
                <Avatar
                  name={profile?.displayName || user.displayName || 'C'}
                  src={profile?.avatarUrl || user.photoURL}
                  size="sm"
                />
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-12 z-50 grid min-w-48 gap-1 rounded-2xl border border-espresso/[.06] dark:border-white/[.08] glass p-2 shadow-card animate-scale-in origin-top-right"
                >
                  <Link
                    role="menuitem"
                    to="/mi-cafelog/recetas"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-bold text-espresso hover:bg-cream"
                  >
                    {t('nav.myRecipes')}
                  </Link>
                  <Link
                    role="menuitem"
                    to="/mi-cafelog/equipo"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-bold text-espresso hover:bg-cream"
                  >
                    {t('nav.myGear')}
                  </Link>
                  <Link
                    role="menuitem"
                    to="/mis-cafes"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-bold text-espresso hover:bg-cream"
                  >
                    {t('nav.myCoffees')}
                  </Link>
                  <Link
                    role="menuitem"
                    to="/mi-perfil"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-bold text-espresso hover:bg-cream"
                  >
                    {t('nav.profile')}
                  </Link>
                  <Link
                    role="menuitem"
                    to="/comunidad?tab=notifications"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-bold text-espresso hover:bg-cream"
                  >
                    {t('nav.notifications')}
                  </Link>
                  <Link
                    role="menuitem"
                    to="/mi-perfil/preferencias"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-bold text-espresso hover:bg-cream"
                  >
                    {t('nav.preferences')}
                  </Link>
                  <Link
                    role="menuitem"
                    to="/experimentos"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-bold text-espresso hover:bg-cream"
                  >
                    {t('nav.compare')}
                  </Link>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      void signOut(auth)
                    }}
                    className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-fruit hover:bg-fruit/10"
                  >
                    <LogOut size={15} /> {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className={buttonVariants({ variant: publicHeader ? 'default' : 'outline', size: 'sm' })}
            >
              {t('nav.signIn')}
            </Link>
          )}
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      {user && (
        <nav
          aria-label={t('nav.mobileNav')}
          className="fixed inset-x-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-50 grid grid-cols-5 rounded-3xl border border-espresso/[.06] dark:border-white/[.08] glass px-1 py-2.5 shadow-card-hover md:hidden"
        >
          {mobileNav.map(({ to, label, icon: Icon, central }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-bold text-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel',
                  isActive && 'text-caramel',
                  central && '-mt-6',
                )
              }
            >
              <span
                className={cn(
                  'grid h-8 w-8 place-items-center rounded-full',
                  central && 'h-12 w-12 bg-gradient-to-br from-caramel to-[#7f391b] text-white shadow-glow-caramel',
                )}
              >
                <Icon size={central ? 22 : 19} />
              </span>
              {label}
            </NavLink>
          ))}
        </nav>
      )}
      <footer className="border-t border-espresso/[.05] dark:border-white/[.06] px-4 py-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 text-sm text-soft md:flex-row md:items-center">
          <Logo />
          <p>{t('nav.tagline')}</p>
          <div className="flex gap-1 md:ml-auto">
            <Link
              aria-label={t('nav.exploreCoffees')}
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-espresso/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel"
              to="/recetas/explorar"
            >
              <Search size={18} />
            </Link>
            <Link
              aria-label={t('nav.viewCommunity')}
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-espresso/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel"
              to="/comunidad"
            >
              <Users size={18} />
            </Link>
            <Link
               aria-label={t('nav.methodology')}
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-espresso/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel"
              to="/metodologia"
            >
              <BookOpen size={18} />
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
