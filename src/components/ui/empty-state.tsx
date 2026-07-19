import { ArrowRight, Sprout } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from './button'
import { cn } from '@/lib/utils'

export function EmptyState({
  eyebrow = 'La comunidad comienza aquí',
  title,
  description,
  actionLabel,
  actionTo,
  className,
}: {
  eyebrow?: string
  title: string
  description: string
  actionLabel?: string
  actionTo?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-4xl border border-espresso/[.06] dark:border-white/[.08] bg-warm px-6 py-12 text-center shadow-card md:px-12 md:py-16',
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full border-[32px] border-leaf/[.05]" />
      <div className="pointer-events-none absolute -left-8 bottom-0 h-32 w-32 rounded-full bg-caramel/[.04] blur-2xl" />
      <span className="mx-auto grid h-12 w-12 animate-float place-items-center rounded-2xl bg-leaf/10 text-leaf">
        <Sprout size={22} />
      </span>
      <p className="mt-6 text-[11px] font-extrabold uppercase tracking-[.18em] text-leaf">
        {eyebrow}
      </p>
      <h2 className="mx-auto mt-3 max-w-xl font-display text-3xl font-bold leading-tight text-espresso dark:text-warm md:text-4xl">
        {title}
      </h2>
      <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-soft md:text-base">
        {description}
      </p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className={`${buttonVariants({ variant: 'default' })} mt-7`}
        >
          {actionLabel}
          <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}
