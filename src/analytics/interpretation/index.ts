import type { BrewDiff, EvidenceLevel } from '@/analytics/domain/types'

const forbidden =
  /(caus(?:a|ó|o|aron|ado)|cient[ií]ficamente comprob|garantiz|receta perfecta|todos deber[ií]an|la ia determin[oó])/i

export function interpretBrewDiff(diff: BrewDiff) {
  const parts: string[] = []
  if (diff.comparabilityLevel === 'not_comparable')
    parts.push('Estas preparaciones no son comparables porque corresponden a cafés o lotes distintos.')
  else if (diff.modifiedVariables.length === 1)
    parts.push(
      `En esta comparación cambiaste ${diff.modifiedVariables[0]!.label.toLowerCase()} y mantuviste ${diff.controlledVariables.length} variables registradas.`,
    )
  else if (diff.modifiedVariables.length > 1)
    parts.push(
      `Cambiaron ${diff.modifiedVariables.length} variables, por lo que no es posible atribuir el resultado a una sola.`,
    )
  else parts.push('Repetiste los parámetros disponibles en ambos registros.')
  const preference = diff.overallChanges.find((item) => item.field === 'overallPreference')
  if (preference?.absoluteChange)
    parts.push(
      `Este cambio coincidió con una preferencia ${preference.absoluteChange > 0 ? 'mayor' : 'menor'} de ${Math.abs(preference.absoluteChange)} puntos.`,
    )
  if (diff.comparabilityLevel === 'low')
    parts.push('La comparabilidad es baja; conviene repetir el intento bajo condiciones más similares.')
  return parts.join(' ')
}

export function evidenceText(level: EvidenceLevel) {
  const labels: Record<EvidenceLevel, string> = {
    individual_observation: 'Es una observación individual y no permite generalizar.',
    personal_signal: 'Se aprecia una señal personal inicial; conviene repetir la preparación.',
    personal_pattern: 'En tus registros personales aparece un patrón bajo condiciones comparables.',
    community_preliminary: 'Existe evidencia colectiva preliminar.',
    community_moderate: 'Existe evidencia colectiva moderada bajo contextos comparables.',
    community_robust: 'El resultado colectivo es robusto según los umbrales y contextos documentados.',
  }
  return labels[level]
}

export function containsCausalClaim(text: string) {
  return forbidden.test(text)
}
