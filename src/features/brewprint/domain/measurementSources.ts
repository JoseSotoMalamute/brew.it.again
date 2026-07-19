import type {
  BrewMeasurementContext,
  BrewMeasurementEvent,
  BrewMeasurementSource,
  BrewMeasurementSourceKind,
} from './types'

class ManualMeasurementSource implements BrewMeasurementSource {
  readonly capabilities
  private listeners = new Set<(event: BrewMeasurementEvent) => void>()
  protected context?: BrewMeasurementContext
  constructor(readonly id: string, readonly kind: 'timer_only' | 'manual_scale') {
    this.capabilities = {
      continuousMass: false,
      massCheckpoints: kind === 'manual_scale',
      pourDetection: false,
      flowRate: kind === 'manual_scale',
      uncertainty: false,
    }
  }
  async initialize(context: BrewMeasurementContext) { this.context = context }
  async start() { return }
  async pause() { return }
  async resume() { return }
  async stop() { return }
  subscribe(listener: (event: BrewMeasurementEvent) => void) { this.listeners.add(listener); return () => this.listeners.delete(listener) }
  async dispose() { this.listeners.clear(); this.context = undefined }
}

export class TimerOnlyMeasurementSource extends ManualMeasurementSource {
  constructor() { super('timer-only-phase1', 'timer_only') }
}

export class ManualScaleMeasurementSource extends ManualMeasurementSource {
  constructor() { super('manual-scale-phase1', 'manual_scale') }
}

export class MeasurementSourceNotImplementedError extends Error {
  readonly code = 'measurement_source_not_implemented'
  constructor(readonly kind: BrewMeasurementSourceKind) {
    super(`La fuente de medición ${kind} no está implementada en BrewPrint Fase 1.`)
    this.name = 'MeasurementSourceNotImplementedError'
  }
}

export function createMeasurementSource(kind: BrewMeasurementSourceKind): BrewMeasurementSource {
  if (kind === 'timer_only') return new TimerOnlyMeasurementSource()
  if (kind === 'manual_scale') return new ManualScaleMeasurementSource()
  throw new MeasurementSourceNotImplementedError(kind)
}
