import type { BrewCurve, BrewSessionEvent } from '../domain/types'

function formatTime(ms: number) { const seconds = Math.round(ms / 1000); return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` }

export function BrewCurveChart({ target, observed, events = [], compact = false }: { target: BrewCurve; observed?: BrewCurve; events?: BrewSessionEvent[]; compact?: boolean }) {
  const allPoints = [...target.points, ...(observed?.points ?? [])]
  const maxTime = Math.max(1, ...allPoints.map((point) => point.elapsedMs), ...events.map((event) => event.elapsedMs))
  const maxMass = Math.max(1, ...allPoints.map((point) => point.cumulativeMassGrams))
  const width = 640, height = compact ? 150 : 260, left = compact ? 8 : 52, right = 12, top = 12, bottom = compact ? 8 : 40
  const x = (value: number) => left + value / maxTime * (width - left - right)
  const y = (value: number) => height - bottom - value / maxMass * (height - top - bottom)
  const path = (curve: BrewCurve) => curve.points.map((point, index) => `${index ? 'L' : 'M'} ${x(point.elapsedMs)} ${y(point.cumulativeMassGrams)}`).join(' ')
  const markers = events.filter((event) => ['pour_started', 'pour_completed', 'drawdown_started', 'drawdown_completed'].includes(event.type))
  return <figure className="w-full" aria-labelledby={`curve-caption-${target.points.length}-${events.length}`}>
    <svg className="w-full overflow-visible" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={observed ? 'Curva objetivo y reconstrucción desde checkpoints manuales' : 'Curva objetivo con eventos temporales'}>
      {!compact && <><line x1={left} y1={height-bottom} x2={width-right} y2={height-bottom} stroke="currentColor" opacity=".25"/><line x1={left} y1={top} x2={left} y2={height-bottom} stroke="currentColor" opacity=".25"/><text x={left} y={height-8} fontSize="12" fill="currentColor">0:00</text><text x={width-right} y={height-8} textAnchor="end" fontSize="12" fill="currentColor">{formatTime(maxTime)}</text><text x={8} y={top+8} fontSize="12" fill="currentColor">{maxMass} g</text></>}
      {markers.map((event) => <line key={event.id} x1={x(event.elapsedMs)} x2={x(event.elapsedMs)} y1={top} y2={height-bottom} stroke="currentColor" strokeDasharray="3 5" opacity=".24"/>)}
      <path d={path(target)} fill="none" stroke="#9b4a24" strokeWidth={compact ? 5 : 4} strokeLinecap="round" strokeLinejoin="round"/>
      {observed && <><path d={path(observed)} fill="none" stroke="#28614f" strokeWidth="4" strokeDasharray="10 7" strokeLinecap="round" strokeLinejoin="round"/>{observed.points.map((point) => <circle key={`${point.elapsedMs}-${point.cumulativeMassGrams}`} cx={x(point.elapsedMs)} cy={y(point.cumulativeMassGrams)} r="5" fill="#f3efe8" stroke="#28614f" strokeWidth="3"/>)}</>}
    </svg>
    {!compact && <figcaption id={`curve-caption-${target.points.length}-${events.length}`} className="mt-3 flex flex-wrap gap-4 text-xs text-soft"><span><i className="mr-2 inline-block h-0.5 w-7 bg-caramel align-middle"/>Objetivo de receta</span>{observed ? <span><i className="mr-2 inline-block w-7 border-t-2 border-dashed border-leaf align-middle"/>Reconstrucción desde checkpoints manuales</span> : <span>Esta preparación no contiene medición de masa.</span>}</figcaption>}
  </figure>
}
