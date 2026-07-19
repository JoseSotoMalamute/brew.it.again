export const evidenceThresholds = {
  personalSignalMinComparisons: 2,
  personalPatternMinComparisons: 5,
  communityPreliminaryMinUsers: 5,
  communityModerateMinUsers: 20,
  moderateMaxNormalizedDispersion: 0.35,
  robustMinUsers: 40,
  robustMinContexts: 2,
  robustMaxNormalizedDispersion: 0.25,
} as const

export const ANALYSIS_SAMPLE_LIMIT = 100
