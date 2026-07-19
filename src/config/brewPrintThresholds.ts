import type { BrewProtocolStepType } from '@/features/brewprint/domain/types'

export const BREWPRINT_ANALYSIS_METHOD_VERSION = 'brewprint-phase1-v1'
export const BREW_SESSION_SCHEMA_VERSION = 1
export const MAX_BREW_SESSION_EVENTS = 64

export const brewPrintThresholds = {
  startSeconds: { pour: 5, bloom: 5, drawdown: 8, default: 10 } satisfies Partial<Record<BrewProtocolStepType | 'default', number>>,
  endSeconds: { pour: 5, bloom: 5, drawdown: 10, default: 10 } satisfies Partial<Record<BrewProtocolStepType | 'default', number>>,
  durationSeconds: 8,
  totalDurationSeconds: 15,
  massGrams: 5,
}
