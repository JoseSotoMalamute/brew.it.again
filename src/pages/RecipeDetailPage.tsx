import { Bookmark, ChartNoAxesCombined, Clock3, GitCompareArrows, History, Play, Send, Split, Users } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { InvitationDialog } from '@/features/social/components/InvitationDialog'
import { SocialDiscussion } from '@/features/social/components/SocialDiscussion'
import { analyzeRecipe, calculateRatio, stepsOf } from '@/features/recipes'
import { getRecipe, getRecipeVersion, listRecipeEvaluations, listRecipeReplications, saveRecipe, listBrewAttemptsForRecipe } from '@/features/recipes/repository'
import { ShareButton } from '@/features/share/components/ShareButton'
import { recipeToShareCardData } from '@/features/share/adapters/recipeAdapter'
import { getCoffee } from '@/services/data'
import { useLanguage } from '@/lib/i18n'

export function RecipeDetailPage() {
  const { recipeId = '' } = useParams()
  const { user, profile } = useAuth()
  const client = useQueryClient()
  const { language, t } = useLanguage()
  const [inviting, setInviting] = useState(false)

  const { data: recipe, isLoading } = useQuery({ queryKey: ['recipe', recipeId], queryFn: () => getRecipe(recipeId) })
  const { data: version } = useQuery({
    queryKey: ['recipe-version', recipe?.currentVersionId],
    queryFn: () => getRecipeVersion(recipe!.currentVersionId!),
    enabled: !!recipe?.currentVersionId,
  })
  const { data: coffee } = useQuery({
    queryKey: ['coffee', recipe?.coffeeId],
    queryFn: () => getCoffee(recipe!.coffeeId),
    enabled: !!recipe,
  })
  const { data: replications = [] } = useQuery({
    queryKey: ['recipe-replications', recipeId],
    queryFn: () => listRecipeReplications(recipeId),
    enabled: !!recipe,
  })
  const { data: evaluations = [] } = useQuery({
    queryKey: ['recipe-evaluations', recipeId],
    queryFn: () => listRecipeEvaluations(recipeId),
    enabled: !!recipe,
  })
  const { data: attempts = [] } = useQuery({
    queryKey: ['recipe-attempts', recipeId],
    queryFn: () => listBrewAttemptsForRecipe(recipeId),
    enabled: !!recipe,
  })

  if (isLoading)
    return (
      <Page>
        <div className="h-96 animate-pulse rounded-2xl bg-espresso/10 dark:bg-white/10" />
      </Page>
    )

  if (!recipe)
    return (
      <Page narrow>
        <Card className="p-10 text-center">
          <h1 className="font-display text-3xl text-espresso dark:text-warm">
            {language === 'es' ? 'Receta no encontrada' : 'Recipe not found'}
          </h1>
        </Card>
      </Page>
    )

  const steps = version ? stepsOf(version) : []
  const dose = version?.coffeeDoseGrams ?? version?.parameters.coffeeDoseGrams
  const water = version?.totalWaterGrams ?? version?.parameters.waterInputGrams
  const analytics = analyzeRecipe(replications, evaluations)
  const own = user?.uid === recipe.authorId

  const parameterLabels: Record<string, string> = {
    Dosis: language === 'es' ? 'Dosis' : 'Dose',
    Agua: language === 'es' ? 'Agua' : 'Water',
    Ratio: 'Ratio',
    Temperatura: language === 'es' ? 'Temperatura' : 'Temperature',
    Tiempo: language === 'es' ? 'Tiempo' : 'Time',
  }

  const analyticLabels: Record<string, string> = {
    Usuarios: language === 'es' ? 'Usuarios' : 'Users',
    Preparaciones: language === 'es' ? 'Preparaciones' : 'Brews',
    Mediana: language === 'es' ? 'Mediana' : 'Median',
    'Dispersión IQR': language === 'es' ? 'Dispersión IQR' : 'IQR Spread',
    Objetivo: language === 'es' ? 'Objetivo' : 'Objective',
    Repetiría: language === 'es' ? 'Repetiría' : 'Would repeat',
  }

  return (
    <Page
      eyebrow={`${recipe.method} · ${recipe.status}`}
      title={recipe.title}
      description={recipe.objective}
      action={
        <div className="flex flex-wrap gap-2">
          {version && (
            <Link className={buttonVariants({ variant: 'accent' })} to={`/recetas/${recipe.id}/adaptar`}>
              <Play size={16} /> {t('recipeDetail.startBrewing')}
            </Link>
          )}
          <Button
            variant="outline"
            onClick={() =>
              user &&
              void saveRecipe(user.uid, recipe.id).then(() =>
                client.invalidateQueries({ queryKey: ['saved-recipes'] })
              )
            }
          >
            <Bookmark size={16} /> {language === 'es' ? 'Guardar' : 'Save'}
          </Button>
          {version && profile && (
            <Button variant="outline" onClick={() => setInviting(true)}>
              <Send size={16} /> {language === 'es' ? 'Enviar / invitar' : 'Send / invite'}
            </Button>
          )}
          {version && profile && (
            <Link className={buttonVariants({ variant: 'outline' })} to={`/sesiones/nueva?recipe=${recipe.id}&version=${version.id}`}>
              <Users size={16} /> {language === 'es' ? 'Crear sesión' : 'Create session'}
            </Link>
          )}
        </div>
      }
    >
      <section className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-leaf to-espresso dark:from-leaf/80 dark:to-espresso p-6 text-white">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-white/70">
              {coffee?.name || 'Café'} · {coffee?.roasterName || 'Tostador'}
            </p>
            <h2 className="mt-2 font-display text-3xl">
              {version?.versionLabel
                ? language === 'es'
                  ? `Versión ${version.versionLabel}`
                  : `Version ${version.versionLabel}`
                : language === 'es'
                ? 'Versión actual'
                : 'Current version'}
            </h2>
            <p className="mt-3 text-white/75">{recipe.description}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-5">
            {[
              ['Dosis', `${dose ?? '—'} g`],
              ['Agua', `${water ?? '—'} g`],
              ['Ratio', `1:${version?.ratioWaterPerCoffee ?? (dose && water ? calculateRatio(dose, water) : '—')}`],
              ['Temperatura', `${version?.targetTemperatureC ?? version?.parameters.waterTemperatureC ?? '—'} °C`],
              ['Tiempo', `${version?.targetTotalTimeSeconds ?? version?.parameters.brewTimeSeconds ?? '—'} s`],
            ].map(([label, value]) => (
              <div className="rounded-xl bg-cream dark:bg-white/5 p-3" key={label}>
                <strong className="text-espresso dark:text-warm">{value}</strong>
                <span className="block text-xs text-soft">{label ? parameterLabels[label] || label : ''}</span>
              </div>
            ))}
          </div>
          <ol className="grid gap-3 border-t border-espresso/10 dark:border-white/10 p-5">
            {steps.map((step) => (
              <li className="flex gap-3" key={step.id}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-caramel text-xs font-bold text-white">
                  {step.order}
                </span>
                <div>
                  <strong className="text-espresso dark:text-warm">{step.title}</strong>
                  <p className="text-sm text-soft">{step.instruction}</p>
                  <p className="mt-1 text-xs text-soft">
                    {step.targetStartSeconds ?? 0}s · {language === 'es' ? 'hasta' : 'up to'} {step.targetEndMassGrams ?? '—'} g ·{' '}
                    {step.targetDurationSeconds ?? '—'} s
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <div className="grid content-start gap-4">
          <Card className="p-5">
            <p className="text-xs font-extrabold uppercase tracking-[.18em] text-leaf">
              {language === 'es' ? 'Resultados de preparaciones reales' : 'Real brewing results'}
            </p>
            {(() => {
              const evalWithAttempt = evaluations.map((evaluation) => {
                const attempt = attempts.find((a) => a.id === evaluation.brewAttemptId)
                return { evaluation, attempt }
              })
              const sameCoffeeEvals = evalWithAttempt.filter(
                ({ attempt, evaluation }) =>
                  attempt &&
                  attempt.coffeeId === recipe.coffeeId &&
                  typeof evaluation.recipeRating === 'number' &&
                  evaluation.recipeRating !== null
              )
              const sameCoffeeRating = sameCoffeeEvals.length
                ? Number((sameCoffeeEvals.reduce((acc, { evaluation }) => acc + (evaluation.recipeRating ?? 0), 0) / sameCoffeeEvals.length).toFixed(1))
                : null

              const otherCoffeeEvals = evalWithAttempt.filter(
                ({ attempt, evaluation }) =>
                  attempt &&
                  attempt.coffeeId !== recipe.coffeeId &&
                  typeof evaluation.recipeRating === 'number' &&
                  evaluation.recipeRating !== null
              )
              const otherCoffeeRating = otherCoffeeEvals.length
                ? Number((otherCoffeeEvals.reduce((acc, { evaluation }) => acc + (evaluation.recipeRating ?? 0), 0) / otherCoffeeEvals.length).toFixed(1))
                : null

              return (
                <>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-b border-espresso/10 dark:border-white/10 pb-4 mb-4">
                    {[
                      [language === 'es' ? 'Valoración receta' : 'Recipe rating', analytics.recipeRatingCount ? `${analytics.medianRecipeRating.toFixed(1)} ★` : (language === 'es' ? 'Sin valorar' : 'Not rated')],
                      [language === 'es' ? 'Promedio de tazas' : 'Cup rating average', analytics.medianPreference ? `${analytics.medianPreference.toFixed(1)} ★` : '—'],
                      [language === 'es' ? 'Con este café' : 'With this coffee', sameCoffeeRating !== null ? `${sameCoffeeRating.toFixed(1)} ★` : '—'],
                      [language === 'es' ? 'Con otros cafés' : 'With other coffees', otherCoffeeRating !== null ? `${otherCoffeeRating.toFixed(1)} ★` : '—'],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <strong className="text-base font-extrabold text-espresso dark:text-warm">{value}</strong>
                        <span className="block text-[10px] text-soft">{label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ['Usuarios', analytics.uniqueUsers],
                      ['Preparaciones', analytics.preparations],
                      ['Dispersión IQR', analytics.preferenceIqr],
                      ['Objetivo', `${analytics.objectiveRate}%`],
                      ['Repetiría', `${analytics.repeatRate}%`],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <strong className="text-xl text-espresso dark:text-warm">{value}</strong>
                        <span className="block text-xs text-soft">{label ? analyticLabels[label] || label : ''}</span>
                      </div>
                    ))}
                  </div>
                </>
              )
            })()}
            <p className="mt-4 rounded-xl bg-mint dark:bg-leaf/10 p-3 text-sm text-espresso dark:text-warm">
              <strong>{language === 'es' ? `Evidencia ${analytics.evidence}` : `Evidence ${analytics.evidence}`}</strong> ·{' '}
              {language === 'es' ? 'Reproducibilidad' : 'Reproducibility'} {analytics.reproducibility}%
            </p>
            <Link
              className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-caramel dark:text-[#E2A677]"
              to={`/recetas/${recipe.id}/analitica`}
            >
              <ChartNoAxesCombined size={16} /> {language === 'es' ? '¿Cómo se calculó?' : 'How was this calculated?'}
            </Link>
          </Card>

          <Card className="grid gap-2 p-4">
            <Link className={buttonVariants({ variant: 'outline' })} to={`/recetas/${recipe.id}/historial`}>
              <History size={16} /> {t('recipeDetail.activeVersions')}
            </Link>
            <Link className={buttonVariants({ variant: 'outline' })} to={`/recetas/${recipe.id}/variantes`}>
              <Split size={16} /> {t('recipeDetail.derivatives')}
            </Link>
            {own && version && (
              <Link
                className={buttonVariants({ variant: 'outline' })}
                to={`/recetas/nueva?recipe=${recipe.id}&version=${version.id}`}
              >
                <GitCompareArrows size={16} /> {language === 'es' ? 'Crear nueva versión' : 'Create new version'}
              </Link>
            )}
            {version && (
              <Link
                className={buttonVariants({ variant: 'outline' })}
                to={`/recetas/nueva?recipe=${recipe.id}&version=${version.id}&fork=1`}
              >
                <Split size={16} /> {t('recipeDetail.createMyVersion')}
              </Link>
            )}
            {version && (
              <ShareButton
                data={recipeToShareCardData(recipe, version, coffee)}
                variant="full"
                className="w-full justify-center"
              />
            )}
          </Card>
        </div>
      </section>

      <Card className="mt-5 p-5">
        <p className="flex items-center gap-2 font-extrabold text-espresso dark:text-warm">
          <Clock3 className="text-caramel" /> {language === 'es' ? 'Compatibilidad personal' : 'Personal compatibility'}
        </p>
        <p className="mt-2 text-sm text-soft leading-6">
          {language === 'es'
            ? 'Antes de preparar compararemos método, dripper, molino, balanza, filtro y capacidad con tu configuración. Un ajuste de otro molino nunca se traducirá automáticamente.'
            : 'Before brewing, we will compare method, dripper, grinder, scale, filter and capacity with your setup. A setting from another grinder will never translate automatically.'}
        </p>
      </Card>
      {recipe.visibility === 'public' && <SocialDiscussion targetType="recipe" targetId={recipe.id} />}
      {profile && version && (
        <InvitationDialog open={inviting} onClose={() => setInviting(false)} inviterProfile={profile} recipe={recipe} recipeVersion={version} defaultType="brew_recipe" />
      )}
    </Page>
  )
}
