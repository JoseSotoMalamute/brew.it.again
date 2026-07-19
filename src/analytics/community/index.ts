import type { BrewAttempt } from '@/types'
import { median, medianAbsoluteDeviation, percentage } from '@/analytics/descriptive'

export function summarizeByUser(
  attempts: BrewAttempt[],
  value: (attempt: BrewAttempt) => number | undefined,
) {
  const grouped = new Map<string, number[]>()
  attempts.forEach((attempt) => {
    const item = value(attempt)
    if (item !== undefined && Number.isFinite(item))
      grouped.set(attempt.userId, [...(grouped.get(attempt.userId) ?? []), item])
  })
  return [...grouped.entries()].map(([userId, values]) => ({
    userId,
    preparations: values.length,
    value: median(values)!,
  }))
}

export function communityOutcome(attempts: BrewAttempt[]) {
  const people = summarizeByUser(attempts, (attempt) => attempt.overallPreference)
  const values = people.map((item) => item.value)
  const high = values.filter((value) => value >= 4.5).length,
    low = values.filter((value) => value < 3).length
  return {
    users: people.length,
    preparations: attempts.length,
    median: median(values),
    mad: medianAbsoluteDeviation(values),
    favorablePercent: percentage(values.filter((value) => value >= 4).length, values.length),
    polarization:
      people.length >= 5 && high / people.length >= 0.35 && low / people.length >= 0.2
        ? { highPercent: percentage(high, people.length)!, lowPercent: percentage(low, people.length)! }
        : null,
    methodVersion: 'community-profile-v1' as const,
  }
}
