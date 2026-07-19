import React, { useMemo } from 'react'
import type { ShareTemplateProps } from '../types'
import { Random } from '../utils/shapeGenerator'

export const EspressoBlaze: React.FC<ShareTemplateProps> = ({ data, visibleFields, variant }) => {
  const rng = useMemo(() => new Random(`blaze-${variant.seed}-${variant.shapeVariant}`), [variant])

  const drops = useMemo(() => {
    const items = []
    const count = rng.nextInt(4, 7)
    for (let i = 0; i < count; i++) {
      items.push({
        x: rng.nextInt(-80, 1160),
        y: rng.nextInt(-80, 2000),
        size: rng.nextInt(80, 320),
        rot: rng.nextInt(0, 360),
        opacity: rng.nextInt(6, 18) / 100,
        type: rng.choice(['drop', 'bean', 'circle'] as const),
      })
    }
    return items
  }, [rng])

  return (
    <div className="w-full h-full font-sans relative overflow-hidden flex flex-col"
      style={{ background: 'linear-gradient(145deg, #C4622D 0%, #8B3A0F 40%, #5C1F00 100%)' }}>

      {/* Decorative background shapes */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
        {drops.map((d, i) => (
          <g key={i} transform={`translate(${d.x}, ${d.y}) rotate(${d.rot})`} opacity={d.opacity}>
            {d.type === 'drop' ? (
              <ellipse cx="0" cy="0" rx={d.size * 0.45} ry={d.size * 0.65} fill="#FF9A56" />
            ) : d.type === 'bean' ? (
              <>
                <ellipse cx="0" cy="0" rx={d.size * 0.42} ry={d.size * 0.62} fill="#E8732A" />
                <line x1="0" y1={-d.size * 0.55} x2="0" y2={d.size * 0.55} stroke="rgba(0,0,0,0.3)" strokeWidth={d.size * 0.04} strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="0" cy="0" r={d.size * 0.5} fill="none" stroke="#FF9A56" strokeWidth={d.size * 0.04} />
                <circle cx="0" cy="0" r={d.size * 0.3} fill="none" stroke="#FF9A56" strokeWidth={d.size * 0.025} opacity="0.6" />
              </>
            )}
          </g>
        ))}
      </svg>

      {/* Top badge */}
      <div className="relative z-10 p-12 pb-0">
        <div className="inline-flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-[#FF9A56]" />
          <span className="font-mono text-sm tracking-[.3em] uppercase text-[#FF9A56]">brew.it.again()</span>
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 flex-1 flex flex-col justify-center p-12 gap-8">
        {visibleFields.method && data.method && (
          <div>
            <span className="font-mono text-[#FF9A56] text-2xl tracking-widest uppercase border border-[#FF9A56]/40 px-5 py-2 rounded-full">
              {data.method}
            </span>
          </div>
        )}

        {visibleFields.recipeName && (
          <h1 className="text-[5.5rem] font-black tracking-tight leading-[0.9] text-white max-w-xl" style={{ textShadow: '0 4px 24px rgba(0,0,0,0.4)' }}>
            {data.recipeName || data.title}
          </h1>
        )}

        {visibleFields.coffee && data.coffee && (
          <div>
            <p className="text-3xl font-semibold text-white/95">{data.coffee.name}</p>
            <p className="text-xl text-[#FF9A56]/90 mt-1">
              {[data.coffee.roaster, data.coffee.origin].filter(Boolean).join(' · ')}
            </p>
          </div>
        )}

        {visibleFields.parameters && data.parameters && (
          <div className="flex flex-wrap gap-5 mt-2">
            {[
              data.parameters.ratio && { label: 'Ratio', value: data.parameters.ratio },
              data.parameters.temperatureC && { label: 'Temp', value: `${data.parameters.temperatureC}°C` },
              data.parameters.brewTime && { label: 'Tiempo', value: data.parameters.brewTime },
              data.parameters.doseG && { label: 'Dosis', value: `${data.parameters.doseG}g` },
            ].filter(Boolean).map((item) => item && (
              <div key={item.label} className="text-center bg-black/20 backdrop-blur-sm rounded-2xl px-6 py-4 border border-white/10">
                <p className="font-mono font-black text-3xl text-white">{item.value}</p>
                <p className="text-sm uppercase tracking-widest text-white/60 mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        )}

        {visibleFields.sensoryNotes && data.sensoryNotes && data.sensoryNotes.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {data.sensoryNotes.slice(0, 5).map((note, i) => (
              <span key={i} className="px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white text-lg backdrop-blur-sm">
                {note}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Score */}
      {data.score && (
        <div className="relative z-10 px-12 pb-4">
          <div className="flex items-center gap-3">
            <div className="text-5xl font-black text-[#FF9A56]">{(data.score / 20).toFixed(1)}</div>
            <div className="text-white/40 text-2xl">/5</div>
            <span className="text-[#FF9A56] text-3xl">★</span>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="relative z-10 px-12 py-8 border-t border-white/10">
        <div className="flex items-center justify-between">
          {visibleFields.attribution && data.attribution?.originalAuthor && (
            <p className="text-white/50 text-sm">Por {data.attribution.originalAuthor}</p>
          )}
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-[#FF9A56]" />
            <p className="font-mono text-white/70 text-sm">#specialtycoffee</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
