import { ANALYSIS_SAMPLE_LIMIT } from '@/config/evidenceThresholds'
import type { AnalysisTrace } from '@/analytics/domain/types'

export function limitAnalysisSample<T>(items: T[], limit = ANALYSIS_SAMPLE_LIMIT) {
  return {
    items: items.slice(0, limit),
    totalAvailable: items.length,
    truncated: items.length > limit,
    limit,
  }
}

export function createAnalysisTrace(
  input: Omit<AnalysisTrace, 'calculatedAt'> & { calculatedAt?: string },
): AnalysisTrace {
  return { ...input, calculatedAt: input.calculatedAt ?? new Date().toISOString() }
}
