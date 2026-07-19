import type { BrewAttempt, BrewDataCompleteness } from '@/types'

const dimensions: Array<{ field: keyof BrewAttempt; points: number; suggestion: string }> = [
  { field: 'coffeeLotId', points: 8, suggestion: 'identifica el lote concreto' },
  { field: 'method', points: 5, suggestion: 'añade el método' },
  { field: 'coffeeDoseGrams', points: 6, suggestion: 'añade la dosis' },
  { field: 'waterInputGrams', points: 6, suggestion: 'añade el agua' },
  { field: 'ratioWaterPerCoffee', points: 5, suggestion: 'añade el ratio' },
  { field: 'waterTemperatureC', points: 5, suggestion: 'añade la temperatura' },
  { field: 'brewTimeSeconds', points: 5, suggestion: 'añade el tiempo' },
  { field: 'grinderModel', points: 7, suggestion: 'añade el modelo de molino' },
  { field: 'grindSettingRaw', points: 6, suggestion: 'añade el ajuste de molienda' },
  { field: 'filterModel', points: 4, suggestion: 'añade el filtro' },
  { field: 'roastDate', points: 4, suggestion: 'añade la fecha de tueste' },
  { field: 'bagOpenedAt', points: 3, suggestion: 'añade la fecha de apertura' },
  { field: 'overallPreference', points: 6, suggestion: 'evalúa el resultado' },
  { field: 'parentAttemptId', points: 5, suggestion: 'vincula el intento anterior' },
  { field: 'objective', points: 5, suggestion: 'documenta el objetivo' },
  { field: 'hypothesis', points: 5, suggestion: 'documenta la hipótesis' },
  { field: 'waterSource', points: 4, suggestion: 'documenta el agua' },
  { field: 'beverageTdsPercent', points: 10, suggestion: 'añade TDS solo si lo mediste' },
]

function available(value: unknown) {
  return value !== undefined && value !== null && value !== ''
}

export function dataQualityScore(attempt: BrewAttempt) {
  const score = dimensions.reduce(
    (total, item) => total + (available(attempt[item.field]) ? item.points : 0),
    0,
  )
  let level: BrewDataCompleteness = 'basic'
  if (attempt.hypothesis && attempt.parentAttemptId && attempt.beverageTdsPercent !== undefined)
    level = 'experimental'
  else if (
    attempt.beverageTdsPercent !== undefined ||
    attempt.ph !== undefined ||
    attempt.conductivity !== undefined
  )
    level = 'measured'
  else if (score >= 65) level = 'reproducible'
  else if (score >= 40) level = 'complete'
  return {
    score,
    level,
    suggestions: dimensions
      .filter((item) => !available(attempt[item.field]))
      .slice(0, 3)
      .map((item) => `Para mejorar la reproducibilidad, ${item.suggestion}.`),
    methodVersion: 'data-quality-v1' as const,
  }
}
