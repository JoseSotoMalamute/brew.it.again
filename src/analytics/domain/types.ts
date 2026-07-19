export type ComparabilityLevel = 'high' | 'medium' | 'low' | 'not_comparable'
export type EvidenceLevel =
  | 'individual_observation'
  | 'personal_signal'
  | 'personal_pattern'
  | 'community_preliminary'
  | 'community_moderate'
  | 'community_robust'

export interface BrewVariableChange {
  field: string
  label: string
  previous?: string | number | boolean
  current?: string | number | boolean
  kind:
    | 'unchanged'
    | 'increased'
    | 'decreased'
    | 'changed'
    | 'added'
    | 'removed'
    | 'unavailable'
    | 'not_comparable'
  absoluteChange?: number
}

export interface BrewDiff {
  modifiedVariables: BrewVariableChange[]
  controlledVariables: BrewVariableChange[]
  addedVariables: BrewVariableChange[]
  removedVariables: BrewVariableChange[]
  unavailableVariables: BrewVariableChange[]
  nonComparableVariables: BrewVariableChange[]
  sensoryChanges: BrewVariableChange[]
  overallChanges: BrewVariableChange[]
  comparabilityScore: number
  comparabilityLevel: ComparabilityLevel
  confoundingFactors: string[]
  interpretationTokens: string[]
  analysisMethodVersion: 'paired-comparison-v1'
}

export interface AnalysisTrace {
  source: string
  filters: Record<string, string | number | boolean | null>
  users: number
  preparations: number
  calculatedAt: string
  method: string
  methodVersion: string
  evidenceLevel: EvidenceLevel
  dataQuality: string
  comparability: ComparabilityLevel | 'mixed' | 'not_applicable'
  limitations: string[]
  truncated: boolean
  sampleLimit: number
}
