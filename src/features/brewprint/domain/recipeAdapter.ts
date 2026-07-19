import type { BrewPourStep, CafeLog, Recipe, RecipeVersion } from '@/types'
import type { BrewProtocol, BrewProtocolStep } from './types'
import { normalizeRecipeSteps } from '@/features/recipes/domain'

const timeMassPattern = /(?:(\d{1,2}):)?(\d{1,2})\s*(?:-|a|hasta)?[^\d]{0,20}(\d+(?:[.,]\d+)?)\s*g/i

function temporalStepsFromPours(pours: BrewPourStep[], totalDuration?: number): BrewProtocolStep[] {
  let previousMass = 0
  const steps = [...pours]
    .sort((a, b) => a.order - b.order)
    .map((pour, index) => {
      const start = Math.max(0, pour.startTimeSeconds)
      const end = pour.durationSeconds ? start + pour.durationSeconds : undefined
      const step: BrewProtocolStep = {
        id: `pour-${pour.order}`,
        order: index + 1,
        type: index === 0 ? 'bloom' : 'pour',
        title: index === 0 ? 'Bloom' : `Vertido ${index + 1}`,
        instruction: pour.description || `Vierte hasta ${pour.targetWaterGrams} g.`,
        targetStartSeconds: start,
        targetEndSeconds: end,
        targetDurationSeconds: pour.durationSeconds,
        targetStartMassGrams: previousMass,
        targetEndMassGrams: pour.targetWaterGrams,
        targetDeltaMassGrams: pour.targetWaterGrams - previousMass,
        requiresManualStartConfirmation: true,
        requiresManualEndConfirmation: true,
        requiresMassCheckpoint: true,
      }
      previousMass = pour.targetWaterGrams
      return step
    })
  const last = steps.at(-1)
  const drawdownStart = last?.targetEndSeconds ?? last?.targetStartSeconds
  if (totalDuration && drawdownStart !== undefined && totalDuration > drawdownStart) {
    steps.push({
      id: 'drawdown',
      order: steps.length + 1,
      type: 'drawdown',
      title: 'Drawdown',
      instruction: 'Espera el drenaje y marca cuando termine.',
      targetStartSeconds: drawdownStart,
      targetEndSeconds: totalDuration,
      targetDurationSeconds: totalDuration - drawdownStart,
      targetStartMassGrams: previousMass,
      targetEndMassGrams: previousMass,
      requiresManualStartConfirmation: true,
      requiresManualEndConfirmation: true,
    })
  }
  return steps
}

function temporalStepsFromLegacyText(text: string): BrewProtocolStep[] {
  return text
    .split(/;|\n/)
    .map((value) => value.trim())
    .filter(Boolean)
    .map((instruction, index) => {
      const match = instruction.match(timeMassPattern)
      const minutes = match?.[1] ? Number(match[1]) : 0
      const seconds = match?.[2] ? Number(match[2]) : undefined
      const mass = match?.[3] ? Number(match[3].replace(',', '.')) : undefined
      const lower = instruction.toLowerCase()
      const type: BrewProtocolStep['type'] = lower.includes('bloom')
        ? 'bloom'
        : lower.includes('swirl')
          ? 'swirl'
          : lower.includes('agit')
            ? 'agitation'
            : lower.includes('drawdown') || lower.includes('dren')
              ? 'drawdown'
              : mass !== undefined
                ? 'pour'
                : 'prepare'
      return {
        id: `legacy-step-${index + 1}`,
        order: index + 1,
        type,
        title: type === 'pour' ? `Vertido ${index + 1}` : type === 'bloom' ? 'Bloom' : `Etapa ${index + 1}`,
        instruction,
        targetStartSeconds: seconds === undefined ? undefined : minutes * 60 + seconds,
        targetEndMassGrams: mass,
        requiresManualStartConfirmation: true,
        requiresManualEndConfirmation: ['pour', 'bloom', 'drawdown'].includes(type),
        requiresMassCheckpoint: mass !== undefined,
      }
    })
}

export function recipeVersionToBrewProtocol(version: RecipeVersion, recipe: Recipe): BrewProtocol {
  const structured = normalizeRecipeSteps(version.steps ?? version.parameters.steps ?? [])
  const steps = structured?.length
    ? structured.map((step) => ({
        ...step,
        requiresManualStartConfirmation: true,
        requiresManualEndConfirmation: ['bloom', 'pour', 'drawdown', 'release', 'finish'].includes(step.type),
        requiresMassCheckpoint: step.targetEndMassGrams !== undefined,
      }))
    : version.parameters.pourPattern?.length
    ? temporalStepsFromPours(version.parameters.pourPattern, version.parameters.brewTimeSeconds)
    : [{
        id: 'legacy-recipe-timer', order: 1, type: 'prepare' as const, title: 'Preparación',
        instruction: 'Sigue la receta y usa el temporizador. Esta versión no define etapas temporales.',
        targetEndSeconds: version.parameters.brewTimeSeconds,
        requiresManualStartConfirmation: true, requiresManualEndConfirmation: true,
      }]
  return {
    id: `protocol-${version.id}`,
    recipeId: recipe.id,
    recipeVersionId: version.id,
    method: version.method || version.parameters.method || recipe.method,
    title: version.title || recipe.title,
    objective: version.objective || recipe.objective,
    coffeeDoseGrams: version.coffeeDoseGrams ?? version.parameters.coffeeDoseGrams,
    totalWaterGrams: version.totalWaterGrams ?? version.parameters.waterInputGrams,
    waterTemperatureC: version.targetTemperatureC ?? version.parameters.waterTemperatureC,
    targetDurationSeconds: version.targetTotalTimeSeconds ?? version.parameters.brewTimeSeconds,
    steps,
    schemaVersion: 1,
  }
}

export function legacyCafeLogToBrewProtocol(log: CafeLog): BrewProtocol {
  const instructions = log.pours || log.recipeText || 'Sigue las instrucciones de tu receta.'
  return {
    id: `protocol-legacy-${log.id}`,
    recipeId: `legacy-cafelog-${log.id}`,
    recipeVersionId: `legacy-cafelog-${log.id}`,
    method: log.method,
    title: `Receta de ${log.coffeeName}`,
    coffeeDoseGrams: log.coffeeDose,
    totalWaterGrams: log.waterAmount,
    waterTemperatureC: log.temperature || undefined,
    targetDurationSeconds: log.brewTimeSeconds || undefined,
    steps: temporalStepsFromLegacyText(instructions),
    schemaVersion: 1,
  }
}
