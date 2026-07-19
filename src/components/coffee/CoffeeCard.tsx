import { ArrowUpRight, BadgeCheck, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { useLanguage } from '@/lib/i18n'
import { formatRoastMonth } from '@/lib/utils'
import type { Coffee } from '@/types'

const gradients: Record<string, string> = {
  Etiopía: 'from-[#c7775b] to-[#8e3b5b]',
  Colombia: 'from-[#55765e] to-[#283f35]',
  Kenia: 'from-[#8e3b5b] to-[#4f2335]',
  Brasil: 'from-[#b8793b] to-[#674527]',
  Ecuador: 'from-[#667f65] to-[#b8793b]',
}

export function CoffeeCard({ coffee, compact = false }: { coffee: Coffee; compact?: boolean }) {
  const { t } = useLanguage()
  return (
    <Card className="group overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover">
      <Link to={`/cafes/${coffee.id}`} className="block">
        <div
          className={`relative ${compact ? 'h-32' : 'h-44'} bg-gradient-to-br ${gradients[coffee.country] || 'from-caramel to-fruit'} p-5 text-white overflow-hidden`}
        >
          {coffee.imageDataUrl ? (
            <>
              <img
                src={coffee.imageDataUrl}
                alt=""
                loading="lazy"
                decoding="async"
                width="640"
                height="352"
                className={`absolute inset-0 h-full w-full transition-transform duration-700 ease-smooth group-hover:scale-[1.08] ${coffee.imageVariant === 'processed' ? 'object-contain p-4' : 'object-cover'}`}
              />
              <div className={`absolute inset-0 bg-gradient-to-t ${coffee.imageVariant === 'processed' ? 'from-espresso/65 via-transparent to-transparent' : 'from-espresso/80 via-espresso/25 to-espresso/10'}`} />
            </>
          ) : (
            <>
              <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full border border-white/15 transition-transform duration-700 group-hover:scale-110" />
              <div className="absolute -bottom-10 left-10 h-28 w-28 rounded-full bg-white/[.07] transition-transform duration-700 group-hover:translate-y-2" />
            </>
          )}
          <p className="relative flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[.16em]">
            <MapPin size={13} />
            {t('coffeeCard.origin')} {coffee.country}
          </p>
          <div className="absolute bottom-4 right-4 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
            {coffee.process}
          </div>
        </div>
        <div className="p-5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-xl font-semibold text-espresso dark:text-warm">
                {coffee.name}
                {coffee.roastMonth && ` · ${formatRoastMonth(coffee.roastMonth)}`}
              </h3>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-soft">
                {coffee.roasterName}
                {coffee.verificationStatus === 'verified' && (
                  <BadgeCheck size={14} className="text-leaf" />
                )}
              </p>
              {coffee.roastedInCountry && (
                <p className="mt-1 text-xs text-soft">
                  {t('coffeeCard.roastedIn')} {coffee.roastedInCountry}
                </p>
              )}
            </div>
            <ArrowUpRight
              className="text-caramel transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
              size={19}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {coffee.roasterFlavorNotes.slice(0, 3).map((note) => (
              <span
                className="rounded-full bg-cream dark:bg-white/[.06] px-3 py-1 text-xs text-soft transition-colors duration-200 group-hover:bg-sage/40 dark:group-hover:bg-white/10"
                key={note}
              >
                {note}
              </span>
            ))}
          </div>
          <div className="mt-4 flex items-center border-t border-espresso/[.06] dark:border-white/[.06] pt-4 text-xs font-semibold text-soft">
            <span>
              {coffee.verificationStatus === 'verified'
                ? t('coffeeCard.verifiedEntry')
                : t('coffeeCard.sharedEntry')}
            </span>
            <ArrowUpRight className="ml-auto text-caramel" size={16} />
          </div>
        </div>
      </Link>
    </Card>
  )
}
