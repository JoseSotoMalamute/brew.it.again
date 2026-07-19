import type { BrewAttempt } from '@/types'
import type { BrewDiff, BrewVariableChange, ComparabilityLevel } from '@/analytics/domain/types'

type Field = keyof BrewAttempt
const preparationFields: Array<{ field: Field; label: string; numeric?: boolean }> = [
  { field: 'coffeeDoseGrams', label: 'Dosis', numeric: true },
  { field: 'waterInputGrams', label: 'Agua', numeric: true },
  { field: 'ratioWaterPerCoffee', label: 'Ratio', numeric: true },
  { field: 'waterTemperatureC', label: 'Temperatura', numeric: true },
  { field: 'brewTimeSeconds', label: 'Tiempo', numeric: true },
  { field: 'method', label: 'Método' },
  { field: 'brewerBrand', label: 'Marca del dripper' },
  { field: 'brewerModel', label: 'Modelo del dripper' },
  { field: 'grinderBrand', label: 'Marca del molino' },
  { field: 'grinderModel', label: 'Modelo del molino' },
  { field: 'grindSettingRaw', label: 'Ajuste de molienda' },
  { field: 'filterBrand', label: 'Marca del filtro' },
  { field: 'filterModel', label: 'Modelo del filtro' },
  { field: 'waterSource', label: 'Agua' },
  { field: 'agitation', label: 'Agitación' },
  { field: 'daysPostRoast', label: 'Días post-tueste', numeric: true },
]
const sensoryFields: Array<{ field: Field; label: string }> = [
  { field: 'sweetness', label: 'Dulzor' },
  { field: 'acidity', label: 'Acidez' },
  { field: 'bitterness', label: 'Amargor' },
  { field: 'body', label: 'Cuerpo' },
  { field: 'balance', label: 'Balance' },
  { field: 'astringency', label: 'Astringencia' },
  { field: 'cleanliness', label: 'Limpieza' },
  { field: 'aftertaste', label: 'Retrogusto' },
  { field: 'aroma', label: 'Aroma' },
]

function present(value: unknown): value is string | number | boolean {
  return (
    value !== undefined &&
    value !== null &&
    value !== '' &&
    (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
  )
}

function compareField(
  previous: BrewAttempt,
  current: BrewAttempt,
  field: Field,
  label: string,
  numeric = false,
): BrewVariableChange {
  const before = previous[field],
    after = current[field]
  if (!present(before) && !present(after)) return { field, label, kind: 'unavailable' }
  if (!present(before)) return { field, label, current: after as string | number | boolean, kind: 'added' }
  if (!present(after)) return { field, label, previous: before as string | number | boolean, kind: 'removed' }
  if (before === after)
    return {
      field,
      label,
      previous: before,
      current: after,
      kind: 'unchanged',
      ...(numeric ? { absoluteChange: 0 } : {}),
    }
  if (numeric && typeof before === 'number' && typeof after === 'number') {
    const absoluteChange = Number((after - before).toFixed(3))
    return {
      field,
      label,
      previous: before,
      current: after,
      kind: absoluteChange > 0 ? 'increased' : 'decreased',
      absoluteChange,
    }
  }
  return {
    field,
    label,
    previous: before as string | number | boolean,
    current: after as string | number | boolean,
    kind: 'changed',
  }
}

function scoreComparability(
  previous: BrewAttempt,
  current: BrewAttempt,
  changes: BrewVariableChange[],
): { score: number; level: ComparabilityLevel; factors: string[] } {
  if (
    previous.coffeeId !== current.coffeeId ||
    (previous.coffeeLotId && current.coffeeLotId && previous.coffeeLotId !== current.coffeeLotId)
  ) {
    return {
      score: 0,
      level: 'not_comparable',
      factors: ['Las preparaciones corresponden a cafés o lotes distintos.'],
    }
  }
  let score = 100
  const factors: string[] = []
  if (previous.userId !== current.userId) {
    score -= 5
    factors.push('La preparación fue realizada por otra persona.')
  }
  if (previous.activeBagId && current.activeBagId && previous.activeBagId !== current.activeBagId) {
    score -= 18
    factors.push('Se usaron bolsas distintas.')
  }
  if (previous.method !== current.method) {
    score -= 28
    factors.push('Cambió el método.')
  }
  if (previous.grinderModel && current.grinderModel && previous.grinderModel !== current.grinderModel) {
    score -= 14
    factors.push('Cambió el molino.')
  }
  if (previous.brewerModel && current.brewerModel && previous.brewerModel !== current.brewerModel) {
    score -= 10
    factors.push('Cambió el dripper.')
  }
  if (previous.filterModel && current.filterModel && previous.filterModel !== current.filterModel) {
    score -= 6
    factors.push('Cambió el filtro.')
  }
  if (previous.waterSource && current.waterSource && previous.waterSource !== current.waterSource) {
    score -= 8
    factors.push('Cambió el agua.')
  }
  const primaryChanges = changes.filter((change) =>
    ['increased', 'decreased', 'changed', 'added', 'removed'].includes(change.kind),
  ).length
  if (primaryChanges > 1) {
    score -= Math.min(30, (primaryChanges - 1) * 7)
    factors.push(`Cambiaron ${primaryChanges} variables registradas.`)
  }
  if (
    previous.daysPostRoast !== undefined &&
    current.daysPostRoast !== undefined &&
    Math.abs(previous.daysPostRoast - current.daysPostRoast) > 2
  ) {
    score -= 6
    factors.push('El tiempo post-tueste cambió más de dos días.')
  }
  const bounded = Math.max(0, Math.round(score))
  return { score: bounded, level: bounded >= 80 ? 'high' : bounded >= 55 ? 'medium' : 'low', factors }
}

export function compareBrewAttempts(previous: BrewAttempt, current: BrewAttempt): BrewDiff {
  const preparation = preparationFields.map(({ field, label, numeric }) =>
    compareField(previous, current, field, label, numeric),
  )
  const sensoryChanges = sensoryFields
    .map(({ field, label }) => compareField(previous, current, field, label, true))
    .filter((item) => item.kind !== 'unavailable')
  const overallChanges = [
    compareField(previous, current, 'overallPreference', 'Preferencia general', true),
    compareField(previous, current, 'technicalOutcome', 'Resultado técnico', true),
  ].filter((item) => item.kind !== 'unavailable')
  const comparability = scoreComparability(previous, current, preparation)
  if (comparability.level === 'not_comparable')
    preparation.forEach((change) => {
      if (change.kind !== 'unavailable') change.kind = 'not_comparable'
    })
  const select = (kind: BrewVariableChange['kind']) => preparation.filter((item) => item.kind === kind)
  const modifiedVariables = preparation.filter((item) =>
    ['increased', 'decreased', 'changed'].includes(item.kind),
  )
  const tokens = [
    comparability.level === 'high'
      ? 'high_comparability'
      : comparability.level === 'medium'
        ? 'medium_comparability'
        : comparability.level === 'low'
          ? 'low_comparability'
          : 'not_comparable',
    modifiedVariables.length === 1
      ? 'single_primary_change'
      : modifiedVariables.length > 1
        ? 'multiple_changes'
        : 'repeated_parameters',
    ...overallChanges.filter((item) => (item.absoluteChange ?? 0) > 0).map(() => 'overall_improved'),
    ...overallChanges.filter((item) => (item.absoluteChange ?? 0) < 0).map(() => 'overall_declined'),
  ]
  return {
    modifiedVariables,
    controlledVariables: select('unchanged'),
    addedVariables: select('added'),
    removedVariables: select('removed'),
    unavailableVariables: select('unavailable'),
    nonComparableVariables: select('not_comparable'),
    sensoryChanges,
    overallChanges,
    comparabilityScore: comparability.score,
    comparabilityLevel: comparability.level,
    confoundingFactors: comparability.factors,
    interpretationTokens: [...new Set(tokens)],
    analysisMethodVersion: 'paired-comparison-v1',
  }
}
