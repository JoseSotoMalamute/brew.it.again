import { beforeEach, describe, expect, it } from 'vitest'
import {
  MeasurementSourceNotImplementedError,
  appendBrewSessionEvent,
  buildObservedBrewCurve,
  buildTargetBrewCurve,
  calculateDrawdownMetrics,
  calculateFlowSegments,
  calculateMassMetrics,
  calculateTemporalMetrics,
  compareBrewPrints,
  compareBrewSteps,
  completeBrewSession,
  createBrewSession,
  createMeasurementSource,
  generateBrewPrint,
  legacyCafeLogToBrewProtocol,
  makeBrewSessionEvent,
  recipeVersionToBrewProtocol,
  transitionSessionStatus,
  type BrewProtocol,
  type BrewSession,
} from '@/features/brewprint'
import { MAX_BREW_SESSION_EVENTS } from '@/config/brewPrintThresholds'
import { findInterruptedBrewSession, getLocalBrewSession, saveLocalBrewSession } from '@/features/brewprint/services/localSessionStore'
import type { CafeLog, Recipe, RecipeVersion } from '@/types'

const protocol: BrewProtocol = {
  id: 'protocol-v1', recipeId: 'recipe', recipeVersionId: 'v1', method: 'V60', title: 'Tres vertidos',
  coffeeDoseGrams: 15, totalWaterGrams: 250, targetDurationSeconds: 180, schemaVersion: 1,
  steps: [
    { id:'bloom',order:1,type:'bloom',title:'Bloom',instruction:'Hasta 50 g',targetStartSeconds:0,targetEndSeconds:10,targetDurationSeconds:10,targetStartMassGrams:0,targetEndMassGrams:50,requiresMassCheckpoint:true },
    { id:'pour-2',order:2,type:'pour',title:'Vertido 2',instruction:'Hasta 150 g',targetStartSeconds:45,targetEndSeconds:65,targetDurationSeconds:20,targetStartMassGrams:50,targetEndMassGrams:150,requiresMassCheckpoint:true },
    { id:'pour-3',order:3,type:'pour',title:'Vertido 3',instruction:'Hasta 250 g',targetStartSeconds:90,targetEndSeconds:110,targetDurationSeconds:20,targetStartMassGrams:150,targetEndMassGrams:250,requiresMassCheckpoint:true },
    { id:'drawdown',order:4,type:'drawdown',title:'Drawdown',instruction:'Espera',targetStartSeconds:110,targetEndSeconds:180,targetDurationSeconds:70,targetStartMassGrams:250,targetEndMassGrams:250 },
  ],
}

function session(mode: BrewSession['mode'] = 'manual_scale'): BrewSession {
  return { ...createBrewSession({ id:`session-${mode}`,userId:'user',coffeeId:'coffee',activeBagId:'bag',protocol,mode }), status:'running', startedAt:'2026-07-15T12:00:00.000Z' }
}

function event(id: string, type: Parameters<typeof makeBrewSessionEvent>[0], elapsedMs: number, stepId?: string, target?: number, actual?: number) {
  return { ...makeBrewSessionEvent(type, elapsedMs, { stepId, targetMassGrams:target, actualMassGrams:actual, source:actual === undefined ? 'manual_button':'manual_scale_checkpoint' }), id }
}

function completedManual(overrides: Partial<BrewSession> = {}) {
  const base = session()
  const events = [
    event('s','session_started',0), event('b1','pour_started',2000,'bloom'), event('b2','pour_completed',12000,'bloom'), event('m1','mass_checkpoint',12000,'bloom',50,52), event('bc','step_completed',12000,'bloom'),
    event('p21','pour_started',51000,'pour-2'), event('p22','pour_completed',72000,'pour-2'), event('m2','mass_checkpoint',72000,'pour-2',150,148), event('p2c','step_completed',72000,'pour-2'),
    event('p31','pour_started',92000,'pour-3'), event('p32','pour_completed',113000,'pour-3'), event('m3','mass_checkpoint',113000,'pour-3',250,253), event('p3c','step_completed',113000,'pour-3'),
    event('d1','drawdown_started',113000,'drawdown'), event('d2','drawdown_completed',190000,'drawdown'), event('dc','step_completed',190000,'drawdown'), event('done','session_completed',190000),
  ]
  return { ...base, ...overrides, status:'completed' as const, events, accumulatedElapsedMs:190000, actualDurationSeconds:190, completedAt:'2026-07-15T12:03:10.000Z' }
}

beforeEach(() => localStorage.clear())

describe('BrewPrint protocol and curves', () => {
  it('converts a structured recipe version into an executable protocol', () => {
    const recipe = { id:'recipe',coffeeId:'coffee',method:'V60',authorId:'u',title:'V60 dulce',objective:'Dulzor',rootRecipeId:'recipe',visibility:'public',status:'stable',currentVersionId:'v1',schemaVersion:1 } satisfies Recipe
    const version = { id:'v1',recipeId:'recipe',versionNumber:1,targetTemperatureC:93,parameters:{method:'V60',coffeeDoseGrams:15,waterInputGrams:250,ratioWaterPerCoffee:16.67,waterTemperatureC:92,brewTimeSeconds:180,pourPattern:[{order:1,startTimeSeconds:0,targetWaterGrams:50,durationSeconds:10},{order:2,startTimeSeconds:45,targetWaterGrams:150,durationSeconds:20}]},changeSummary:'Base',createdByUserId:'u',schemaVersion:1 } satisfies RecipeVersion
    const result = recipeVersionToBrewProtocol(version, recipe)
    expect(result.steps.map((step) => step.type)).toEqual(['bloom','pour','drawdown'])
    expect(result.steps[1]?.targetStartMassGrams).toBe(50)
    expect(result.waterTemperatureC).toBe(93)
  })
  it('converts a legacy recipe without inventing missing timing', () => {
    const log = { id:'log',coffeeName:'Café',method:'V60',coffeeDose:15,waterAmount:250,temperature:94,brewTimeSeconds:180,pours:'00:00 hasta 50 g; 00:45 hasta 150 g; Finaliza con swirl' } as CafeLog
    const result = legacyCafeLogToBrewProtocol(log)
    expect(result.steps[0]).toMatchObject({ targetStartSeconds:0,targetEndMassGrams:50 })
    expect(result.steps[2]).toMatchObject({ type:'swirl',targetStartSeconds:undefined,targetEndMassGrams:undefined })
    expect(result.waterTemperatureC).toBe(94)
  })
  it('builds the target curve with linear pour and constant drawdown points', () => {
    const curve = buildTargetBrewCurve(protocol)
    expect(curve.source).toBe('recipe_target')
    expect(curve.points).toContainEqual({ elapsedMs:110000,cumulativeMassGrams:250 })
    expect(curve.points.at(-1)).toEqual({ elapsedMs:180000,cumulativeMassGrams:250 })
  })
  it('never creates observed mass in timer-only mode', () => {
    const timer = session('timer_only')
    timer.events = [event('fake','mass_checkpoint',1000,'bloom',50,50)]
    expect(buildObservedBrewCurve(timer)).toBeNull()
    expect(generateBrewPrint(timer).massMetrics).toBeUndefined()
  })
  it('reconstructs a manual curve only with at least two real checkpoints', () => {
    const manual = session()
    manual.events = [event('m1','mass_checkpoint',10000,'bloom',50,52)]
    expect(buildObservedBrewCurve(manual)).toBeNull()
    manual.events.push(event('m2','mass_checkpoint',60000,'pour-2',150,148))
    expect(buildObservedBrewCurve(manual)).toMatchObject({ source:'manual_reconstruction',interpolation:'linear',points:[{elapsedMs:10000,cumulativeMassGrams:52},{elapsedMs:60000,cumulativeMassGrams:148}] })
  })
})

describe('BrewPrint analytics', () => {
  it('calculates start, end, duration and mass errors per step', () => {
    const comparisons = compareBrewSteps(completedManual())
    expect(comparisons[0]).toMatchObject({ actualStartSeconds:2,startErrorSeconds:2,actualEndSeconds:12,endErrorSeconds:2,durationErrorSeconds:0,massErrorGrams:2 })
    expect(comparisons[1]).toMatchObject({ startErrorSeconds:6,endErrorSeconds:7,durationErrorSeconds:1,massErrorGrams:-2,status:'late' })
  })
  it('uses documented versioned temporal and mass adherence', () => {
    const current = completedManual()
    const temporal = calculateTemporalMetrics(current), mass = calculateMassMetrics(current)
    expect(temporal.completedSteps).toBe(4)
    expect(temporal.temporalAdherencePercent).toBeGreaterThanOrEqual(0)
    expect(mass).toMatchObject({ checkpointCount:3,finalMassErrorGrams:3,maximumCheckpointErrorGrams:3 })
    expect(generateBrewPrint(current).analysisMethodVersion).toBe('brewprint-phase1-v1')
  })
  it('calculates average flow between checkpoints, never instantaneous flow', () => {
    const flows = calculateFlowSegments(completedManual())
    expect(flows).toHaveLength(2)
    expect(flows[0]).toMatchObject({ deltaMassGrams:96,durationSeconds:60,averageFlowGramsPerSecond:1.6,source:'manual_scale_checkpoint' })
  })
  it('compares drawdown with target and previous session', () => {
    const current = completedManual(), previous = completedManual({ id:'previous' })
    previous.actualDurationSeconds = 200
    previous.events = previous.events.map((item) => item.id === 'd2' ? {...item,elapsedMs:200000} : item)
    expect(calculateDrawdownMetrics(current)).toMatchObject({ actualStartSeconds:113,actualDurationSeconds:77,durationErrorSeconds:7 })
    const delta = compareBrewPrints(generateBrewPrint(current), generateBrewPrint(previous))
    expect(delta.totalDurationDeltaSeconds).toBe(-10)
    expect(delta.drawdownDurationDeltaSeconds).toBe(-10)
  })
  it('generates an explicit mass-aware BrewPrint', () => {
    const result = generateBrewPrint(completedManual())
    expect(result.observedCurve?.source).toBe('manual_reconstruction')
    expect(result.dataAvailability).toEqual({ timing:true,mass:true,continuousMass:false,flow:true })
    expect(result.limitations.join(' ')).toContain('no es una medición continua')
  })
})

describe('Brew session engine, sources and recovery', () => {
  it('completes a log-after-brewing session without entering the live timer and is idempotent', () => {
    const created = createBrewSession({ userId:'u',coffeeId:'c',activeBagId:'bag',brewSetupId:'setup',protocol,mode:'timer_only' })
    const completed = completeBrewSession(created, 0)
    expect(completed).toMatchObject({ status:'completed',activeBagId:'bag',brewSetupId:'setup',actualDurationSeconds:0 })
    expect(completed.events.map((item) => item.type)).toEqual(['session_started','session_completed'])
    expect(completeBrewSession(completed, 9999)).toBe(completed)
  })
  it('pauses and resumes while keeping accumulated monotonic time', () => {
    let current = createBrewSession({ userId:'u',coffeeId:'c',protocol,mode:'timer_only' })
    current = transitionSessionStatus(current,'running',0)
    current = transitionSessionStatus(current,'paused',12345)
    current = transitionSessionStatus(current,'running',12345)
    expect(current.events.map((item) => item.type)).toEqual(['session_started','session_paused','session_resumed'])
    expect(current.accumulatedElapsedMs).toBe(12345)
  })
  it('deduplicates deterministic events and enforces the 64-event maximum', () => {
    let current = session('timer_only')
    const duplicate = event('same','manual_note',1)
    current = appendBrewSessionEvent(current, duplicate)
    expect(appendBrewSessionEvent(current, duplicate).events).toHaveLength(1)
    current = { ...current, events:[] }
    for (let index=0; index<MAX_BREW_SESSION_EVENTS; index += 1) current = appendBrewSessionEvent(current,event(String(index),'manual_note',index))
    expect(() => appendBrewSessionEvent(current,event('overflow','manual_note',65))).toThrow(/máximo/)
  })
  it('creates only implemented measurement sources and returns a typed error for future ones', () => {
    expect(createMeasurementSource('timer_only').capabilities.massCheckpoints).toBe(false)
    expect(createMeasurementSource('manual_scale').capabilities.massCheckpoints).toBe(true)
    expect(() => createMeasurementSource('audio_estimated')).toThrow(MeasurementSourceNotImplementedError)
  })
  it('persists and recovers an interrupted session locally', async () => {
    const current = session('timer_only')
    await saveLocalBrewSession(current,true)
    expect((await getLocalBrewSession(current.id))?.pendingSync).toBe(true)
    expect((await findInterruptedBrewSession(current.userId))?.id).toBe(current.id)
  })
})
