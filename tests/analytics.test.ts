import { describe, expect, it } from 'vitest'
import {
  calculateExtractionYield,
  calculateRatio,
  classifyEvidence,
  communityOutcome,
  compareBrewAttempts,
  containsCausalClaim,
  dataQualityScore,
  interquartileRange,
  interpretBrewDiff,
  limitAnalysisSample,
  mean,
  median,
  medianAbsoluteDeviation,
  quantile,
  recipeReproducibility,
} from '@/analytics'
import { legacyCafeLogToBrewAttempt } from '@/adapters/legacyCafeLogToBrewAttempt'
import type { BrewAttempt, CafeLog, RecipeReplication } from '@/types'

const attempt = (overrides: Partial<BrewAttempt> = {}): BrewAttempt => ({
  id: 'attempt-1',
  userId: 'user-a',
  coffeeId: 'coffee-a',
  coffeeLotId: 'lot-a',
  activeBagId: 'bag-a',
  method: 'V60',
  coffeeDoseGrams: 15,
  waterInputGrams: 250,
  ratioWaterPerCoffee: 16.67,
  waterTemperatureC: 94,
  brewTimeSeconds: 162,
  grinderBrand: 'Comandante',
  grinderModel: 'C40',
  grindSettingRaw: '18 clicks',
  filterModel: '02 blanco',
  waterSource: 'Filtrada',
  overallPreference: 3.6,
  sweetness: 3,
  acidity: 5,
  body: 3,
  balance: 3,
  astringency: 2,
  flavorFamilies: ['Cítrico'],
  descriptors: ['Pomelo'],
  defects: [],
  visibility: 'public',
  status: 'published',
  source: 'original',
  dataOrigin: 'native',
  schemaVersion: 1,
  ...overrides,
})

describe('analítica descriptiva y mediciones', () => {
  it('calcula media, mediana, cuartiles, IQR y MAD de forma determinística', () => {
    const values = [1, 2, 3, 4, 9]
    expect(mean(values)).toBe(3.8)
    expect(median(values)).toBe(3)
    expect(quantile(values, 0.25)).toBe(2)
    expect(interquartileRange(values)).toBe(2)
    expect(medianAbsoluteDeviation(values)).toBe(1)
  })

  it('calcula ratio y Extraction Yield interpretando TDS como porcentaje', () => {
    expect(calculateRatio(15, 250)).toBe(16.67)
    expect(calculateExtractionYield(220, 1.35, 15)).toBe(19.8)
    expect(calculateExtractionYield(undefined, 1.35, 15)).toBeNull()
  })
})

describe('diff, comparabilidad e interpretación', () => {
  it('distingue variables controladas, modificadas y cambios sensoriales', () => {
    const current = attempt({
      id: 'attempt-2',
      parentAttemptId: 'attempt-1',
      waterTemperatureC: 92,
      overallPreference: 4.3,
      sweetness: 5,
      acidity: 4,
    })
    const diff = compareBrewAttempts(attempt(), current)
    expect(diff.modifiedVariables.map((item) => item.field)).toEqual(['waterTemperatureC'])
    expect(diff.controlledVariables.some((item) => item.field === 'coffeeDoseGrams')).toBe(true)
    expect(diff.overallChanges[0]?.absoluteChange).toBe(0.7)
    expect(diff.comparabilityLevel).toBe('high')
    expect(interpretBrewDiff(diff)).toContain('coincidió')
  })

  it('marca lotes diferentes como no comparables y no afirma causalidad', () => {
    const diff = compareBrewAttempts(attempt(), attempt({ id: 'other', coffeeLotId: 'lot-b' }))
    const text = interpretBrewDiff(diff)
    expect(diff.comparabilityLevel).toBe('not_comparable')
    expect(containsCausalClaim(text)).toBe(false)
    expect(containsCausalClaim('La temperatura causó el resultado.')).toBe(true)
  })

  it('identifica factores confundentes cuando cambian varias variables', () => {
    const diff = compareBrewAttempts(
      attempt(),
      attempt({
        id: 'other',
        method: 'AeroPress',
        grinderModel: 'Otro',
        waterInputGrams: 220,
        waterTemperatureC: 88,
      }),
    )
    expect(diff.comparabilityLevel).toBe('low')
    expect(diff.confoundingFactors.length).toBeGreaterThan(1)
  })
})

describe('agregación, evidencia y calidad', () => {
  it('agrega primero por usuario para evitar pseudorreplicación', () => {
    const records = [
      attempt({ id: 'a1', overallPreference: 1 }),
      attempt({ id: 'a2', overallPreference: 5 }),
      attempt({ id: 'b1', userId: 'user-b', overallPreference: 5 }),
    ]
    const result = communityOutcome(records)
    expect(result.users).toBe(2)
    expect(result.preparations).toBe(3)
    expect(result.median).toBe(4)
  })

  it('aplica umbrales configurables sin asignar robustez solo por cantidad', () => {
    expect(classifyEvidence({ independentUsers: 1, comparablePreparations: 1, contexts: 1 })).toBe(
      'individual_observation',
    )
    expect(classifyEvidence({ independentUsers: 1, comparablePreparations: 5, contexts: 1 })).toBe(
      'personal_pattern',
    )
    expect(
      classifyEvidence({
        independentUsers: 20,
        comparablePreparations: 30,
        contexts: 1,
        normalizedDispersion: 0.2,
        acceptableComparability: true,
      }),
    ).toBe('community_moderate')
    expect(
      classifyEvidence({
        independentUsers: 80,
        comparablePreparations: 100,
        contexts: 1,
        normalizedDispersion: 0.1,
        acceptableComparability: true,
        completeEnough: true,
      }),
    ).not.toBe('community_robust')
  })

  it('explica calidad y límites de muestra', () => {
    const quality = dataQualityScore(attempt())
    expect(quality.level).toBe('reproducible')
    expect(quality.suggestions.length).toBeGreaterThan(0)
    expect(limitAnalysisSample([1, 2, 3], 2)).toMatchObject({ items: [1, 2], truncated: true, limit: 2 })
  })
})

describe('recetas y compatibilidad heredada', () => {
  it('calcula replicación mostrando numerador, denominador y criterio', () => {
    const records: RecipeReplication[] = [
      {
        id: 'r1',
        recipeId: 'recipe',
        recipeVersionId: 'v1',
        originalAuthorId: 'author',
        replicatingUserId: 'a',
        brewAttemptId: 'a1',
        replicationType: 'exact',
        comparability: 'high',
        achievedObjective: true,
        changedFields: [],
        schemaVersion: 1,
      },
      {
        id: 'r2',
        recipeId: 'recipe',
        recipeVersionId: 'v1',
        originalAuthorId: 'author',
        replicatingUserId: 'b',
        brewAttemptId: 'b1',
        replicationType: 'adapted',
        comparability: 'medium',
        achievedObjective: false,
        changedFields: ['waterTemperatureC'],
        schemaVersion: 1,
      },
    ]
    const result = recipeReproducibility(records, 4)
    expect(result).toMatchObject({
      users: 2,
      replications: 2,
      exact: 1,
      adapted: 1,
      replicationRate: 50,
      favorableRate: 50,
    })
  })

  it('migra solo datos existentes, conserva referencia y no inventa mediciones', () => {
    const legacy = {
      id: 'legacy-1',
      userId: 'a',
      username: 'a',
      userDisplayName: 'A',
      userAvatarUrl: null,
      coffeeId: 'coffee',
      coffeeName: 'Café',
      roasterId: 'r',
      roasterName: 'R',
      method: 'V60',
      brewedAt: '2026-07-14',
      coffeeDose: 0,
      waterAmount: 0,
      ratio: 0,
      temperature: 0,
      brewTimeSeconds: 0,
      recipeText: '',
      tastingMode: 'simple',
      activeBagId: null,
      blindTasting: false,
      overallRating: 4,
      repurchase: true,
      sweetness: 4,
      acidity: 3,
      body: 3,
      intensity: 3,
      fermentation: 1,
      flavorFamilies: [],
      descriptors: [],
      personalNotes: '',
      parentCafeLogId: null,
      rootCafeLogId: null,
      replicationType: null,
      isPreferredRecipe: false,
      experimentId: null,
      experimentOption: null,
      visibility: 'public',
      status: 'published',
    } as CafeLog
    const migrated = legacyCafeLogToBrewAttempt(legacy)
    expect(migrated).toMatchObject({
      legacyCafeLogId: 'legacy-1',
      source: 'legacy',
      dataOrigin: 'legacy',
      dataCompleteness: 'basic',
      schemaVersion: 1,
    })
    expect(migrated).not.toHaveProperty('coffeeDoseGrams')
    expect(migrated).not.toHaveProperty('extractionYieldPercent')
  })
})
