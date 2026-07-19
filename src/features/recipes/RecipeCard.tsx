import { ArrowRight, Beaker, Coffee, Users } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { getRecipeVersion } from '@/features/recipes/repository'
import { useLanguage } from '@/lib/i18n'
import type { Recipe } from '@/types'

export function RecipeCard({
  recipe,
  coffeeName,
  matchLabel,
  actions = true,
  action,
}: {
  recipe: Recipe
  coffeeName?: string
  matchLabel?: string
  actions?: boolean
  action?: { to: string; label: string }
}) {
  const { t } = useLanguage()
  const statusKey = `recipeCard.status_${recipe.status}` as Parameters<typeof t>[0]
  const { data: version } = useQuery({
    queryKey: ['recipe-version', recipe.currentVersionId],
    queryFn: () => getRecipeVersion(recipe.currentVersionId!),
    enabled: !!recipe.currentVersionId,
    staleTime: 60_000,
  })
  const dose = version?.coffeeDoseGrams ?? version?.parameters.coffeeDoseGrams
  const water = version?.totalWaterGrams ?? version?.parameters.waterInputGrams
  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-caramel/10 text-caramel">
          <Coffee size={19} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-[.12em] text-leaf">{t(statusKey)}</p>
          <h3 className="mt-1 text-lg font-extrabold text-espresso">{recipe.title}</h3>
          <p className="mt-1 text-sm text-soft">
            {coffeeName || t('recipeCard.coffee')} · {recipe.method}
          </p>
        </div>
      </div>
      <p className="mt-4 line-clamp-2 text-sm leading-6 text-soft">{recipe.objective}</p>
      {matchLabel && (
        <p className="mt-3 rounded-xl bg-mint px-3 py-2 text-xs font-bold text-leaf">{matchLabel}</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2 text-xs text-soft">
        <span className="inline-flex items-center gap-1">
          <Beaker size={14} />{' '}
          {version
            ? `v${version.versionLabel || version.versionNumber} · ${dose ?? '—'} g café · ${water ?? '—'} g agua`
            : t('recipeCard.currentVersion')}
        </span>
        <span className="inline-flex items-center gap-1">
          <Users size={14} /> {t('recipeCard.evidenceInEntry')}
        </span>
      </div>
      {actions && (
        <Link
          className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-caramel"
          to={action?.to || `/recetas/${recipe.id}`}
        >
          {action?.label || t('recipeCard.viewRecipe')} <ArrowRight size={15} />
        </Link>
      )}
    </Card>
  )
}
