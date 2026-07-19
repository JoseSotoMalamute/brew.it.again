import type { BrewCurve, BrewCurvePoint, BrewProtocol, BrewSession } from './types'

function normalizePoints(points: BrewCurvePoint[]) {
  const sorted = points
    .filter((point) => Number.isFinite(point.elapsedMs) && Number.isFinite(point.cumulativeMassGrams))
    .sort((a, b) => a.elapsedMs - b.elapsedMs)
  const byTime = new Map<number, BrewCurvePoint>()
  for (const point of sorted) byTime.set(point.elapsedMs, point)
  return [...byTime.values()]
}

export function buildTargetBrewCurve(protocol: BrewProtocol): BrewCurve {
  const points: BrewCurvePoint[] = [{ elapsedMs: 0, cumulativeMassGrams: 0 }]
  let mass = 0
  for (const step of [...protocol.steps].sort((a, b) => a.order - b.order)) {
    const startMs = step.targetStartSeconds === undefined ? undefined : step.targetStartSeconds * 1000
    const endSeconds = step.targetEndSeconds ??
      (step.targetStartSeconds !== undefined && step.targetDurationSeconds !== undefined
        ? step.targetStartSeconds + step.targetDurationSeconds
        : undefined)
    const endMs = endSeconds === undefined ? undefined : endSeconds * 1000
    const startMass = step.targetStartMassGrams ?? mass
    const endMass = step.targetEndMassGrams ?? startMass
    if (startMs !== undefined) points.push({ elapsedMs: startMs, cumulativeMassGrams: startMass })
    if (endMs !== undefined) points.push({ elapsedMs: endMs, cumulativeMassGrams: endMass })
    else if (startMs !== undefined && step.targetEndMassGrams !== undefined)
      points.push({ elapsedMs: startMs, cumulativeMassGrams: endMass })
    mass = endMass
  }
  return { points: normalizePoints(points), source: 'recipe_target', interpolation: 'linear' }
}

export function buildObservedBrewCurve(session: BrewSession): BrewCurve | null {
  if (session.mode === 'timer_only') return null
  const points = session.events
    .filter((event) => event.type === 'mass_checkpoint' && event.actualMassGrams !== undefined)
    .map((event) => ({ elapsedMs: event.elapsedMs, cumulativeMassGrams: event.actualMassGrams! }))
  const normalized = normalizePoints(points)
  if (normalized.length < 2) return null
  return { points: normalized, source: 'manual_reconstruction', interpolation: 'linear' }
}
