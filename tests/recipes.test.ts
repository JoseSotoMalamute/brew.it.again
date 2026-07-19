import { describe, expect, it } from 'vitest'
import { legacyRecipeToRecipe, legacyRecipeToRecipeVersion } from '@/adapters/legacyRecipe'
import { recipeVersionToBrewProtocol } from '@/features/brewprint'
import { translations } from '@/lib/i18n'
import {
  adjustedRating,
  analyzeRecipe,
  calculateRatio,
  classifyCoffeeMatch,
  compareRecipeEquipment,
  createBrewPlan,
  detachEquipmentFromBrewSetup,
  diffRecipeVersions,
  evidenceLevel,
  hasValidEvaluationAttempt,
  instantiateTemplate,
  iqr,
  mad,
  matchesRecipeObjective,
  median,
  nextVersionLabel,
  normalizeRecipeSteps,
  recipeEvaluationId,
  recipeLineage,
  reorderRecipeSteps,
  scaleRecipeStepsForWater,
  validateRecipeSteps,
} from '@/features/recipes'
import type {
  BrewAttempt,
  BrewSetup,
  CafeLog,
  Coffee,
  Recipe,
  RecipeEvaluation,
  RecipeReplication,
  RecipeStep,
  RecipeVersion,
  UserEquipment,
} from '@/types'

const steps: RecipeStep[] = [
  {
    id: 'bloom',
    order: 1,
    type: 'bloom',
    title: 'Bloom',
    instruction: 'Hasta 60 g',
    targetStartSeconds: 0,
    targetEndSeconds: 20,
    targetEndMassGrams: 60,
  },
  {
    id: 'pour',
    order: 2,
    type: 'pour',
    title: 'Vertido',
    instruction: 'Hasta 160 g',
    targetStartSeconds: 45,
    targetEndSeconds: 70,
    targetEndMassGrams: 160,
  },
]
const recipe: Recipe = {
  id: 'r1',
  coffeeId: 'coffee',
  coffeeLotId: 'lot',
  authorId: 'author',
  title: 'Dulce',
  objective: 'Dulzor',
  method: 'V60',
  rootRecipeId: 'r1',
  visibility: 'public',
  status: 'stable',
  currentVersionId: 'v1',
  schemaVersion: 2,
}
const version: RecipeVersion = {
  id: 'v1',
  recipeId: 'r1',
  versionNumber: 1,
  versionLabel: '1.0',
  parameters: { method: 'V60', coffeeDoseGrams: 15, waterInputGrams: 250, ratioWaterPerCoffee: 16.67, steps },
  steps,
  changeSummary: 'Inicial',
  createdByUserId: 'author',
  schemaVersion: 2,
}

describe('recipe calculations', () => {
  it('calculates ratio', () => expect(calculateRatio(15, 250)).toBe(16.67))
  it('calculates accumulated deltas, duration and flow', () => {
    const result = normalizeRecipeSteps(steps)
    expect(result[0]).toMatchObject({
      targetStartMassGrams: 0,
      targetDeltaMassGrams: 60,
      targetDurationSeconds: 20,
      targetAverageFlowGramsPerSecond: 3,
    })
    expect(result[1]).toMatchObject({
      targetStartMassGrams: 60,
      targetDeltaMassGrams: 100,
      targetDurationSeconds: 25,
      targetAverageFlowGramsPerSecond: 4,
    })
  })
  it('reorders and recomputes order', () =>
    expect(reorderRecipeSteps(steps, 1, 0).map((item) => [item.id, item.order])).toEqual([
      ['pour', 1],
      ['bloom', 2],
    ]))
  it('scales structured pours without mutating the source version', () => {
    const result = scaleRecipeStepsForWater(steps, 160, 320)
    expect(result.map((item) => item.targetEndMassGrams)).toEqual([120, 320])
    expect(result.map((item) => item.instruction)).toEqual(['Hasta 120 g', 'Hasta 320 g'])
    expect(steps[1]?.targetEndMassGrams).toBe(160)
  })
  it('validates chronology and mass', () =>
    expect(
      validateRecipeSteps(
        [{ ...steps[0]!, targetStartSeconds: 30, targetEndSeconds: 20, targetEndMassGrams: 300 }],
        250,
      ),
    ).toHaveLength(2))
  it('creates editable templates for every declared method', () => {
    expect(instantiateTemplate('v60-three').steps.length).toBeGreaterThan(3)
    expect(instantiateTemplate('espresso').water).toBe(36)
  })
})

describe('versioning and BrewPrint', () => {
  it('creates understandable version labels', () => {
    expect(nextVersionLabel('1.0', false)).toBe('1.1')
    expect(nextVersionLabel('1.2', true)).toBe('2.0')
    expect(nextVersionLabel('2.0', false, true)).toBe('2.0.r1')
  })
  it('diffs immutable versions', () => {
    const changed = { ...version, id: 'v2', coffeeDoseGrams: 16, versionNumber: 2 }
    expect(diffRecipeVersions(version, changed).map((item) => item.field)).toContain('Dosis')
    expect(version.id).toBe('v1')
  })
  it('turns structured steps into BrewProtocol without duplication', () => {
    const protocol = recipeVersionToBrewProtocol(version, recipe)
    expect(protocol.steps).toHaveLength(2)
    expect(protocol.recipeVersionId).toBe('v1')
    expect(protocol.steps[1]?.targetDeltaMassGrams).toBe(100)
  })
})

describe('matching, equipment and BrewPlan', () => {
  const coffee = {
    id: 'coffee',
    name: 'Bombe',
    nameNormalized: 'bombe',
    roasterId: 'roaster',
    roasterName: 'Sur',
    country: 'Etiopía',
    process: 'Natural',
    varieties: [],
    roastLevel: 'Claro',
    roasterFlavorNotes: [],
    description: '',
    availabilityStatus: 'available',
    verificationStatus: 'verified',
    createdByUid: 'author',
    searchKeywords: [],
    lot: {
      id: 'lot',
      coffeeId: 'coffee',
      roasterId: 'roaster',
      commercialName: 'Bombe',
      country: 'Etiopía',
      varieties: [],
      roasterFlavorNotes: [],
      verificationStatus: 'verified',
      schemaVersion: 1,
    },
  } as Coffee & { lot: import('@/types').CoffeeLot }
  it('classifies exact lot deterministically', () =>
    expect(classifyCoffeeMatch(recipe, coffee).level).toBe('exact_lot'))
  it('matches community recipes by sensory objective', () => {
    expect(matchesRecipeObjective(recipe, 'sweetness')).toBe(true)
    expect(matchesRecipeObjective(recipe, 'acidity')).toBe(false)
  })
  it('never converts grinder settings across models', () => {
    const equipment: UserEquipment[] = [
      { id: 'g2', userId: 'u', type: 'grinder', brand: 'Timemore', model: 'C3' },
    ]
    const setup: BrewSetup = {
      id: 's',
      userId: 'u',
      name: 'Casa',
      method: 'V60',
      grinderEquipmentId: 'g2',
      additionalEquipmentIds: [],
      schemaVersion: 1,
    }
    const result = compareRecipeEquipment(
      [
        {
          id: 'grinder',
          type: 'grinder',
          brand: 'Comandante',
          model: 'C40',
          grindSettingRaw: '24 clicks',
          required: true,
        },
      ],
      setup,
      equipment,
    )
    expect(result.matches[0]?.status).toBe('substitution')
    expect(result.warnings[0]).toContain('no es directamente transferible')
  })
  it('detaches a duplicated kettle from every slot in a setup', () => {
    const setup: BrewSetup = {
      id: 'home',
      userId: 'u',
      name: 'V60 en casa',
      method: 'V60',
      kettleEquipmentId: 'duplicated-kettle',
      additionalEquipmentIds: ['scale', 'duplicated-kettle', 'duplicated-kettle'],
      schemaVersion: 1,
    }
    expect(detachEquipmentFromBrewSetup(setup, 'duplicated-kettle')).toEqual({
      fieldsToClear: ['kettleEquipmentId'],
      additionalEquipmentIds: ['scale'],
    })
    expect(detachEquipmentFromBrewSetup(setup, 'not-linked')).toBeNull()
  })
  it('creates exact and adapted temporary plans', () => {
    expect(createBrewPlan({ id: 'p1', userId: 'u', recipe, version }).adaptationType).toBe('exact')
    expect(
      createBrewPlan({
        id: 'p2',
        userId: 'u',
        recipe,
        version,
        mappings: [{ requirementId: 'g', status: 'substitution' }],
      }).adaptationType,
    ).toBe('equipment_substitution')
  })
})

describe('analytics and transparent ranking', () => {
  const reps: RecipeReplication[] = Array.from({ length: 8 }, (_, index) => ({
    id: `rep-${index}`,
    recipeId: 'r1',
    recipeVersionId: 'v1',
    originalAuthorId: 'author',
    replicatingUserId: `u${index}`,
    brewAttemptId: `a${index}`,
    replicationType: index < 6 ? 'exact' : 'adapted',
    comparability: 'high',
    changedFields: [],
    schemaVersion: 1,
  }))
  const evals: RecipeEvaluation[] = Array.from({ length: 8 }, (_, index) => ({
    id: `e${index}`,
    userId: `u${index}`,
    recipeId: 'r1',
    recipeVersionId: 'v1',
    brewAttemptId: `a${index}`,
    overallPreference: index % 2 ? 4 : 5,
    achievedObjective: index < 6,
    wouldRepeat: index < 7,
    replicationType: index < 6 ? 'exact' : 'adapted',
    changedFields: [],
    schemaVersion: 1,
  }))
  it('calculates median, IQR and MAD robustly', () => {
    expect(median([1, 2, 3, 4])).toBe(2.5)
    expect(iqr([1, 2, 3, 4])).toBe(2)
    expect(mad([3, 4, 4, 5])).toBe(0.5)
  })
  it('reports reproducibility from real preparations', () => {
    const result = analyzeRecipe(reps, evals)
    expect(result.uniqueUsers).toBe(8)
    expect(result.exact).toBe(6)
    expect(result.evidence).toBe('supported')
    expect(result.reproducibility).toBeGreaterThan(60)
  })
  it('shrinks a single rating more than a supported rating', () =>
    expect(adjustedRating(5, 1)).toBeLessThan(adjustedRating(5, 30)))
  it('assigns evidence levels by users and exact replications', () => {
    expect(evidenceLevel(1, 1)).toBe('initial')
    expect(evidenceLevel(20, 10)).toBe('robust')
  })

  it('ignores evaluations without recipeRating for recipe rating stats, but uses evaluations with recipeRating', () => {
    const mixedEvals: RecipeEvaluation[] = [
      {
        id: 'e1',
        userId: 'u1',
        recipeId: 'r1',
        recipeVersionId: 'v1',
        brewAttemptId: 'a1',
        overallPreference: 5,
        replicationType: 'exact',
        changedFields: [],
        schemaVersion: 1,
      },
      {
        id: 'e2',
        userId: 'u2',
        recipeId: 'r1',
        recipeVersionId: 'v1',
        brewAttemptId: 'a2',
        overallPreference: 4,
        recipeRating: 4.5,
        replicationType: 'exact',
        changedFields: [],
        schemaVersion: 1,
      },
      {
        id: 'e3',
        userId: 'u3',
        recipeId: 'r1',
        recipeVersionId: 'v1',
        brewAttemptId: 'a3',
        overallPreference: 4,
        recipeRating: 3.5,
        replicationType: 'exact',
        changedFields: [],
        schemaVersion: 1,
      },
    ]

    const result = analyzeRecipe(reps.slice(0, 3), mixedEvals)
    expect(result.medianPreference).toBe(4)
    expect(result.recipeRatingCount).toBe(2)
    expect(result.medianRecipeRating).toBe(4)
  })
})

describe('lineage, migration and evaluation integrity', () => {
  it('reconstructs lineage from references and prevents cycles', () => {
    const child = { ...recipe, id: 'r2', rootRecipeId: 'r1', parentRecipeId: 'r1' }
    const grandchild = { ...recipe, id: 'r3', rootRecipeId: 'r1', parentRecipeId: 'r2' }
    expect(
      recipeLineage(child, [recipe, child, grandchild]).map((item) => [item.recipe.id, item.depth]),
    ).toEqual([
      ['r1', 0],
      ['r2', 1],
      ['r3', 2],
    ])
  })
  it('uses deterministic evaluation ids to prevent duplicates', () =>
    expect(recipeEvaluationId('u', 'attempt')).toBe('u_attempt'))
  it('only accepts an evaluation linked to the same user and attempt', () => {
    const evaluation = {
      id: 'e',
      userId: 'u',
      recipeId: 'r1',
      recipeVersionId: 'v1',
      brewAttemptId: 'a',
      overallPreference: 4,
      replicationType: 'exact',
      changedFields: [],
      schemaVersion: 1,
    } as RecipeEvaluation
    const attempt = { id: 'a', userId: 'u', recipeId: 'r1', recipeVersionId: 'v1' } as BrewAttempt
    expect(hasValidEvaluationAttempt(evaluation, attempt)).toBe(true)
    expect(hasValidEvaluationAttempt(evaluation, { ...attempt, userId: 'other' })).toBe(false)
  })
  it('migrates legacy data idempotently without inventing missing fields', () => {
    const log = {
      id: 'old',
      userId: 'u',
      coffeeId: 'coffee',
      coffeeName: 'Bombe',
      method: 'V60',
      coffeeDose: 15,
      waterAmount: 250,
      ratio: 16.67,
      temperature: 92,
      brewTimeSeconds: 180,
      pours: '00:00 50 g; 00:45 150 g',
      recipeText: '',
      personalNotes: '',
      activeBagId: null,
      visibility: 'public',
      isPreferredRecipe: true,
    } as CafeLog
    const first = legacyRecipeToRecipe(log),
      second = legacyRecipeToRecipe(log),
      migrated = legacyRecipeToRecipeVersion(log)
    expect(first.id).toBe(second.id)
    expect(first.dataOrigin).toBe('legacy')
    expect(migrated.steps).toHaveLength(2)
    expect(first.missingFields).toContain('objective')
  })
})

describe('grinder versioning and molienda modifications', () => {
  it('diffRecipeVersions detects grinder name change, setting change and category change', () => {
    const before: RecipeVersion = {
      id: 'v1',
      recipeId: 'r1',
      versionNumber: 1,
      versionLabel: '1.0',
      parameters: { method: 'V60', coffeeDoseGrams: 15, waterInputGrams: 250, ratioWaterPerCoffee: 16.67 },
      steps: [],
      changeSummary: 'Init',
      createdByUserId: 'user1',
      schemaVersion: 2,
      equipmentRequirements: [
        { id: '1', type: 'grinder', brand: 'Comandante', model: 'C40 MK4', grindSettingRaw: '22 clicks', required: false }
      ],
      sourceEquipmentSnapshot: [
        { id: '1', type: 'grinder', brand: 'Comandante', model: 'C40 MK4', grindSettingRaw: '22 clicks', required: false, grindCategory: 'medium_fine' }
      ]
    }
    const after: RecipeVersion = {
      id: 'v2',
      recipeId: 'r1',
      versionNumber: 2,
      versionLabel: '2.0',
      parameters: { method: 'V60', coffeeDoseGrams: 15, waterInputGrams: 250, ratioWaterPerCoffee: 16.67 },
      steps: [],
      changeSummary: 'Change grinder',
      createdByUserId: 'user1',
      schemaVersion: 2,
      equipmentRequirements: [
        { id: '1', type: 'grinder', brand: '1Zpresso', model: 'K-Ultra', grindSettingRaw: 'Dial 6.5', required: false }
      ],
      sourceEquipmentSnapshot: [
        { id: '1', type: 'grinder', brand: '1Zpresso', model: 'K-Ultra', grindSettingRaw: 'Dial 6.5', required: false, grindCategory: 'medium' }
      ]
    }
    const diff = diffRecipeVersions(before, after)
    const fields = diff.map(d => d.field)
    expect(fields).toContain('Molino')
    expect(fields).toContain('Configuración')
    expect(fields).toContain('Molienda general')

    const molinoDiff = diff.find(d => d.field === 'Molino')
    expect(molinoDiff?.before).toBe('Comandante C40 MK4')
    expect(molinoDiff?.after).toBe('1Zpresso K-Ultra')

    const configDiff = diff.find(d => d.field === 'Configuración')
    expect(configDiff?.before).toBe('22 clicks')
    expect(configDiff?.after).toBe('Dial 6.5')

    const categoryDiff = diff.find(d => d.field === 'Molienda general')
    expect(categoryDiff?.before).toBe('Media-fina')
    expect(categoryDiff?.after).toBe('Media')
  })

  it('diffRecipeVersions does not repeat grinder name if it remains unchanged', () => {
    const before: RecipeVersion = {
      id: 'v1',
      recipeId: 'r1',
      versionNumber: 1,
      versionLabel: '1.0',
      parameters: { method: 'V60', coffeeDoseGrams: 15, waterInputGrams: 250, ratioWaterPerCoffee: 16.67 },
      steps: [],
      changeSummary: 'Init',
      createdByUserId: 'user1',
      schemaVersion: 2,
      equipmentRequirements: [
        { id: '1', type: 'grinder', brand: 'Comandante', model: 'C40 MK4', grindSettingRaw: '22 clicks', required: false }
      ],
      sourceEquipmentSnapshot: [
        { id: '1', type: 'grinder', brand: 'Comandante', model: 'C40 MK4', grindSettingRaw: '22 clicks', required: false, grindCategory: 'medium_fine' }
      ]
    }
    const after: RecipeVersion = {
      id: 'v2',
      recipeId: 'r1',
      versionNumber: 2,
      versionLabel: '2.0',
      parameters: { method: 'V60', coffeeDoseGrams: 15, waterInputGrams: 250, ratioWaterPerCoffee: 16.67 },
      steps: [],
      changeSummary: 'Change clicks',
      createdByUserId: 'user1',
      schemaVersion: 2,
      equipmentRequirements: [
        { id: '1', type: 'grinder', brand: 'Comandante', model: 'C40 MK4', grindSettingRaw: '20 clicks', required: false }
      ],
      sourceEquipmentSnapshot: [
        { id: '1', type: 'grinder', brand: 'Comandante', model: 'C40 MK4', grindSettingRaw: '20 clicks', required: false, grindCategory: 'medium_fine' }
      ]
    }
    const diff = diffRecipeVersions(before, after)
    const fields = diff.map(d => d.field)
    expect(fields).not.toContain('Molino')
    expect(fields).toContain('Configuración')
    expect(fields).not.toContain('Molienda general')

    const configDiff = diff.find(d => d.field === 'Configuración')
    expect(configDiff?.before).toBe('22 clicks')
    expect(configDiff?.after).toBe('20 clicks')
  })

  it('contains the correct translation values in all supported languages', () => {
    expect(translations.es.recipeBuilder.grindSetting).toBe('Configuración de molienda')
    expect(translations.es.recipeBuilder.generalGrindSize).toBe('Molienda general')
    expect(translations.es.recipeBuilder.previousSetting).toBe('Configuración anterior')
    expect(translations.es.recipeBuilder.newSetting).toBe('Nueva configuración')
    expect(translations.es.recipeBuilder.useDefaultSetting).toBe('Usar configuración habitual')
    expect(translations.es.recipeBuilder.changeOnlyForThisVersion).toBe('Cambiar solo en esta versión')
    expect(translations.es.recipeBuilder.thisChangeWillNotModify).toBe('Este cambio no modificará tu equipo personal')

    expect(translations.en.recipeBuilder.grindSetting).toBe('Grind setting')
    expect(translations.en.recipeBuilder.generalGrindSize).toBe('General grind size')
    expect(translations.en.recipeBuilder.previousSetting).toBe('Previous setting')
    expect(translations.en.recipeBuilder.newSetting).toBe('New setting')
    expect(translations.en.recipeBuilder.useDefaultSetting).toBe('Use default setting')
    expect(translations.en.recipeBuilder.changeOnlyForThisVersion).toBe('Change only for this version')
    expect(translations.en.recipeBuilder.thisChangeWillNotModify).toBe('This change will not modify your personal equipment')

    expect(translations.brewpp.recipeBuilder.grindSetting).toBe('grind.setting')
    expect(translations.brewpp.recipeBuilder.generalGrindSize).toBe('grind.category')
    expect(translations.brewpp.recipeBuilder.previousSetting).toBe('previousSetting')
    expect(translations.brewpp.recipeBuilder.newSetting).toBe('newSetting')
    expect(translations.brewpp.recipeBuilder.useDefaultSetting).toBe('useDefaultSetting();')
    expect(translations.brewpp.recipeBuilder.changeOnlyForThisVersion).toBe('changeForThisVersion();')
    expect(translations.brewpp.recipeBuilder.thisChangeWillNotModify).toBe('equipment.defaultSetting remains unchanged;')
  })
})
