import type { RecipeReplication } from '@/types'
import { median, medianAbsoluteDeviation, percentage } from '@/analytics/descriptive'

export function recipeReproducibility(replications: RecipeReplication[], savedByUsers: number) {
  const byUser = new Map<string, RecipeReplication[]>()
  replications.forEach((item) =>
    byUser.set(item.replicatingUserId, [...(byUser.get(item.replicatingUserId) ?? []), item]),
  )
  const personalOutcomes = [...byUser.values()].map((items) => {
    const scored = items.filter((item) => item.overallPreference !== undefined)
    const achieved = items.filter((item) => item.achievedObjective === true).length
    return {
      favorable: items.some((item) => item.achievedObjective !== undefined)
        ? achieved / items.length >= 0.5
        : scored.some((item) => item.overallPreference! >= 4),
      score: median(scored.map((item) => item.overallPreference)),
    }
  })
  const scores = personalOutcomes.map((item) => item.score).filter((value): value is number => value !== null)
  return {
    users: byUser.size,
    replications: replications.length,
    exact: replications.filter((item) => item.replicationType === 'exact').length,
    adapted: replications.filter((item) => item.replicationType === 'adapted').length,
    replicationRate: percentage(byUser.size, savedByUsers),
    favorableRate: percentage(
      personalOutcomes.filter((item) => item.favorable).length,
      personalOutcomes.length,
    ),
    criterion: replications.some((item) => item.achievedObjective !== undefined)
      ? 'Objetivo alcanzado declarado por cada usuario.'
      : 'Preferencia general mayor o igual a 4/5.',
    median: median(scores),
    mad: medianAbsoluteDeviation(scores),
    methodVersion: 'recipe-reproducibility-v1' as const,
  }
}
