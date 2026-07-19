import {
  BREWPRINT_ANALYSIS_METHOD_VERSION,
  BREW_SESSION_SCHEMA_VERSION,
  MAX_BREW_SESSION_EVENTS,
} from '@/config/brewPrintThresholds'
import type {
  BrewProtocol,
  BrewSession,
  BrewSessionEvent,
  BrewSessionEventType,
  BrewSessionMode,
} from './types'

export class BrewSessionEventLimitError extends Error {
  readonly code = 'brew_session_event_limit'
  constructor() {
    super(`Una sesión admite como máximo ${MAX_BREW_SESSION_EVENTS} eventos.`)
    this.name = 'BrewSessionEventLimitError'
  }
}

export interface CreateBrewSessionInput {
  id?: string
  userId: string
  coffeeId: string
  coffeeLotId?: string
  activeBagId?: string
  brewPlanId?: string
  brewSetupId?: string
  protocol: BrewProtocol
  mode: BrewSessionMode
  previousBrewSessionId?: string
}

export function createBrewSession(input: CreateBrewSessionInput): BrewSession {
  const now = new Date().toISOString()
  return {
    id: input.id ?? crypto.randomUUID(),
    userId: input.userId,
    coffeeId: input.coffeeId,
    coffeeLotId: input.coffeeLotId,
    activeBagId: input.activeBagId,
    recipeId: input.protocol.recipeId,
    recipeVersionId: input.protocol.recipeVersionId,
    brewPlanId: input.brewPlanId,
    brewSetupId: input.brewSetupId,
    mode: input.mode,
    status: 'created',
    targetDurationSeconds: input.protocol.targetDurationSeconds,
    targetTotalWaterGrams: input.protocol.totalWaterGrams,
    events: [],
    measurementSource: input.mode === 'timer_only' ? 'timer_only' : 'manual_scale_checkpoint',
    protocolSnapshot: structuredClone(input.protocol),
    previousBrewSessionId: input.previousBrewSessionId,
    currentStepIndex: 0,
    accumulatedElapsedMs: 0,
    analysisMethodVersion: BREWPRINT_ANALYSIS_METHOD_VERSION,
    schemaVersion: BREW_SESSION_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
  }
}

export function appendBrewSessionEvent(session: BrewSession, event: BrewSessionEvent): BrewSession {
  if (session.events.some((item) => item.id === event.id)) return session
  if (session.events.length >= MAX_BREW_SESSION_EVENTS) throw new BrewSessionEventLimitError()
  if (event.elapsedMs < 0 || (event.actualMassGrams !== undefined && event.actualMassGrams < 0))
    throw new Error('El tiempo y la masa no pueden ser negativos.')
  return { ...session, events: [...session.events, event], updatedAt: new Date().toISOString() }
}

export function makeBrewSessionEvent(
  type: BrewSessionEventType,
  elapsedMs: number,
  input: Partial<Omit<BrewSessionEvent, 'id' | 'type' | 'elapsedMs' | 'createdAtClientIso'>> = {},
): BrewSessionEvent {
  return {
    id: crypto.randomUUID(),
    type,
    elapsedMs: Math.max(0, Math.round(elapsedMs)),
    source: input.source ?? 'manual_button',
    stepId: input.stepId,
    targetMassGrams: input.targetMassGrams,
    actualMassGrams: input.actualMassGrams,
    note: input.note?.slice(0, 240),
    createdAtClientIso: new Date().toISOString(),
  }
}

export function elapsedForSession(
  session: BrewSession,
  runningSincePerformanceMs?: number,
  now = performance.now(),
) {
  return (
    session.accumulatedElapsedMs +
    (session.status === 'running' && runningSincePerformanceMs !== undefined
      ? Math.max(0, now - runningSincePerformanceMs)
      : 0)
  )
}

export function transitionSessionStatus(
  session: BrewSession,
  status: BrewSession['status'],
  elapsedMs: number,
): BrewSession {
  const allowed: Record<BrewSession['status'], BrewSession['status'][]> = {
    created: ['countdown', 'running', 'aborted'],
    countdown: ['running', 'aborted'],
    running: ['paused', 'completed', 'aborted'],
    paused: ['running', 'completed', 'aborted'],
    completed: [],
    aborted: [],
  }
  if (!allowed[session.status].includes(status))
    throw new Error(`Transición inválida: ${session.status} → ${status}`)
  const eventType =
    status === 'running'
      ? session.status === 'paused'
        ? 'session_resumed'
        : 'session_started'
      : status === 'paused'
        ? 'session_paused'
        : status === 'completed'
          ? 'session_completed'
          : status === 'aborted'
            ? 'session_aborted'
            : null
  let next: BrewSession = {
    ...session,
    status,
    accumulatedElapsedMs: Math.max(0, Math.round(elapsedMs)),
    updatedAt: new Date().toISOString(),
  }
  if (eventType)
    next = appendBrewSessionEvent(
      next,
      makeBrewSessionEvent(eventType, elapsedMs, { source: 'system_timer' }),
    )
  if (status === 'running' && !session.startedAt) next.startedAt = new Date().toISOString()
  if (status === 'completed') {
    next.completedAt = new Date().toISOString()
    next.actualDurationSeconds = Math.round(elapsedMs / 100) / 10
  }
  return next
}

/** Completes timer, recovery and log-after-brewing sessions through the same idempotent path. */
export function completeBrewSession(
  session: BrewSession,
  elapsedMs = session.accumulatedElapsedMs,
): BrewSession {
  if (session.status === 'completed') return session
  if (session.status === 'aborted') throw new Error('Una preparación abortada no se puede completar.')
  let current = session
  if (current.status === 'created' || current.status === 'countdown')
    current = transitionSessionStatus(current, 'running', elapsedMs)
  return transitionSessionStatus(current, 'completed', elapsedMs)
}
