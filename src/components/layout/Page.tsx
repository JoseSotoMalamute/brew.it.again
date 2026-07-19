import { useEffect, useRef, type ReactNode } from 'react'

export function Page({
  eyebrow,
  title,
  description,
  action,
  children,
  narrow = false,
}: {
  eyebrow?: string
  title?: string
  description?: string
  action?: ReactNode
  children: ReactNode
  narrow?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const targets = el.querySelectorAll('.reveal')
    if (!targets.length) return
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('visible')
            io.unobserve(e.target)
          }
        })
      },
      { rootMargin: '0px 0px -60px 0px', threshold: 0.1 },
    )
    targets.forEach((t) => io.observe(t))
    return () => io.disconnect()
  }, [children])

  return (
    <div
      ref={ref}
      className={`mx-auto w-full ${narrow ? 'max-w-3xl' : 'max-w-7xl'} px-4 py-9 md:px-8 md:py-16`}
    >
      {(title || eyebrow) && (
        <header className="mb-9 flex animate-fade-in flex-col gap-5 md:flex-row md:items-end">
          <div className="max-w-3xl">
            {eyebrow && (
              <p className="mb-3 text-[11px] font-extrabold uppercase tracking-[.18em] text-leaf">
                {eyebrow}
              </p>
            )}
            {title && (
              <h1 className="font-display text-4xl font-bold leading-[1.05] text-espresso dark:text-warm md:text-5xl">
                {title}
              </h1>
            )}
            {description && (
              <p className="mt-4 max-w-2xl leading-7 text-soft md:text-lg">
                {description}
              </p>
            )}
          </div>
          {action && <div className="md:ml-auto">{action}</div>}
        </header>
      )}
      {children}
    </div>
  )
}
