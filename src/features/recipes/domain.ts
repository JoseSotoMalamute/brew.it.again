import type {
  BrewAttempt,
  BrewPlan,
  BrewSetup,
  Coffee,
  CoffeeLot,
  EquipmentMapping,
  Recipe,
  RecipeEquipmentRequirement,
  RecipeEvaluation,
  RecipeParameterOverride,
  RecipeReplication,
  RecipeStep,
  RecipeVersion,
  UserEquipment,
} from '@/types'

export const MAX_RECIPE_STEPS = 32

export function calculateRatio(coffeeGrams: number, waterGrams: number) {
  return coffeeGrams > 0 && waterGrams >= 0 ? Number((waterGrams / coffeeGrams).toFixed(2)) : 0
}

export function normalizeRecipeSteps(input: RecipeStep[]): RecipeStep[] {
  let previousMass = 0
  return input.slice(0, MAX_RECIPE_STEPS).map((raw, index) => {
    const startMass = raw.targetStartMassGrams ?? previousMass
    const endMass = raw.targetEndMassGrams
    const delta = endMass === undefined ? raw.targetDeltaMassGrams : Number((endMass - startMass).toFixed(2))
    const duration =
      raw.targetDurationSeconds ??
      (raw.targetStartSeconds !== undefined && raw.targetEndSeconds !== undefined
        ? Math.max(0, raw.targetEndSeconds - raw.targetStartSeconds)
        : undefined)
    const flow =
      delta !== undefined && duration && duration > 0 ? Number((delta / duration).toFixed(2)) : undefined
    if (endMass !== undefined) previousMass = endMass
    return {
      ...raw,
      id: raw.id || `step-${index + 1}`,
      order: index + 1,
      targetStartMassGrams:
        endMass === undefined && raw.targetStartMassGrams === undefined ? undefined : startMass,
      targetDeltaMassGrams: delta,
      targetDurationSeconds: duration,
      targetAverageFlowGramsPerSecond: flow,
    }
  })
}

export function reorderRecipeSteps(steps: RecipeStep[], from: number, to: number) {
  const next = [...steps]
  const [item] = next.splice(from, 1)
  if (!item) return normalizeRecipeSteps(next)
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item)
  return normalizeRecipeSteps(next)
}

export function scaleRecipeStepsForWater(
  steps: RecipeStep[],
  previousWaterGrams: number,
  nextWaterGrams: number,
) {
  if (previousWaterGrams <= 0 || nextWaterGrams <= 0 || previousWaterGrams === nextWaterGrams)
    return normalizeRecipeSteps(steps)
  const factor = nextWaterGrams / previousWaterGrams
  const scaled = (value: number | undefined) =>
    value === undefined ? undefined : Number((value * factor).toFixed(2))
  return normalizeRecipeSteps(
    steps.map((step) => {
      const declaredMasses = new Set(
        [step.targetStartMassGrams, step.targetEndMassGrams, step.targetDeltaMassGrams].filter(
          (value): value is number => value !== undefined,
        ),
      )
      const instruction = step.instruction.replace(/(\d+(?:[.,]\d+)?)\s*g\b/gi, (match, value: string) => {
        const mass = Number(value.replace(',', '.'))
        return declaredMasses.has(mass) ? `${scaled(mass)} g` : match
      })
      return {
        ...step,
        instruction,
        targetStartMassGrams: scaled(step.targetStartMassGrams),
        targetEndMassGrams: scaled(step.targetEndMassGrams),
        targetDeltaMassGrams: scaled(step.targetDeltaMassGrams),
      }
    }),
  )
}

export type RecipeObjectiveFilter = '' | 'sweetness' | 'acidity' | 'clarity' | 'body' | 'balance' | 'fruit'

const objectiveKeywords: Record<Exclude<RecipeObjectiveFilter, ''>, string[]> = {
  sweetness: ['dulzor', 'dulce', 'sweet'],
  acidity: ['acidez', 'acido', 'citrico', 'acid', 'bright'],
  clarity: ['claridad', 'limpio', 'clean', 'clarity', 'floral'],
  body: ['cuerpo', 'textura', 'body', 'texture'],
  balance: ['balance', 'equilibr', 'balanced'],
  fruit: ['frutal', 'fruta', 'fruit', 'tropical', 'berry'],
}

const normalizedText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export function matchesRecipeObjective(recipe: Recipe, objective: RecipeObjectiveFilter) {
  if (!objective) return true
  const searchable = normalizedText(`${recipe.title} ${recipe.objective} ${recipe.description ?? ''}`)
  return objectiveKeywords[objective].some((keyword) => searchable.includes(keyword))
}

export function validateRecipeSteps(steps: RecipeStep[], totalWaterGrams?: number) {
  const errors: string[] = []
  if (!steps.length) errors.push('Añade al menos un paso.')
  if (steps.length > MAX_RECIPE_STEPS) errors.push(`Una receta admite hasta ${MAX_RECIPE_STEPS} pasos.`)
  const normalized = normalizeRecipeSteps(steps)
  normalized.forEach((step, index) => {
    if (!step.title.trim() || !step.instruction.trim())
      errors.push(`El paso ${index + 1} necesita título e instrucción.`)
    if ((step.targetEndSeconds ?? 0) < (step.targetStartSeconds ?? 0))
      errors.push(`La cronología del paso ${index + 1} no es válida.`)
    if ((step.targetDeltaMassGrams ?? 0) < 0)
      errors.push(`La masa del paso ${index + 1} no puede retroceder.`)
  })
  const finalMass = [...normalized]
    .reverse()
    .find((step) => step.targetEndMassGrams !== undefined)?.targetEndMassGrams
  if (totalWaterGrams !== undefined && finalMass !== undefined && finalMass > totalWaterGrams)
    errors.push('Los pasos superan el agua total de la receta.')
  return errors
}

export interface RecipeDiff {
  field: string
  before: unknown
  after: unknown
}
export function diffRecipeVersions(before: RecipeVersion, after: RecipeVersion): RecipeDiff[] {
  const categoryLabels: Record<string, string> = {
    extra_fine: 'Extra fina',
    fine: 'Fina',
    medium_fine: 'Media-fina',
    medium: 'Media',
    medium_coarse: 'Media-gruesa',
    coarse: 'Gruesa',
    very_coarse: 'Muy gruesa',
  }

  const beforeGrinder = before.sourceEquipmentSnapshot?.find(s => s.type === 'grinder') || before.equipmentRequirements?.find(r => r.type === 'grinder')
  const afterGrinder = after.sourceEquipmentSnapshot?.find(s => s.type === 'grinder') || after.equipmentRequirements?.find(r => r.type === 'grinder')

  const beforeName = beforeGrinder ? `${beforeGrinder.brand || ''} ${beforeGrinder.model || ''}`.trim() : ''
  const afterName = afterGrinder ? `${afterGrinder.brand || ''} ${afterGrinder.model || ''}`.trim() : ''

  const beforeCat = beforeGrinder?.grindCategory || ''
  const afterCat = afterGrinder?.grindCategory || ''

  const beforeSetting = beforeGrinder?.grindSettingRaw || ''
  const afterSetting = afterGrinder?.grindSettingRaw || ''

  const beforeReqsClean = (before.equipmentRequirements ?? before.parameters.equipmentRequirements ?? []).filter(r => r.type !== 'grinder')
  const afterReqsClean = (after.equipmentRequirements ?? after.parameters.equipmentRequirements ?? []).filter(r => r.type !== 'grinder')

  const fields: Array<[string, unknown, unknown]> = [
    ['Dosis', valueOf(before, 'coffeeDoseGrams'), valueOf(after, 'coffeeDoseGrams')],
    ['Agua', valueOf(before, 'totalWaterGrams'), valueOf(after, 'totalWaterGrams')],
    ['Ratio', valueOf(before, 'ratioWaterPerCoffee'), valueOf(after, 'ratioWaterPerCoffee')],
    ['Temperatura', valueOf(before, 'targetTemperatureC'), valueOf(after, 'targetTemperatureC')],
    ['Tiempo', valueOf(before, 'targetTotalTimeSeconds'), valueOf(after, 'targetTotalTimeSeconds')],
    ['Pasos', stepsOf(before), stepsOf(after)],
    ['Equipo', beforeReqsClean, afterReqsClean],
  ]

  const result = fields
    .filter(([, a, b]) => JSON.stringify(a) !== JSON.stringify(b))
    .map(([field, beforeValue, afterValue]) => ({ field, before: beforeValue, after: afterValue }))

  if (beforeCat !== afterCat) {
    result.push({
      field: 'Molienda general',
      before: beforeCat ? (categoryLabels[beforeCat] || beforeCat) : '—',
      after: afterCat ? (categoryLabels[afterCat] || afterCat) : '—',
    })
  }

  if (beforeName !== afterName) {
    result.push({
      field: 'Molino',
      before: beforeName || '—',
      after: afterName || '—',
    })
  }

  if (beforeSetting !== afterSetting) {
    result.push({
      field: 'Configuración',
      before: beforeSetting || '—',
      after: afterSetting || '—',
    })
  }

  return result
}

export function nextVersionLabel(previous: string | undefined, structural: boolean, revision = false) {
  const match = (previous || '1.0').match(/(\d+)\.(\d+)(?:\.r(\d+))?/)
  const major = Number(match?.[1] ?? 1),
    minor = Number(match?.[2] ?? 0),
    rev = Number(match?.[3] ?? 0)
  if (revision) return `${major}.${minor}.r${rev + 1}`
  return structural ? `${major + 1}.0` : `${major}.${minor + 1}`
}

function valueOf(
  version: RecipeVersion,
  key:
    | 'coffeeDoseGrams'
    | 'totalWaterGrams'
    | 'ratioWaterPerCoffee'
    | 'targetTemperatureC'
    | 'targetTotalTimeSeconds',
) {
  const legacyKey = (
    {
      coffeeDoseGrams: 'coffeeDoseGrams',
      totalWaterGrams: 'waterInputGrams',
      ratioWaterPerCoffee: 'ratioWaterPerCoffee',
      targetTemperatureC: 'waterTemperatureC',
      targetTotalTimeSeconds: 'brewTimeSeconds',
    } as const
  )[key]
  return version[key] ?? version.parameters[legacyKey]
}
export function stepsOf(version: RecipeVersion) {
  return normalizeRecipeSteps(version.steps ?? version.parameters.steps ?? [])
}

export type CoffeeMatchLevel =
  'exact_lot' | 'exact_coffee' | 'related_release' | 'similar_profile' | 'method_only'
export interface CoffeeMatch {
  level: CoffeeMatchLevel
  label: string
  score: number
}
export function classifyCoffeeMatch(recipe: Recipe, selected: Coffee & { lot?: CoffeeLot }): CoffeeMatch {
  if (recipe.coffeeLotId && selected.lot?.id === recipe.coffeeLotId)
    return { level: 'exact_lot', label: 'Creada específicamente para este lote.', score: 100 }
  if (recipe.coffeeId === selected.id)
    return { level: 'exact_coffee', label: 'Creada para este café y tostador.', score: 85 }
  const lot = selected.lot
  if (lot && [lot.producer, lot.process, lot.harvestYear].filter(Boolean).length >= 2)
    return { level: 'related_release', label: 'Creada para otra edición relacionada.', score: 65 }
  if (selected.process || selected.country)
    return { level: 'similar_profile', label: 'Café con proceso o perfil similar.', score: 40 }
  return { level: 'method_only', label: 'Receta general para el método.', score: 20 }
}

export type CompatibilityStatus = EquipmentMapping['status']
export interface RecipeEquipmentCompatibility {
  matches: EquipmentMapping[]
  warnings: string[]
  adaptationsRequired: boolean
  level: 'exact' | 'compatible' | 'adaptation_required' | 'incompatible'
}
export function compareRecipeEquipment(
  requirements: RecipeEquipmentRequirement[],
  setup: BrewSetup | undefined,
  equipment: UserEquipment[],
): RecipeEquipmentCompatibility {
  const setupIds = setup
    ? [
        setup.brewerEquipmentId,
        setup.grinderEquipmentId,
        setup.scaleEquipmentId,
        setup.kettleEquipmentId,
        setup.filterEquipmentId,
        ...setup.additionalEquipmentIds,
      ].filter(Boolean)
    : equipment.map((item) => item.id)
  const owned = equipment.filter((item) => setupIds.includes(item.id))
  const matches = requirements.map<EquipmentMapping>((requirement) => {
    const sameType = owned.filter((item) => item.type === requirement.type)
    const exact = sameType.find(
      (item) =>
        normalized(item.brand) === normalized(requirement.brand) &&
        normalized(item.model) === normalized(requirement.model),
    )
    if (exact) return { requirementId: requirement.id, userEquipmentId: exact.id, status: 'exact' }
    if (!sameType.length)
      return {
        requirementId: requirement.id,
        status: requirement.required ? 'incompatible' : 'unknown',
        note: 'No hay un equipo de este tipo en tu configuración.',
      }
    const replacement = sameType[0]!
    const grinderWarning =
      requirement.type === 'grinder' && requirement.grindSettingRaw
        ? 'Molino diferente: el ajuste original no es directamente transferible. Elige tu propio ajuste.'
        : 'Equipo distinto; revisa capacidad y forma de uso.'
    return {
      requirementId: requirement.id,
      userEquipmentId: replacement.id,
      status: 'substitution',
      note: grinderWarning,
    }
  })
  const warnings = matches.flatMap((item) => (item.note ? [item.note] : []))
  const incompatible = matches.some((item) => item.status === 'incompatible')
  const substitution = matches.some((item) => item.status === 'substitution' || item.status === 'unknown')
  return {
    matches,
    warnings,
    adaptationsRequired: substitution || incompatible,
    level: incompatible
      ? 'incompatible'
      : substitution
        ? 'adaptation_required'
        : matches.every((item) => item.status === 'exact')
          ? 'exact'
          : 'compatible',
  }
}

const brewSetupEquipmentFields = [
  'brewerEquipmentId',
  'grinderEquipmentId',
  'scaleEquipmentId',
  'kettleEquipmentId',
  'filterEquipmentId',
] as const

export function detachEquipmentFromBrewSetup(setup: BrewSetup, equipmentId: string) {
  const fieldsToClear = brewSetupEquipmentFields.filter((field) => setup[field] === equipmentId)
  const additionalEquipmentIds = setup.additionalEquipmentIds.filter((id) => id !== equipmentId)
  if (!fieldsToClear.length && additionalEquipmentIds.length === setup.additionalEquipmentIds.length)
    return null
  return { fieldsToClear, additionalEquipmentIds }
}

function normalized(value?: string) {
  return (value ?? '').trim().toLocaleLowerCase()
}

export function createBrewPlan(input: {
  id: string
  userId: string
  recipe: Recipe
  version: RecipeVersion
  activeBagId?: string
  setupId?: string
  mappings?: EquipmentMapping[]
  overrides?: RecipeParameterOverride[]
  adaptedSteps?: RecipeStep[]
}): BrewPlan {
  const mappings = input.mappings ?? [],
    overrides = input.overrides ?? []
  const equipmentChanged = mappings.some(
    (item) => item.status === 'substitution' || item.status === 'incompatible',
  )
  const parametersChanged = overrides.length > 0
  return {
    id: input.id,
    userId: input.userId,
    sourceRecipeId: input.recipe.id,
    sourceRecipeVersionId: input.version.id,
    coffeeId: input.recipe.coffeeId,
    coffeeLotId: input.recipe.coffeeLotId,
    activeBagId: input.activeBagId,
    setupId: input.setupId,
    equipmentMappings: mappings,
    parameterOverrides: overrides,
    adaptedSteps: normalizeRecipeSteps(input.adaptedSteps ?? stepsOf(input.version)),
    adaptationType:
      equipmentChanged && parametersChanged
        ? 'full_adaptation'
        : equipmentChanged
          ? 'equipment_substitution'
          : parametersChanged
            ? 'parameter_adjustment'
            : 'exact',
    status: 'ready',
    schemaVersion: 1,
  }
}

export function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  if (!sorted.length) return 0
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}
export function iqr(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  if (sorted.length < 4) return 0
  const half = Math.floor(sorted.length / 2)
  return Number(
    (median(sorted.slice(Math.ceil(sorted.length / 2))) - median(sorted.slice(0, half))).toFixed(2),
  )
}
export function mad(values: number[]) {
  const center = median(values)
  return Number(median(values.map((value) => Math.abs(value - center))).toFixed(2))
}
export type EvidenceLevel = 'initial' | 'emerging' | 'supported' | 'robust'
export function evidenceLevel(uniqueUsers: number, exactReplications: number): EvidenceLevel {
  return uniqueUsers >= 20 && exactReplications >= 10
    ? 'robust'
    : uniqueUsers >= 8 && exactReplications >= 4
      ? 'supported'
      : uniqueUsers >= 3
        ? 'emerging'
        : 'initial'
}

export interface RecipeAnalytics {
  preparations: number
  uniqueUsers: number
  exact: number
  adapted: number
  medianPreference: number
  preferenceIqr: number
  preferenceMad: number
  medianRecipeRating: number
  recipeRatingCount: number
  objectiveRate: number
  repeatRate: number
  evidence: EvidenceLevel
  reproducibility: number
}
export function analyzeRecipe(
  replications: RecipeReplication[],
  evaluations: RecipeEvaluation[],
): RecipeAnalytics {
  const uniqueUsers = new Set(replications.map((item) => item.replicatingUserId)).size
  const exact = replications.filter((item) => item.replicationType === 'exact').length
  const preferences = evaluations.map((item) => item.overallPreference).filter(Number.isFinite)
  const recipeRatings = evaluations
    .map((item) => item.recipeRating)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
  const objectiveKnown = evaluations.filter((item) => item.achievedObjective !== undefined)
  const repeatKnown = evaluations.filter((item) => item.wouldRepeat !== undefined)
  const objectiveRate = objectiveKnown.length
    ? objectiveKnown.filter((item) => item.achievedObjective).length / objectiveKnown.length
    : 0
  const consistency = preferences.length ? Math.max(0, 1 - mad(preferences) / 2.5) : 0
  const reproducibility = Math.round(
    100 *
      (0.35 * Math.min(1, uniqueUsers / 8) +
        0.3 * (replications.length ? exact / replications.length : 0) +
        0.25 * objectiveRate +
        0.1 * consistency),
  )
  return {
    preparations: replications.length,
    uniqueUsers,
    exact,
    adapted: replications.length - exact,
    medianPreference: median(preferences),
    preferenceIqr: iqr(preferences),
    preferenceMad: mad(preferences),
    medianRecipeRating: median(recipeRatings),
    recipeRatingCount: recipeRatings.length,
    objectiveRate: Math.round(objectiveRate * 100),
    repeatRate: repeatKnown.length
      ? Math.round((repeatKnown.filter((item) => item.wouldRepeat).length / repeatKnown.length) * 100)
      : 0,
    evidence: evidenceLevel(uniqueUsers, exact),
    reproducibility,
  }
}

export function adjustedRating(rating: number, count: number, communityMean = 3.5, minimumEvidence = 5) {
  return Number(
    (
      (count / (count + minimumEvidence)) * rating +
      (minimumEvidence / (count + minimumEvidence)) * communityMean
    ).toFixed(2),
  )
}

export function recipeEvaluationId(userId: string, brewAttemptId: string) {
  return `${userId}_${brewAttemptId}`
}
export function hasValidEvaluationAttempt(evaluation: RecipeEvaluation, attempt: BrewAttempt) {
  return (
    attempt.userId === evaluation.userId &&
    attempt.id === evaluation.brewAttemptId &&
    attempt.recipeId === evaluation.recipeId &&
    attempt.recipeVersionId === evaluation.recipeVersionId
  )
}

export function recipeLineage(recipe: Recipe, all: Recipe[]) {
  const children = new Map<string, Recipe[]>()
  all.forEach((item) => {
    if (item.parentRecipeId)
      children.set(item.parentRecipeId, [...(children.get(item.parentRecipeId) ?? []), item])
  })
  const visit = (item: Recipe, seen = new Set<string>()): Array<{ recipe: Recipe; depth: number }> => {
    if (seen.has(item.id)) return []
    seen.add(item.id)
    return [
      { recipe: item, depth: 0 },
      ...(children.get(item.id) ?? []).flatMap((child) =>
        visit(child, new Set(seen)).map((entry) => ({ ...entry, depth: entry.depth + 1 })),
      ),
    ]
  }
  return visit(all.find((item) => item.id === recipe.rootRecipeId) ?? recipe)
}
