import { useQuery } from '@tanstack/react-query'
import { useParams, useSearchParams } from 'react-router-dom'
import { BrewPreflight } from '@/features/brewprint/components/BrewPreflight'
import { recipeVersionToBrewProtocol } from '@/features/brewprint'
import { getRecipeVersionContext } from '@/features/brewprint/services/brewSessionRepository'
import { getBrewPlan, getBrewSetup } from '@/features/recipes/repository'

export function RecipeBrewPreflightPage() {
  const { recipeVersionId = '' } = useParams()
  const [params] = useSearchParams(),
    planId = params.get('plan') || ''
  const { data, isLoading } = useQuery({
    queryKey: ['recipe-version-context', recipeVersionId],
    queryFn: () => getRecipeVersionContext(recipeVersionId),
  })
  const { data: plan } = useQuery({
    queryKey: ['brew-plan', planId],
    queryFn: () => getBrewPlan(planId),
    enabled: !!planId,
  })
  const { data: setup } = useQuery({
    queryKey: ['brew-setup', plan?.setupId],
    queryFn: () => getBrewSetup(plan!.setupId!),
    enabled: !!plan?.setupId,
  })
  const protocol = data ? recipeVersionToBrewProtocol(data.version, data.recipe) : null
  if (protocol && plan?.adaptedSteps?.length)
    protocol.steps = plan.adaptedSteps.map((step) => ({
      ...step,
      requiresManualStartConfirmation: true,
      requiresManualEndConfirmation: true,
      requiresMassCheckpoint: step.targetEndMassGrams !== undefined,
    }))
  return (
    <BrewPreflight
      loading={isLoading}
      context={
        data
          ? {
              coffeeId: data.recipe.coffeeId,
              coffeeName: data.coffee?.name || 'Café de la receta',
              coffeeLotId: data.recipe.coffeeLotId,
              defaultActiveBagId: plan?.activeBagId || data.recipe.activeBagId,
              defaultBrewSetupId: setup?.id,
              brewPlanId: plan?.id,
              protocol: protocol!,
              temperatureC: data.version.targetTemperatureC ?? data.version.parameters.waterTemperatureC,
              grind:
                setup?.defaultGrindSettingRaw ||
                [
                  data.version.parameters.grinderBrand,
                  data.version.parameters.grinderModel,
                  data.version.parameters.grindSettingRaw,
                ]
                  .filter(Boolean)
                  .join(' · '),
            }
          : null
      }
    />
  )
}
