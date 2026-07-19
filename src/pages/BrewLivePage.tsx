/* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- Live state is intentionally hydrated and advanced from one-shot external timers; begin reads the current session ref. */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, CircleStop, Droplets, Hand, Pause, Play, RotateCcw, Scale, Waves, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  buildTargetBrewCurve,
  appendBrewSessionEvent,
  completeBrewSession,
  elapsedForSession,
  makeBrewSessionEvent,
  transitionSessionStatus,
  type BrewCuePreferences,
  type BrewSession,
} from '@/features/brewprint'
import { BrewCurveChart } from '@/features/brewprint/components/BrewCurveChart'
import { BrewCueService } from '@/features/brewprint/services/cues'
import { getBrewSession, persistBrewSession } from '@/features/brewprint/services/brewSessionRepository'
import { saveLocalBrewSession } from '@/features/brewprint/services/localSessionStore'
import { BrewWakeLockService } from '@/features/brewprint/services/wakeLock'
import { useLanguage } from '@/lib/i18n'

interface RuntimePreferences {
  cues: BrewCuePreferences
  countdown: boolean
  keepAwake: boolean
  legacyCafeLogId?: string
}
const defaults: RuntimePreferences = {
  cues: { sound: true, speech: false, vibration: true },
  countdown: true,
  keepAwake: true,
}
const formatTime = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function BrewLivePage() {
  const { sessionId = '' } = useParams(),
    navigate = useNavigate()
  const client = useQueryClient()
  const { language } = useLanguage()
  const { data: loaded, isLoading } = useQuery({
    queryKey: ['brew-session', sessionId],
    queryFn: () => getBrewSession(sessionId),
  })
  const [session, setSession] = useState<BrewSession | null>(null),
    sessionRef = useRef<BrewSession | null>(null)
  const [elapsedMs, setElapsedMs] = useState(0),
    [count, setCount] = useState<number | null>(null),
    [massInput, setMassInput] = useState('')
  const [finishing, setFinishing] = useState(false),
    [finishError, setFinishError] = useState('')
  const runningSince = useRef<number | undefined>(undefined),
    started = useRef(false),
    notifiedStep = useRef<string | undefined>(undefined)
  const runtime = useMemo<RuntimePreferences>(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem(`cafelog:brew-runtime:${sessionId}`) || '{}') }
    } catch {
      return defaults
    }
  }, [sessionId])
  const cueService = useMemo(() => new BrewCueService(runtime.cues), [runtime.cues])
  const wakeLock = useMemo(() => new BrewWakeLockService(), [])

  useEffect(() => {
    if (loaded && !session) {
      setSession(loaded)
      sessionRef.current = loaded
      setElapsedMs(loaded.accumulatedElapsedMs)
    }
  }, [loaded, session])
  useEffect(() => {
    sessionRef.current = session
  }, [session])
  useEffect(() => {
    if (!session || started.current) return
    started.current = true
    if (session.status === 'created') {
      if (runtime.countdown) setCount(3)
      else void begin(session)
    } else if (session.status === 'countdown') setCount(3)
    else if (session.status === 'running') {
      runningSince.current = performance.now()
      if (runtime.keepAwake) void wakeLock.request()
    }
  }, [session, runtime.countdown, runtime.keepAwake, wakeLock])
  useEffect(() => {
    if (count === null) return
    if (count <= 0) {
      setCount(null)
      if (sessionRef.current) void begin(sessionRef.current)
      return
    }
    void cueService.playCue('countdown')
    const id = window.setTimeout(() => setCount((value) => (value === null ? null : value - 1)), 800)
    return () => window.clearTimeout(id)
  }, [count, cueService])
  useEffect(() => {
    if (!session || session.status !== 'running') return
    const id = window.setInterval(() => setElapsedMs(elapsedForSession(session, runningSince.current)), 100)
    return () => window.clearInterval(id)
  }, [session])
  useEffect(() => {
    const current = session?.protocolSnapshot.steps[session.currentStepIndex]
    if (
      !current ||
      session.status !== 'running' ||
      current.targetStartSeconds === undefined ||
      notifiedStep.current === current.id
    )
      return
    const remaining = current.targetStartSeconds * 1000 - elapsedMs
    if (remaining > 0 && remaining <= 10_000) {
      notifiedStep.current = current.id
      void cueService.playCue('next_step_soon')
    }
  }, [elapsedMs, session, cueService])

  // ── Auto-advance: move to next step when the timer reaches its targetStartSeconds ──
  const autoAdvancedStep = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (!session || session.status !== 'running') return
    const steps = session.protocolSnapshot.steps
    const current = steps[session.currentStepIndex]
    if (!current) return
    // Find the NEXT step and check if its target time has been reached
    const nextIndex = session.currentStepIndex + 1
    if (nextIndex >= steps.length) return
    const nextStep = steps[nextIndex]!
    if (nextStep.targetStartSeconds === undefined) return
    const triggerMs = nextStep.targetStartSeconds * 1000
    if (elapsedMs >= triggerMs && autoAdvancedStep.current !== nextStep.id) {
      autoAdvancedStep.current = nextStep.id
      // Advance using the current sessionRef to avoid stale closure
      if (sessionRef.current) advance(sessionRef.current)
    }
  }, [elapsedMs, session])
  useEffect(
    () => () => {
      cueService.stopAll()
      void wakeLock.release()
      if (sessionRef.current) void saveLocalBrewSession(sessionRef.current, true)
    },
    [cueService, wakeLock],
  )

  function commit(next: BrewSession, remote = true) {
    setSession(next)
    sessionRef.current = next
    setElapsedMs(next.accumulatedElapsedMs)
    void saveLocalBrewSession(next, true)
    if (remote) void persistBrewSession(next)
  }
  async function begin(current: BrewSession) {
    let next = current.status === 'countdown' ? current : { ...current, status: 'countdown' as const }
    next = transitionSessionStatus(next, 'running', current.accumulatedElapsedMs)
    const first = next.protocolSnapshot.steps[next.currentStepIndex]
    if (first && !next.events.some((event) => event.type === 'step_started' && event.stepId === first.id))
      next = appendBrewSessionEvent(
        next,
        makeBrewSessionEvent('step_started', next.accumulatedElapsedMs, {
          stepId: first.id,
          source: 'system_timer',
        }),
      )
    runningSince.current = performance.now()
    commit(next)
    if (runtime.keepAwake) await wakeLock.request()
  }
  function currentElapsed() {
    return session ? elapsedForSession(session, runningSince.current) : elapsedMs
  }
  function addEvent(
    current: BrewSession,
    type: Parameters<typeof makeBrewSessionEvent>[0],
    extra: Parameters<typeof makeBrewSessionEvent>[2] = {},
  ) {
    return appendBrewSessionEvent(current, makeBrewSessionEvent(type, currentElapsed(), extra))
  }
  function advance(current: BrewSession) {
    const stepIndex = current.currentStepIndex + 1
    if (stepIndex >= current.protocolSnapshot.steps.length) {
      void finish(current)
      return
    }
    let next = { ...current, currentStepIndex: stepIndex, accumulatedElapsedMs: currentElapsed() }
    const step = next.protocolSnapshot.steps[stepIndex]!
    next = appendBrewSessionEvent(
      next,
      makeBrewSessionEvent('step_started', next.accumulatedElapsedMs, {
        stepId: step.id,
        source: 'system_timer',
      }),
    )
    notifiedStep.current = undefined
    autoAdvancedStep.current = undefined
    setMassInput('')
    commit(next)
  }
  async function finish(current = sessionRef.current) {
    if (!current || finishing) return
    setFinishing(true)
    setFinishError('')
    const elapsed = currentElapsed()
    const completed =
      current.status === 'completed'
        ? current
        : completeBrewSession({ ...current, accumulatedElapsedMs: elapsed }, elapsed)
    commit(completed, false)
    const [synced] = await Promise.all([
      persistBrewSession(completed),
      current.status === 'completed' ? Promise.resolve() : cueService.playCue('finish'),
      wakeLock.release(),
    ])
    if (!synced) {
      setFinishError(
        language === 'es'
          ? 'No pudimos confirmar la taza ni descontar el café. Revisa tu conexión y reintenta el guardado.'
          : 'We could not confirm the cup or deduct the coffee. Check your connection and retry saving.',
      )
      setFinishing(false)
      return
    }
    await client.invalidateQueries({ queryKey: ['active-bags'] })
    navigate(
      `/registrar?brewSession=${completed.id}${completed.activeBagId ? `&bag=${completed.activeBagId}` : ''}`,
    )
  }
  function startStepAction() {
    if (!session) return
    const step = session.protocolSnapshot.steps[session.currentStepIndex]
    if (!step) return
    const type = step.type === 'drawdown' ? 'drawdown_started' : 'pour_started'
    commit(addEvent(session, type, { stepId: step.id }))
    void cueService.playCue(step.type === 'drawdown' ? 'drawdown' : 'start_pour')
  }
  function stopStepAction() {
    if (!session) return
    const step = session.protocolSnapshot.steps[session.currentStepIndex]
    if (!step) return
    const type = step.type === 'drawdown' ? 'drawdown_completed' : 'pour_completed'
    let next = addEvent(session, type, { stepId: step.id })
    void cueService.playCue(step.type === 'drawdown' ? 'finish' : 'stop_pour')
    if (
      session.mode === 'manual_scale' &&
      step.requiresMassCheckpoint &&
      step.targetEndMassGrams !== undefined
    ) {
      commit(next)
      setMassInput(String(step.targetEndMassGrams))
      return
    }
    next = addEvent(next, 'step_completed', { stepId: step.id, source: 'system_timer' })
    advance(next)
  }
  function confirmMass() {
    if (!session) return
    const step = session.protocolSnapshot.steps[session.currentStepIndex],
      actual = Number(massInput.replace(',', '.'))
    if (!step || !Number.isFinite(actual) || actual < 0) return
    let next = addEvent(session, 'mass_checkpoint', {
      stepId: step.id,
      targetMassGrams: step.targetEndMassGrams,
      actualMassGrams: actual,
      source: 'manual_scale_checkpoint',
    })
    if (step.targetEndMassGrams === session.protocolSnapshot.totalWaterGrams)
      next = { ...next, confirmedFinalMassGrams: actual }
    next = addEvent(next, 'step_completed', { stepId: step.id, source: 'system_timer' })
    void cueService.playCue('mass_checkpoint')
    advance(next)
  }
  function completeSimpleStep() {
    if (!session) return
    const step = session.protocolSnapshot.steps[session.currentStepIndex]
    if (!step) return
    let next = session
    if (step.type === 'agitation' || step.type === 'swirl')
      next = addEvent(next, step.type, { stepId: step.id })
    next = addEvent(next, 'step_completed', { stepId: step.id })
    advance(next)
  }
  function pause() {
    if (!session) return
    const elapsed = currentElapsed(),
      next = transitionSessionStatus({ ...session, accumulatedElapsedMs: elapsed }, 'paused', elapsed)
    runningSince.current = undefined
    commit(next)
    void wakeLock.release()
  }
  function resume() {
    if (!session) return
    const next = transitionSessionStatus(session, 'running', session.accumulatedElapsedMs)
    runningSince.current = performance.now()
    commit(next)
    if (runtime.keepAwake) void wakeLock.request()
  }
  function abort() {
    if (
      !session ||
      !window.confirm(
        language === 'es'
          ? '¿Abortar esta preparación? Los eventos registrados se conservarán.'
          : 'Abort this brew? Logged events will be preserved.',
      )
    )
      return
    const elapsed = currentElapsed(),
      next = transitionSessionStatus({ ...session, accumulatedElapsedMs: elapsed }, 'aborted', elapsed)
    commit(next)
    void wakeLock.release()
    navigate(`/brewprint/${next.id}`)
  }

  if (isLoading || !session)
    return (
      <div className="fixed inset-0 z-[100] grid place-items-center bg-[#151210] text-white">
        {language === 'es' ? 'Cargando live…' : 'Loading live...'}
      </div>
    )
  const step = session.protocolSnapshot.steps[session.currentStepIndex]
  const stepStarted =
    !!step &&
    session.events.some(
      (event) =>
        event.stepId === step.id && (event.type === 'pour_started' || event.type === 'drawdown_started'),
    )
  const stepStopped =
    !!step && session.events.some((event) => event.stepId === step.id && event.type === 'pour_completed')
  const progress = session.protocolSnapshot.steps.length
    ? Math.round((session.currentStepIndex / session.protocolSnapshot.steps.length) * 100)
    : 0
  const nextIn = step?.targetStartSeconds === undefined ? null : step.targetStartSeconds * 1000 - elapsedMs

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-[#151210] text-white"
      aria-label="Live"
    >
      {count !== null && (
        <div className="absolute inset-0 z-20 grid place-items-center bg-[#151210]">
          <p aria-live="assertive" className="font-mono text-9xl font-bold">
            {count || (language === 'es' ? 'Comenzar' : 'Start')}
          </p>
        </div>
      )}
      <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold uppercase tracking-widest text-white/55">
            {session.protocolSnapshot.method} ·{' '}
            {session.mode === 'timer_only'
              ? language === 'es'
                ? 'Solo timer'
                : 'Timer only'
              : language === 'es'
                ? 'Balanza manual'
                : 'Manual scale'}
          </p>
          <h1 className="truncate font-bold">{session.protocolSnapshot.title}</h1>
        </div>
        <span className="ml-auto shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs">
          {language === 'es' ? 'Etapa' : 'Stage'}{' '}
          {Math.min(session.currentStepIndex + 1, session.protocolSnapshot.steps.length)}/
          {session.protocolSnapshot.steps.length}
        </span>
      </header>
      <main className="flex min-h-0 flex-1 flex-col justify-between px-4 py-4 text-center sm:mx-auto sm:w-full sm:max-w-xl">
        <div>
          <p
            aria-live="polite"
            className="font-mono text-[clamp(4rem,19vw,7.5rem)] font-bold leading-none tracking-tight"
          >
            {formatTime(elapsedMs)}
          </p>
          {nextIn !== null && nextIn > 0 && (
            <p className="mt-2 text-sm text-white/60">
              {language === 'es' ? 'Próxima acción en' : 'Next action in'} {Math.ceil(nextIn / 1000)} s
            </p>
          )}
        </div>
        <section className="my-3">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-caramel">{step?.type || 'final'}</p>
          <h2 className="mt-2 font-display text-[clamp(2rem,9vw,3.5rem)] leading-none">
            {step?.title || (language === 'es' ? 'Finalizar' : 'Finish')}
          </h2>
          <p className="mx-auto mt-3 max-w-md text-lg leading-6 text-white/75">{step?.instruction}</p>
          {step?.targetEndMassGrams !== undefined && (
            <p className="mt-4 text-xl font-extrabold text-[#f0b184]">
              {language === 'es'
                ? `Masa objetivo acumulada: ${step.targetEndMassGrams} g`
                : `Target accumulated mass: ${step.targetEndMassGrams} g`}
            </p>
          )}
        </section>
        <div>
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-caramel" style={{ width: `${progress}%` }} />
          </div>
          <div className="h-20 overflow-hidden opacity-80">
            <BrewCurveChart
              compact
              target={buildTargetBrewCurve(session.protocolSnapshot)}
              events={session.events}
            />
          </div>
        </div>
        <section
          className="grid gap-3"
          aria-label={language === 'es' ? 'Acciones de la etapa' : 'Stage actions'}
        >
          {finishError ? (
            <div className="rounded-2xl border border-fruit/50 bg-fruit/15 p-4 text-left" role="alert">
              <p className="text-sm font-bold">{finishError}</p>
              <Button
                className="mt-3 min-h-14 w-full"
                variant="accent"
                disabled={finishing}
                onClick={() => void finish()}
              >
                <RotateCcw /> {language === 'es' ? 'Reintentar guardado' : 'Retry saving'}
              </Button>
            </div>
          ) : session.status === 'paused' ? (
            <Button className="min-h-14 text-base" variant="accent" onClick={resume}>
              <Play /> {language === 'es' ? 'Reanudar' : 'Resume'}
            </Button>
          ) : stepStopped && session.mode === 'manual_scale' ? (
            <div className="rounded-2xl bg-white/10 p-4">
              <label className="block text-left text-sm font-bold">
                {language === 'es' ? 'Masa real confirmada (g)' : 'Confirmed actual mass (g)'}
                <input
                  autoFocus
                  inputMode="decimal"
                  className="mt-2 min-h-14 w-full rounded-xl bg-white px-4 text-2xl font-bold text-espresso"
                  value={massInput}
                  onChange={(event) => setMassInput(event.target.value)}
                />
              </label>
              <Button className="mt-3 min-h-14 w-full" variant="accent" onClick={confirmMass}>
                <Scale /> {language === 'es' ? 'Alcancé este peso' : 'Reached this mass'}
              </Button>
            </div>
          ) : step && ['pour', 'bloom', 'drawdown'].includes(step.type) ? (
            <>
              {/* Action buttons are optional confirmations — timer auto-advances regardless */}
              {!stepStarted ? (
                <Button className="min-h-16 text-lg" variant="accent" onClick={startStepAction}>
                  {step.type === 'drawdown' ? <Waves /> : <Droplets />}
                  {step.type === 'drawdown'
                    ? language === 'es'
                      ? 'Iniciar drawdown'
                      : 'Start drawdown'
                    : language === 'es'
                      ? 'Iniciar vertido'
                      : 'Start pour'}
                </Button>
              ) : (
                <Button
                  className="min-h-16 bg-fruit text-lg text-white hover:bg-fruit/90"
                  onClick={stopStepAction}
                >
                  <CircleStop />
                  {step.type === 'drawdown'
                    ? language === 'es'
                      ? 'Terminar drawdown'
                      : 'End drawdown'
                    : language === 'es'
                      ? 'Detener vertido'
                      : 'Stop pour'}
                </Button>
              )}
            </>
          ) : step ? (
            <Button className="min-h-16 text-lg opacity-70" variant="accent" onClick={completeSimpleStep}>
              {step.type === 'swirl' ? <RotateCcw /> : step.type === 'agitation' ? <Hand /> : <Check />}
              {step.type === 'swirl'
                ? language === 'es'
                  ? '✓ Swirl hecho'
                  : '✓ Swirl done'
                : step.type === 'agitation'
                  ? language === 'es'
                    ? '✓ Agitación hecha'
                    : '✓ Agitation done'
                  : language === 'es'
                    ? '✓ Completar etapa'
                    : '✓ Complete stage'}
            </Button>
          ) : (
            <Button className="min-h-16" variant="accent" disabled={finishing} onClick={() => void finish()}>
              <Check /> {language === 'es' ? 'Finalizar' : 'Finish'}
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2">
            {session.status === 'running' && (
              <Button className="min-h-12 border-white/15 text-white" variant="outline" onClick={pause}>
                <Pause /> {language === 'es' ? 'Pausar' : 'Pause'}
              </Button>
            )}
            <Button className="min-h-12 text-white/65" variant="ghost" onClick={abort}>
              <X /> {language === 'es' ? 'Abortar' : 'Abort'}
            </Button>
          </div>
        </section>
      </main>
    </div>
  )
}
