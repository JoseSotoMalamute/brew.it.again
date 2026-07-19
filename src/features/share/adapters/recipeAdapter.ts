import type { Recipe, RecipeVersion, Coffee, SystemRecipe } from '@/types'
import type { ShareCardData } from '../types'

export function recipeToShareCardData(
  recipe: Recipe,
  version: RecipeVersion,
  coffee?: Coffee | null
): ShareCardData {
  return {
    contentType: 'recipe_version',
    title: recipe.title,
    recipeId: recipe.id,
    coffeeId: coffee?.id,
    recipeName: recipe.title,
    versionName: version.versionLabel || `v${version.versionNumber}`,
    method: recipe.method,
    coffee: coffee
      ? {
          name: coffee.name,
          roaster: coffee.roasterName,
          origin: coffee.country,
          region: coffee.originRegion,
          producer: coffee.producer,
          variety: coffee.varieties?.join(', '),
          process: coffee.process,
        }
      : undefined,
    parameters: {
      doseG: version.parameters.coffeeDoseGrams,
      waterG: version.parameters.waterInputGrams,
      ratio: version.parameters.ratioWaterPerCoffee ? `1:${version.parameters.ratioWaterPerCoffee}` : undefined,
      temperatureC: version.parameters.waterTemperatureC,
      brewTime: version.parameters.brewTimeSeconds
        ? `${Math.floor(version.parameters.brewTimeSeconds / 60)}:${(version.parameters.brewTimeSeconds % 60)
            .toString()
            .padStart(2, '0')}`
        : undefined,
      grind: version.parameters.grindSettingRaw,
    },
    equipment: {
      brewer: version.parameters.method,
      grinder: version.parameters.grinderModel || version.parameters.grinderBrand,
      filter: version.parameters.filterModel || version.parameters.filterBrand,
    },
    attribution: {
      originalAuthor: recipe.authorId, // TODO: map to username if available
      versionAuthor: version.createdByUserId,
    },
    publicUrl:
      recipe.visibility === 'private'
        ? undefined
        : `https://brewitagain.web.app/recetas/${recipe.id}`,
  }
}

export function systemRecipeToShareCardData(
  recipe: SystemRecipe
): ShareCardData {
  return {
    contentType: 'recipe',
    title: recipe.title,
    recipeId: recipe.id,
    recipeName: recipe.title,
    method: recipe.method,
    parameters: {
      doseG: recipe.doseG,
      waterG: recipe.totalWaterG,
      ratio: recipe.ratio ? `1:${recipe.ratio}` : undefined,
      temperatureC: recipe.temperatureC,
      brewTime: recipe.targetTimeMinSeconds
        ? `${Math.floor(recipe.targetTimeMinSeconds / 60)}:${(recipe.targetTimeMinSeconds % 60)
            .toString()
            .padStart(2, '0')}`
        : undefined,
      grind: recipe.grindCategory,
    },
    attribution: {
      originalAuthor: recipe.sourceAuthor || recipe.sourceName,
    },
    publicUrl: `https://brewitagain.web.app/recetas/sistema`,
  }
}
