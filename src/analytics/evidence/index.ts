import { evidenceThresholds } from '@/config/evidenceThresholds'
import type { EvidenceLevel } from '@/analytics/domain/types'

export interface EvidenceInput {
  independentUsers: number
  comparablePreparations: number
  contexts: number
  normalizedDispersion?: number
  acceptableComparability?: boolean
  completeEnough?: boolean
}

export function classifyEvidence(input: EvidenceInput): EvidenceLevel {
  const dispersion = input.normalizedDispersion ?? Number.POSITIVE_INFINITY
  if (
    input.independentUsers >= evidenceThresholds.robustMinUsers &&
    input.contexts >= evidenceThresholds.robustMinContexts &&
    dispersion <= evidenceThresholds.robustMaxNormalizedDispersion &&
    input.acceptableComparability &&
    input.completeEnough
  )
    return 'community_robust'
  if (
    input.independentUsers >= evidenceThresholds.communityModerateMinUsers &&
    dispersion <= evidenceThresholds.moderateMaxNormalizedDispersion &&
    input.acceptableComparability
  )
    return 'community_moderate'
  if (input.independentUsers >= evidenceThresholds.communityPreliminaryMinUsers)
    return 'community_preliminary'
  if (
    input.independentUsers === 1 &&
    input.comparablePreparations >= evidenceThresholds.personalPatternMinComparisons
  )
    return 'personal_pattern'
  if (
    input.independentUsers === 1 &&
    input.comparablePreparations >= evidenceThresholds.personalSignalMinComparisons
  )
    return 'personal_signal'
  return 'individual_observation'
}
