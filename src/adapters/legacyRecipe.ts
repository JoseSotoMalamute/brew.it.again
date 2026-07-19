import type { CafeLog, Recipe, RecipeStep, RecipeVersion } from '../types'

const calculateRatio = (coffee: number, water: number) => coffee > 0 ? Number((water / coffee).toFixed(2)) : 0
const normalizeRecipeSteps = (input: RecipeStep[]) => {
  let previousMass = 0
  return input.map((step, index) => {
    const start = step.targetStartMassGrams ?? previousMass
    const delta = step.targetEndMassGrams === undefined ? step.targetDeltaMassGrams : step.targetEndMassGrams - start
    if (step.targetEndMassGrams !== undefined) previousMass = step.targetEndMassGrams
    return { ...step, order: index + 1, targetStartMassGrams: step.targetEndMassGrams === undefined ? step.targetStartMassGrams : start, targetDeltaMassGrams: delta }
  })
}

const splitInstructions = (log: CafeLog): RecipeStep[] => (log.pours || log.recipeText || '')
  .split(/;|\n/)
  .map((value) => value.trim())
  .filter(Boolean)
  .slice(0, 32)
  .map((instruction, index) => ({
    id: `legacy-step-${index + 1}`,
    order: index + 1,
    type: /bloom/i.test(instruction) ? 'bloom' : /\d+\s*g/i.test(instruction) ? 'pour' : 'custom',
    title: /bloom/i.test(instruction) ? 'Bloom' : `Paso ${index + 1}`,
    instruction,
    targetEndMassGrams: Number(instruction.match(/(\d+(?:[.,]\d+)?)\s*g/i)?.[1]?.replace(',', '.')) || undefined,
  }))

export function legacyRecipeToRecipe(log: CafeLog): Recipe {
  const id = `legacy-${log.id}`
  const missingFields = [!log.coffeeId && 'coffeeId', !log.recipeText && !log.pours && 'steps', !log.recipeText && 'objective'].filter(Boolean) as string[]
  return {
    id, coffeeId: log.coffeeId, activeBagId: log.activeBagId ?? undefined, authorId: log.userId,
    title: `Receta de ${log.coffeeName}`, slug: `receta-${log.id}`, objective: log.recipeText || 'Objetivo no informado en el registro original.',
    description: log.personalNotes || undefined, method: log.method, rootRecipeId: id,
    visibility: log.visibility, status: log.isPreferredRecipe ? 'stable' : 'experimental', currentVersionId: `${id}-v1`,
    dataOrigin: 'legacy', missingFields, schemaVersion: 1, createdAt: log.createdAt, updatedAt: log.updatedAt,
  }
}

export function legacyRecipeToRecipeVersion(log: CafeLog): RecipeVersion {
  const recipe = legacyRecipeToRecipe(log), steps = normalizeRecipeSteps(splitInstructions(log))
  return {
    id: `${recipe.id}-v1`, recipeId: recipe.id, versionNumber: 1, versionLabel: '1.0',
    title: recipe.title, objective: recipe.objective, method: log.method, coffeeDoseGrams: log.coffeeDose,
    totalWaterGrams: log.waterAmount, ratioWaterPerCoffee: log.ratio || calculateRatio(log.coffeeDose, log.waterAmount),
    targetTemperatureC: log.temperature || undefined, targetTotalTimeSeconds: log.brewTimeSeconds || undefined, steps,
    parameters: { method: log.method, coffeeDoseGrams: log.coffeeDose, waterInputGrams: log.waterAmount, ratioWaterPerCoffee: log.ratio || calculateRatio(log.coffeeDose, log.waterAmount), waterTemperatureC: log.temperature || undefined, brewTimeSeconds: log.brewTimeSeconds || undefined, grinderBrand: log.grinder, grindSettingRaw: log.grindSetting, filterModel: log.filterType, agitation: log.agitation, steps },
    changeSummary: 'Versión inicial migrada desde CafeLog.', createdByUserId: log.userId,
    status: log.isPreferredRecipe ? 'stable' : 'experimental', dataOrigin: 'legacy', missingFields: recipe.missingFields,
    schemaVersion: 1, createdAt: log.createdAt,
  }
}
