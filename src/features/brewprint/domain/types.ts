import type { DateValue } from '@/types'

export type BrewProtocolStepType =
  | 'prepare'
  | 'bloom'
  | 'pour'
  | 'pause'
  | 'agitation'
  | 'swirl'
  | 'wait'
  | 'immersion'
  | 'release'
  | 'drawdown'
  | 'finish'
  | 'custom'

export interface BrewProtocolStep {
  id: string
  order: number
  type: BrewProtocolStepType
  title: string
  instruction: string
  targetStartSeconds?: number
  targetEndSeconds?: number
  targetDurationSeconds?: number
  targetStartMassGrams?: number
  targetEndMassGrams?: number
  targetDeltaMassGrams?: number
  targetAverageFlowGramsPerSecond?: number
  requiresManualStartConfirmation?: boolean
  requiresManualEndConfirmation?: boolean
  requiresMassCheckpoint?: boolean
  optional?: boolean
}

export interface BrewProtocol {
  id: string
  recipeId: string
  recipeVersionId: string
  brewPlanId?: string
  method: string
  title: string
  objective?: string
  coffeeDoseGrams: number
  totalWaterGrams: number
  waterTemperatureC?: number
  targetDurationSeconds?: number
  steps: BrewProtocolStep[]
  schemaVersion: number
}

export type BrewProtocolSnapshot = BrewProtocol

export type BrewSessionMode = 'timer_only' | 'manual_scale'
export type BrewSessionStatus = 'created' | 'countdown' | 'running' | 'paused' | 'completed' | 'aborted'
export type BrewMeasurementSourceKind =
  | 'timer_only'
  | 'manual_scale'
  | 'audio_estimated'
  | 'vision_estimated'
  | 'bluetooth_scale'
  | 'hybrid_estimated'
export type BrewSessionMeasurementSource = 'timer_only' | 'manual_scale_checkpoint'

export type BrewSessionEventType =
  | 'session_started'
  | 'session_paused'
  | 'session_resumed'
  | 'session_completed'
  | 'session_aborted'
  | 'step_started'
  | 'step_completed'
  | 'pour_started'
  | 'pour_completed'
  | 'mass_checkpoint'
  | 'agitation'
  | 'swirl'
  | 'drawdown_started'
  | 'drawdown_completed'
  | 'manual_note'
  | 'manual_correction'

export interface BrewSessionEvent {
  id: string
  type: BrewSessionEventType
  stepId?: string
  elapsedMs: number
  targetMassGrams?: number
  actualMassGrams?: number
  source: 'manual_button' | 'manual_scale_checkpoint' | 'system_timer'
  note?: string
  createdAtClientIso: string
}

export interface BrewPrintSummary {
  temporalAdherencePercent?: number
  massAdherencePercent?: number
  totalDurationErrorSeconds?: number
  finalMassErrorGrams?: number
  drawdownErrorSeconds?: number
  measurementSource: BrewSessionMeasurementSource
  eventCount: number
  analysisMethodVersion: string
}

export interface BrewSession {
  id: string
  userId: string
  coffeeId: string
  coffeeLotId?: string
  activeBagId?: string
  recipeId: string
  recipeVersionId: string
  brewPlanId?: string
  brewSetupId?: string
  brewAttemptId?: string
  cafeLogId?: string
  mode: BrewSessionMode
  status: BrewSessionStatus
  startedAt?: DateValue
  completedAt?: DateValue
  targetDurationSeconds?: number
  actualDurationSeconds?: number
  targetTotalWaterGrams?: number
  confirmedFinalMassGrams?: number
  events: BrewSessionEvent[]
  measurementSource: BrewSessionMeasurementSource
  protocolSnapshot: BrewProtocolSnapshot
  previousBrewSessionId?: string
  previousBrewAttemptId?: string
  currentStepIndex: number
  accumulatedElapsedMs: number
  brewPrintSummary?: BrewPrintSummary
  inventoryDeductedAt?: DateValue
  inventoryDeductedDoseGrams?: number
  analysisMethodVersion: string
  schemaVersion: number
  createdAt: DateValue
  updatedAt: DateValue
}

export interface BrewCurvePoint {
  elapsedMs: number
  cumulativeMassGrams: number
}

export interface BrewCurve {
  points: BrewCurvePoint[]
  source: 'recipe_target' | 'manual_reconstruction'
  interpolation: 'linear' | 'step'
}

export interface BrewStepComparison {
  stepId: string
  stepOrder: number
  stepType: string
  title: string
  targetStartSeconds?: number
  actualStartSeconds?: number
  startErrorSeconds?: number
  targetEndSeconds?: number
  actualEndSeconds?: number
  endErrorSeconds?: number
  targetDurationSeconds?: number
  actualDurationSeconds?: number
  durationErrorSeconds?: number
  targetEndMassGrams?: number
  actualEndMassGrams?: number
  massErrorGrams?: number
  status: 'on_target' | 'early' | 'late' | 'under_target' | 'over_target' | 'missing' | 'not_measured'
}

export interface BrewTemporalMetrics {
  totalDurationErrorSeconds?: number
  meanAbsoluteStepStartErrorSeconds?: number
  meanAbsoluteStepEndErrorSeconds?: number
  meanAbsoluteStepDurationErrorSeconds?: number
  completedSteps: number
  expectedSteps: number
  temporalAdherencePercent?: number
}

export interface BrewMassMetrics {
  finalMassErrorGrams?: number
  meanAbsoluteCheckpointErrorGrams?: number
  maximumCheckpointErrorGrams?: number
  checkpointCount: number
  massAdherencePercent?: number
}

export interface BrewFlowSegment {
  fromElapsedMs: number
  toElapsedMs: number
  deltaMassGrams: number
  durationSeconds: number
  averageFlowGramsPerSecond: number
  source: 'manual_scale_checkpoint'
}

export interface BrewFlowMetrics {
  segments: BrewFlowSegment[]
}

export interface BrewDrawdownMetrics {
  targetStartSeconds?: number
  actualStartSeconds?: number
  startErrorSeconds?: number
  targetDurationSeconds?: number
  actualDurationSeconds?: number
  durationErrorSeconds?: number
}

export interface BrewPrint {
  sessionId: string
  targetCurve: BrewCurve
  observedCurve?: BrewCurve
  targetDurationSeconds?: number
  actualDurationSeconds?: number
  stepComparisons: BrewStepComparison[]
  temporalMetrics: BrewTemporalMetrics
  massMetrics?: BrewMassMetrics
  flowMetrics?: BrewFlowMetrics
  drawdownMetrics?: BrewDrawdownMetrics
  dataAvailability: { timing: boolean; mass: boolean; continuousMass: boolean; flow: boolean }
  measurementSource: BrewSessionMeasurementSource
  limitations: string[]
  analysisMethodVersion: string
}

export interface BrewMeasurementCapabilities {
  continuousMass: boolean
  massCheckpoints: boolean
  pourDetection: boolean
  flowRate: boolean
  uncertainty: boolean
}

export interface BrewMeasurementContext {
  sessionId: string
  protocol: BrewProtocolSnapshot
}
export interface BrewMeasurementEvent {
  type: BrewSessionEventType
  elapsedMs: number
  actualMassGrams?: number
}

export interface BrewMeasurementSource {
  readonly id: string
  readonly kind: BrewMeasurementSourceKind
  readonly capabilities: BrewMeasurementCapabilities
  initialize(context: BrewMeasurementContext): Promise<void>
  start(): Promise<void>
  pause(): Promise<void>
  resume(): Promise<void>
  stop(): Promise<void>
  subscribe(listener: (event: BrewMeasurementEvent) => void): () => void
  dispose(): Promise<void>
}

export type BrewCue =
  | 'countdown'
  | 'start_pour'
  | 'stop_pour'
  | 'next_step_soon'
  | 'mass_checkpoint'
  | 'agitate'
  | 'swirl'
  | 'drawdown'
  | 'finish'
  | 'warning'

export interface BrewCuePreferences {
  sound: boolean
  speech: boolean
  vibration: boolean
}
