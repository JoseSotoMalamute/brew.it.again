/* eslint-disable react-hooks/set-state-in-effect -- Hydrates selections when async recipe context arrives. */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BellRing, Check, ClipboardCheck, Play, Scale, Settings2, Timer } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { ActiveBag } from '@/types'
import { listActiveBags } from '@/services/data'
import { listBrewSetups } from '@/features/recipes/repository'
import type { BrewCuePreferences, BrewProtocol, BrewSessionMode } from '../domain/types'
import { completeBrewSession, createBrewSession as createSession } from '../domain/sessionEngine'
import { BrewCueService, supportsSpeech, supportsVibration } from '../services/cues'
import {
  deleteLocalBrewSession,
  findInterruptedBrewSession,
  saveLocalBrewSession,
} from '../services/localSessionStore'
import { persistBrewSession } from '../services/brewSessionRepository'
import { BrewWakeLockService } from '../services/wakeLock'

interface PreflightContext {
  coffeeId: string
  coffeeName: string
  coffeeLotId?: string
  defaultActiveBagId?: string
  defaultBrewSetupId?: string
  protocol: BrewProtocol
  brewPlanId?: string
  legacyCafeLogId?: string
  temperatureC?: number
  grind?: string
}

const cueKey = 'cafelog:brew-cues-v1'
const defaultCues: BrewCuePreferences = { sound: true, speech: false, vibration: true }

function readCues(): BrewCuePreferences {
  try {
    return { ...defaultCues, ...JSON.parse(localStorage.getItem(cueKey) || '{}') }
  } catch {
    return defaultCues
  }
}

function formatTime(seconds?: number) {
  if (seconds === undefined) return 'No definido'
  return `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`
}

export function BrewPreflight({ context, loading }: { context: PreflightContext | null; loading: boolean }) {
  const { user } = useAuth(),
    navigate = useNavigate()
  const client = useQueryClient()
  const [mode, setMode] = useState<BrewSessionMode>('timer_only')
  const [cues, setCues] = useState<BrewCuePreferences>(readCues)
  const [countdown, setCountdown] = useState(true),
    [keepAwake, setKeepAwake] = useState(true)
  const [activeBagId, setActiveBagId] = useState('')
  const [brewSetupId, setBrewSetupId] = useState(''),
    [working, setWorking] = useState(false)
  const [syncError, setSyncError] = useState('')
  const [pendingCompletedSession, setPendingCompletedSession] = useState<ReturnType<
    typeof createSession
  > | null>(null)
  const [interrupted, setInterrupted] = useState<Awaited<ReturnType<typeof findInterruptedBrewSession>>>(null)
  const wakeLockSupported = useMemo(() => new BrewWakeLockService().isSupported(), [])
  const { data: bags = [] } = useQuery({
    queryKey: ['active-bags', user?.uid],
    queryFn: () => listActiveBags(user!.uid),
    enabled: !!user,
  })
  const { data: setups = [] } = useQuery({
    queryKey: ['brew-setups', user?.uid],
    queryFn: () => listBrewSetups(user!.uid),
    enabled: !!user,
  })
  const compatibleBags = useMemo(
    () => bags.filter((bag: ActiveBag) => bag.coffeeId === context?.coffeeId),
    [bags, context?.coffeeId],
  )
  const compatibleSetups = useMemo(
    () => setups.filter((setup) => setup.method === context?.protocol.method),
    [setups, context?.protocol.method],
  )
  useEffect(() => {
    if (context?.defaultActiveBagId && compatibleBags.some((bag) => bag.id === context.defaultActiveBagId))
      setActiveBagId(context.defaultActiveBagId)
    else if (compatibleBags.length === 1) setActiveBagId(compatibleBags[0]!.id)
  }, [compatibleBags, context?.defaultActiveBagId])
  useEffect(() => {
    const preferred =
      compatibleSetups.find((setup) => setup.id === context?.defaultBrewSetupId) ??
      compatibleSetups.find((setup) => setup.isDefaultForMethod) ??
      compatibleSetups[0]
    if (preferred) setBrewSetupId(preferred.id)
  }, [compatibleSetups, context?.defaultBrewSetupId])
  useEffect(() => {
    if (user) void findInterruptedBrewSession(user.uid).then(setInterrupted)
  }, [user])
  useEffect(() => {
    localStorage.setItem(cueKey, JSON.stringify(cues))
  }, [cues])

  async function testSignals() {
    const service = new BrewCueService(cues)
    await service.playCue('countdown')
  }
  function newSession() {
    if (!user || !context) return null
    const previous = interrupted?.status === 'completed' ? interrupted.id : undefined
    return createSession({
      userId: user.uid,
      coffeeId: context.coffeeId,
      coffeeLotId: context.coffeeLotId,
      activeBagId: activeBagId || undefined,
      protocol: context.protocol,
      mode,
      previousBrewSessionId: previous,
      brewPlanId: context.brewPlanId,
      brewSetupId: brewSetupId || undefined,
    })
  }
  async function start() {
    const session = newSession()
    if (!session || working) return
    setWorking(true)
    setSyncError('')
    await saveLocalBrewSession(session, true)
    const synced = await persistBrewSession(session)
    if (!synced) {
      setSyncError('No pudimos guardar la preparación. Revisa tu conexión y vuelve a intentarlo.')
      setWorking(false)
      return
    }
    localStorage.setItem(
      `cafelog:brew-runtime:${session.id}`,
      JSON.stringify({ cues, countdown, keepAwake, legacyCafeLogId: context?.legacyCafeLogId }),
    )
    navigate(`/live/${session.id}`)
  }
  async function registerWithoutTimer() {
    const created = pendingCompletedSession ?? newSession()
    if (!created || working) return
    setWorking(true)
    setSyncError('')
    const completed = created.status === 'completed' ? created : completeBrewSession(created, 0)
    await saveLocalBrewSession(completed, true)
    const synced = await persistBrewSession(completed)
    if (!synced) {
      setPendingCompletedSession(completed)
      setSyncError(
        'No pudimos confirmar la taza ni descontar el café. No avanzamos para evitar un registro incompleto; vuelve a intentarlo.',
      )
      setWorking(false)
      return
    }
    setPendingCompletedSession(null)
    await client.invalidateQueries({ queryKey: ['active-bags'] })
    navigate(
      `/registrar?brewSession=${completed.id}${completed.activeBagId ? `&bag=${completed.activeBagId}` : ''}`,
    )
  }
  async function discardInterrupted() {
    if (!interrupted) return
    await deleteLocalBrewSession(interrupted.id)
    setInterrupted(null)
  }

  if (loading)
    return (
      <Page narrow>
        <div className="h-96 animate-pulse rounded-2xl bg-espresso/10" />
      </Page>
    )
  if (!context)
    return (
      <Page narrow>
        <Card className="p-10 text-center">
          <h1 className="font-display text-3xl">Receta no encontrada</h1>
        </Card>
      </Page>
    )
  const protocol = context.protocol
  return (
    <Page
      narrow
      eyebrow="Preparar una taza"
      title="¿La prepararás ahora?"
      description="Elige una opción. Puedes usar la guía o registrar una taza que ya hiciste."
    >
      {interrupted && (
        <Card className="mb-5 border-caramel/30 bg-caramel/5 p-5">
          <p className="font-extrabold text-espresso">Encontramos una preparación sin terminar.</p>
          <p className="mt-1 text-sm text-soft">
            {interrupted.protocolSnapshot.title} · {formatTime(interrupted.accumulatedElapsedMs / 1000)}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => navigate(`/live/${interrupted.id}`)}>Continuar</Button>
            <Button variant="outline" onClick={() => navigate(`/brewprint/${interrupted.id}?finalize=1`)}>
              Finalizar manualmente
            </Button>
            <Button variant="ghost" onClick={() => void discardInterrupted()}>
              Descartar
            </Button>
          </div>
        </Card>
      )}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-leaf to-espresso p-6 text-white md:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-white/70">
            {protocol.method} · {protocol.title}
          </p>
          <h2 className="mt-2 font-display text-3xl">{context.coffeeName}</h2>
          {protocol.objective && (
            <p className="mt-3 text-sm leading-6 text-white/80">Objetivo sensorial: {protocol.objective}</p>
          )}
        </div>
        <div className="space-y-6 p-5 md:p-8">
          <div className="rounded-2xl bg-fruit/10 p-4 text-sm font-bold text-espresso">
            Coloca el teléfono en un lugar estable y alejado del agua caliente.
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-xl bg-cream p-3">
              <strong>{protocol.coffeeDoseGrams} g</strong>
              <span className="block text-soft">dosis</span>
            </div>
            <div className="rounded-xl bg-cream p-3">
              <strong>{protocol.totalWaterGrams} g</strong>
              <span className="block text-soft">agua objetivo</span>
            </div>
            <div className="rounded-xl bg-cream p-3">
              <strong>{formatTime(protocol.targetDurationSeconds)}</strong>
              <span className="block text-soft">tiempo esperado</span>
            </div>
            {context.temperatureC !== undefined && (
              <div className="rounded-xl bg-cream p-3">
                <strong>{context.temperatureC} °C</strong>
                <span className="block text-soft">temperatura</span>
              </div>
            )}
            {context.grind && (
              <div className="col-span-2 rounded-xl bg-cream p-3">
                <strong>{context.grind}</strong>
                <span className="block text-soft">molienda</span>
              </div>
            )}
          </div>
          {compatibleBags.length > 0 && (
            <label className="grid gap-2 text-sm font-bold">
              Bolsa que usarás
              <select
                className="min-h-12 rounded-xl border border-espresso/15 bg-white px-4"
                value={activeBagId}
                onChange={(event) => setActiveBagId(event.target.value)}
              >
                <option value="">No descontar de una bolsa</option>
                {compatibleBags.map((bag) => (
                  <option key={bag.id} value={bag.id}>
                    {bag.coffeeName} · {bag.remainingWeightGrams ?? '—'} g disponibles
                  </option>
                ))}
              </select>
              <span className="text-xs font-normal text-soft">
                Al confirmar la preparación se descontarán {protocol.coffeeDoseGrams} g inmediatamente.
              </span>
            </label>
          )}
          <div className="grid gap-2 text-sm font-bold">
            <label htmlFor="brew-setup">Equipo usado (opcional)</label>
            <select
              id="brew-setup"
              className="min-h-12 rounded-xl border border-espresso/15 bg-white px-4"
              value={brewSetupId}
              onChange={(event) => setBrewSetupId(event.target.value)}
            >
              <option value="">Sin configuración guardada</option>
              {compatibleSetups.map((setup) => (
                <option key={setup.id} value={setup.id}>
                  {setup.name}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-3 text-xs">
              <Link className="font-bold text-caramel" to="/mi-cafelog/equipo">
                <Settings2 className="mr-1 inline" size={14} />
                Agregar equipo
              </Link>
              <Link className="font-bold text-caramel" to="/mi-cafelog/configuraciones">
                Crear configuración
              </Link>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              className="min-h-16 text-base"
              variant="accent"
              disabled={working}
              onClick={() => void start()}
            >
              <Play /> Preparar ahora con guía
            </Button>
            <Button
              className="min-h-16 text-base"
              variant="outline"
              disabled={working}
              onClick={() => void registerWithoutTimer()}
            >
              <ClipboardCheck /> Ya la preparé · evaluar
            </Button>
          </div>
          {syncError && (
            <p
              role="alert"
              className="rounded-xl border border-fruit/25 bg-fruit/10 p-3 text-sm font-bold text-fruit"
            >
              {syncError}
            </p>
          )}
          <details className="rounded-2xl border border-espresso/10 p-4">
            <summary className="cursor-pointer font-extrabold text-espresso">Opciones de la guía</summary>
            <div className="mt-4 space-y-5">
              <fieldset>
                <legend className="font-bold text-espresso">Registro durante la preparación</legend>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setMode('timer_only')}
                    className={`min-h-24 rounded-2xl border p-4 text-left ${mode === 'timer_only' ? 'border-caramel bg-caramel/10' : 'border-espresso/10'}`}
                  >
                    <Timer className="text-caramel" />
                    <strong className="mt-2 block">Solo timer</strong>
                    <span className="text-xs text-soft">Registra tiempos sin pedir pesos.</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('manual_scale')}
                    className={`min-h-24 rounded-2xl border p-4 text-left ${mode === 'manual_scale' ? 'border-caramel bg-caramel/10' : 'border-espresso/10'}`}
                  >
                    <Scale className="text-caramel" />
                    <strong className="mt-2 block">Balanza manual</strong>
                    <span className="text-xs text-soft">Confirma los pesos durante cada etapa.</span>
                  </button>
                </div>
              </fieldset>
              <fieldset>
                <legend className="font-bold text-espresso">Señales</legend>
                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <Toggle
                    label="Sonidos"
                    checked={cues.sound}
                    onChange={(checked) => setCues({ ...cues, sound: checked })}
                  />
                  {supportsSpeech() && (
                    <Toggle
                      label="Voz opcional"
                      checked={cues.speech}
                      onChange={(checked) => setCues({ ...cues, speech: checked })}
                    />
                  )}
                  {supportsVibration() && (
                    <Toggle
                      label="Vibración"
                      checked={cues.vibration}
                      onChange={(checked) => setCues({ ...cues, vibration: checked })}
                    />
                  )}
                  <Toggle label="Cuenta regresiva 3–2–1" checked={countdown} onChange={setCountdown} />
                  {wakeLockSupported ? (
                    <Toggle label="Mantener pantalla encendida" checked={keepAwake} onChange={setKeepAwake} />
                  ) : (
                    <p className="rounded-xl bg-cream p-3 text-soft">
                      Mantén la pantalla activa durante la preparación.
                    </p>
                  )}
                </div>
                <Button className="mt-3" variant="outline" onClick={() => void testSignals()}>
                  <BellRing size={17} /> Probar señales
                </Button>
              </fieldset>
            </div>
          </details>
          <details className="rounded-2xl border border-espresso/10 p-4">
            <summary className="cursor-pointer font-extrabold text-espresso">
              Ver {protocol.steps.length} etapas de la receta
            </summary>
            <ol className="mt-4 grid gap-2">
              {protocol.steps.map((step) => (
                <li className="flex gap-3 rounded-xl bg-cream p-3 text-sm" key={step.id}>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-caramel text-xs font-bold text-white">
                    {step.order}
                  </span>
                  <span>
                    <strong>{step.title}</strong>
                    <span className="block text-soft">{step.instruction}</span>
                  </span>
                </li>
              ))}
            </ol>
          </details>
        </div>
      </Card>
    </Page>
  )
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex min-h-12 items-center gap-3 rounded-xl border border-espresso/10 px-4">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="font-bold">{label}</span>
      {checked ? <Check className="ml-auto text-leaf" size={17} /> : null}
    </label>
  )
}
