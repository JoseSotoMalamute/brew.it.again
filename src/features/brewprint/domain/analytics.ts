import { BREWPRINT_ANALYSIS_METHOD_VERSION, brewPrintThresholds } from '@/config/brewPrintThresholds'
import { buildObservedBrewCurve, buildTargetBrewCurve } from './curves'
import type {
  BrewDrawdownMetrics,
  BrewFlowSegment,
  BrewMassMetrics,
  BrewPrint,
  BrewSession,
  BrewStepComparison,
  BrewTemporalMetrics,
} from './types'

const mean = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined
const round = (value: number) => Math.round(value * 10) / 10

function eventSeconds(session: BrewSession, stepId: string, types: string[]) {
  for (const type of types) {
    const event = session.events.find((item) => item.stepId === stepId && item.type === type)
    if (event) return event.elapsedMs / 1000
  }
  return undefined
}

export function compareBrewSteps(session: BrewSession): BrewStepComparison[] {
  return session.protocolSnapshot.steps.map((step) => {
    const actualStart = eventSeconds(session, step.id, ['pour_started', 'drawdown_started', 'step_started'])
    const actualEnd = eventSeconds(session, step.id, ['pour_completed', 'drawdown_completed', 'step_completed'])
    const checkpoint = [...session.events].reverse().find((event) => event.stepId === step.id && event.type === 'mass_checkpoint')
    const targetDuration = step.targetDurationSeconds ??
      (step.targetStartSeconds !== undefined && step.targetEndSeconds !== undefined
        ? step.targetEndSeconds - step.targetStartSeconds
        : undefined)
    const actualDuration = actualStart !== undefined && actualEnd !== undefined ? actualEnd - actualStart : undefined
    const startError = step.targetStartSeconds !== undefined && actualStart !== undefined ? actualStart - step.targetStartSeconds : undefined
    const endError = step.targetEndSeconds !== undefined && actualEnd !== undefined ? actualEnd - step.targetEndSeconds : undefined
    const durationError = targetDuration !== undefined && actualDuration !== undefined ? actualDuration - targetDuration : undefined
    const massError = step.targetEndMassGrams !== undefined && checkpoint?.actualMassGrams !== undefined
      ? checkpoint.actualMassGrams - step.targetEndMassGrams
      : undefined
    let status: BrewStepComparison['status'] = 'on_target'
    if (actualStart === undefined && actualEnd === undefined) status = 'missing'
    else if (session.mode === 'manual_scale' && step.targetEndMassGrams !== undefined && checkpoint?.actualMassGrams === undefined) status = 'not_measured'
    else if (massError !== undefined && Math.abs(massError) > brewPrintThresholds.massGrams) status = massError < 0 ? 'under_target' : 'over_target'
    else if (startError !== undefined) {
      const tolerance = brewPrintThresholds.startSeconds[step.type as keyof typeof brewPrintThresholds.startSeconds] ?? brewPrintThresholds.startSeconds.default
      if (Math.abs(startError) > tolerance) status = startError < 0 ? 'early' : 'late'
    }
    return {
      stepId: step.id,
      stepOrder: step.order,
      stepType: step.type,
      title: step.title,
      targetStartSeconds: step.targetStartSeconds,
      actualStartSeconds: actualStart,
      startErrorSeconds: startError === undefined ? undefined : round(startError),
      targetEndSeconds: step.targetEndSeconds,
      actualEndSeconds: actualEnd,
      endErrorSeconds: endError === undefined ? undefined : round(endError),
      targetDurationSeconds: targetDuration,
      actualDurationSeconds: actualDuration === undefined ? undefined : round(actualDuration),
      durationErrorSeconds: durationError === undefined ? undefined : round(durationError),
      targetEndMassGrams: step.targetEndMassGrams,
      actualEndMassGrams: checkpoint?.actualMassGrams,
      massErrorGrams: massError === undefined ? undefined : round(massError),
      status,
    }
  })
}

export function calculateTemporalMetrics(session: BrewSession, comparisons = compareBrewSteps(session)): BrewTemporalMetrics {
  const starts = comparisons.flatMap((item) => item.startErrorSeconds === undefined ? [] : [Math.abs(item.startErrorSeconds)])
  const ends = comparisons.flatMap((item) => item.endErrorSeconds === undefined ? [] : [Math.abs(item.endErrorSeconds)])
  const durations = comparisons.flatMap((item) => item.durationErrorSeconds === undefined ? [] : [Math.abs(item.durationErrorSeconds)])
  const scores = comparisons.flatMap((item) => {
    if (item.startErrorSeconds === undefined) return []
    const step = session.protocolSnapshot.steps.find((candidate) => candidate.id === item.stepId)
    const tolerance = step
      ? brewPrintThresholds.startSeconds[step.type as keyof typeof brewPrintThresholds.startSeconds] ?? brewPrintThresholds.startSeconds.default
      : brewPrintThresholds.startSeconds.default
    return [Math.max(0, 1 - Math.abs(item.startErrorSeconds) / tolerance)]
  })
  const totalError = session.targetDurationSeconds !== undefined && session.actualDurationSeconds !== undefined
    ? session.actualDurationSeconds - session.targetDurationSeconds
    : undefined
  return {
    totalDurationErrorSeconds: totalError === undefined ? undefined : round(totalError),
    meanAbsoluteStepStartErrorSeconds: starts.length ? round(mean(starts)!) : undefined,
    meanAbsoluteStepEndErrorSeconds: ends.length ? round(mean(ends)!) : undefined,
    meanAbsoluteStepDurationErrorSeconds: durations.length ? round(mean(durations)!) : undefined,
    completedSteps: comparisons.filter((item) => item.actualEndSeconds !== undefined).length,
    expectedSteps: comparisons.length,
    temporalAdherencePercent: scores.length ? Math.round(mean(scores)! * 100) : undefined,
  }
}

export function calculateMassMetrics(session: BrewSession): BrewMassMetrics | undefined {
  if (session.mode === 'timer_only') return undefined
  const errors = session.events.flatMap((event) =>
    event.type === 'mass_checkpoint' && event.actualMassGrams !== undefined && event.targetMassGrams !== undefined
      ? [event.actualMassGrams - event.targetMassGrams]
      : [],
  )
  if (!errors.length) return { checkpointCount: 0 }
  const absolute = errors.map(Math.abs)
  const scores = absolute.map((error) => Math.max(0, 1 - error / brewPrintThresholds.massGrams))
  return {
    finalMassErrorGrams: round(errors.at(-1)!),
    meanAbsoluteCheckpointErrorGrams: round(mean(absolute)!),
    maximumCheckpointErrorGrams: round(Math.max(...absolute)),
    checkpointCount: errors.length,
    massAdherencePercent: Math.round(mean(scores)! * 100),
  }
}

export function calculateFlowSegments(session: BrewSession): BrewFlowSegment[] {
  if (session.mode === 'timer_only') return []
  const checkpoints = session.events
    .filter((event) => event.type === 'mass_checkpoint' && event.actualMassGrams !== undefined)
    .sort((a, b) => a.elapsedMs - b.elapsedMs)
  const result: BrewFlowSegment[] = []
  for (let index = 1; index < checkpoints.length; index += 1) {
    const from = checkpoints[index - 1]!, to = checkpoints[index]!
    const durationSeconds = (to.elapsedMs - from.elapsedMs) / 1000
    const deltaMass = to.actualMassGrams! - from.actualMassGrams!
    if (durationSeconds <= 0 || deltaMass < 0) continue
    result.push({
      fromElapsedMs: from.elapsedMs,
      toElapsedMs: to.elapsedMs,
      deltaMassGrams: round(deltaMass),
      durationSeconds: round(durationSeconds),
      averageFlowGramsPerSecond: round(deltaMass / durationSeconds),
      source: 'manual_scale_checkpoint',
    })
  }
  return result
}

export function calculateDrawdownMetrics(session: BrewSession): BrewDrawdownMetrics | undefined {
  const step = session.protocolSnapshot.steps.find((item) => item.type === 'drawdown')
  if (!step) return undefined
  const start = eventSeconds(session, step.id, ['drawdown_started', 'step_started'])
  const end = eventSeconds(session, step.id, ['drawdown_completed', 'step_completed'])
  const actualDuration = start !== undefined && end !== undefined ? end - start : undefined
  return {
    targetStartSeconds: step.targetStartSeconds,
    actualStartSeconds: start,
    startErrorSeconds: start !== undefined && step.targetStartSeconds !== undefined ? round(start - step.targetStartSeconds) : undefined,
    targetDurationSeconds: step.targetDurationSeconds,
    actualDurationSeconds: actualDuration === undefined ? undefined : round(actualDuration),
    durationErrorSeconds: actualDuration !== undefined && step.targetDurationSeconds !== undefined ? round(actualDuration - step.targetDurationSeconds) : undefined,
  }
}

export function generateBrewPrint(session: BrewSession): BrewPrint {
  const comparisons = compareBrewSteps(session)
  const observedCurve = buildObservedBrewCurve(session)
  const massMetrics = calculateMassMetrics(session)
  const flow = calculateFlowSegments(session)
  return {
    sessionId: session.id,
    targetCurve: buildTargetBrewCurve(session.protocolSnapshot),
    observedCurve: observedCurve ?? undefined,
    targetDurationSeconds: session.targetDurationSeconds,
    actualDurationSeconds: session.actualDurationSeconds,
    stepComparisons: comparisons,
    temporalMetrics: calculateTemporalMetrics(session, comparisons),
    massMetrics,
    flowMetrics: flow.length ? { segments: flow } : undefined,
    drawdownMetrics: calculateDrawdownMetrics(session),
    dataAvailability: { timing: true, mass: !!massMetrics?.checkpointCount, continuousMass: false, flow: flow.length > 0 },
    measurementSource: session.measurementSource,
    limitations: session.mode === 'timer_only'
      ? ['Esta preparación no contiene medición de masa.', 'La curva visible corresponde al objetivo de la receta.']
      : ['La masa fue confirmada manualmente.', 'La curva observada es una reconstrucción lineal entre checkpoints; no es una medición continua.'],
    analysisMethodVersion: BREWPRINT_ANALYSIS_METHOD_VERSION,
  }
}

export interface BrewPrintComparison {
  totalDurationDeltaSeconds?: number
  temporalAdherenceDeltaPoints?: number
  finalMassAbsoluteErrorDeltaGrams?: number
  drawdownDurationDeltaSeconds?: number
}

export function compareBrewPrints(current: BrewPrint, previous: BrewPrint): BrewPrintComparison {
  return {
    totalDurationDeltaSeconds: current.actualDurationSeconds !== undefined && previous.actualDurationSeconds !== undefined
      ? round(current.actualDurationSeconds - previous.actualDurationSeconds) : undefined,
    temporalAdherenceDeltaPoints: current.temporalMetrics.temporalAdherencePercent !== undefined && previous.temporalMetrics.temporalAdherencePercent !== undefined
      ? current.temporalMetrics.temporalAdherencePercent - previous.temporalMetrics.temporalAdherencePercent : undefined,
    finalMassAbsoluteErrorDeltaGrams: current.massMetrics?.finalMassErrorGrams !== undefined && previous.massMetrics?.finalMassErrorGrams !== undefined
      ? round(Math.abs(current.massMetrics.finalMassErrorGrams) - Math.abs(previous.massMetrics.finalMassErrorGrams)) : undefined,
    drawdownDurationDeltaSeconds: current.drawdownMetrics?.actualDurationSeconds !== undefined && previous.drawdownMetrics?.actualDurationSeconds !== undefined
      ? round(current.drawdownMetrics.actualDurationSeconds - previous.drawdownMetrics.actualDurationSeconds) : undefined,
  }
}
