/**
 * NaturalProcess — Paleta mora/fermentada con granos y círculos concéntricos
 * Inspirado en cafés de proceso natural y anaeróbico
 * Paleta: #6B2D8B → #C77DFF → fondo crema rosado
 */
import React, { useMemo } from 'react'
import type { ShareTemplateProps } from '../types'
import { Random } from '../utils/shapeGenerator'

export const NaturalProcess: React.FC<ShareTemplateProps> = ({ data, visibleFields, variant }) => {
  const rng = useMemo(() => new Random(`natural-${variant.seed}-${variant.shapeVariant}`), [variant])

  const shapes = useMemo(() => {
    const items: Array<{ type: 'concentric' | 'bean' | 'arc', x: number, y: number, size: number, opacity: number, rot: number }> = []
    const count = rng.nextInt(5, 9)
    for (let i = 0; i < count; i++) {
      items.push({
        type: rng.choice(['concentric', 'bean', 'arc'] as const),
        x: rng.nextInt(-100, 1180),
        y: rng.nextInt(-100, 2020),
        size: rng.nextInt(60, 360),
        opacity: rng.nextInt(5, 20) / 100,
        rot: rng.nextInt(0, 360),
      })
    }
    return items
  }, [rng])

  const bg = variant.accentVariant % 2 === 0
    ? 'linear-gradient(135deg, #F4E8FF 0%, #EDD9FF 35%, #D8B4FE 100%)'
    : 'linear-gradient(150deg, #FFF0FB 0%, #EDD9FF 40%, #C4B5FD 100%)'

  const accentColor = '#6B2D8B'
  const brightColor = '#A855F7'

  return (
    <div className="w-full h-full font-sans relative overflow-hidden flex flex-col" style={{ background: bg }}>

      {/* Background SVG shapes */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
        {shapes.map((s, i) => (
          <g key={i} transform={`translate(${s.x}, ${s.y}) rotate(${s.rot})`} opacity={s.opacity}>
            {s.type === 'concentric' ? (
              <>
                <circle cx="0" cy="0" r={s.size} fill="none" stroke={accentColor} strokeWidth={s.size * 0.04} />
                <circle cx="0" cy="0" r={s.size * 0.65} fill="none" stroke={accentColor} strokeWidth={s.size * 0.025} />
                <circle cx="0" cy="0" r={s.size * 0.32} fill={brightColor} opacity="0.4" />
              </>
            ) : s.type === 'bean' ? (
              <>
                <ellipse cx="0" cy="0" rx={s.size * 0.38} ry={s.size * 0.58} fill={accentColor} />
                <line x1="0" y1={-s.size * 0.5} x2="0" y2={s.size * 0.5}
                  stroke="rgba(255,255,255,0.3)" strokeWidth={s.size * 0.05} strokeLinecap="round" />
              </>
            ) : (
              // Arc / half-moon
              <path
                d={`M ${-s.size} 0 A ${s.size} ${s.size} 0 0 1 ${s.size} 0`}
                fill="none"
                stroke={brightColor}
                strokeWidth={s.size * 0.06}
                strokeLinecap="round"
              />
            )}
          </g>
        ))}

        {/* Large central grano decorativo */}
        <g transform="translate(900, 200) rotate(25)" opacity="0.08">
          <ellipse cx="0" cy="0" rx="200" ry="300" fill={accentColor} />
          <line x1="0" y1="-270" x2="0" y2="270" stroke="white" strokeWidth="14" strokeLinecap="round" />
        </g>
      </svg>

      {/* Eyebrow */}
      <div className="relative z-10 p-12 pb-0">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full" style={{ background: accentColor }} />
          <span className="font-mono text-sm uppercase tracking-[.3em]" style={{ color: accentColor }}>
            {data.contentType === 'brew' ? 'Preparación' : data.contentType === 'coffee' ? 'Café' : 'Receta'}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 flex flex-col justify-center p-12 gap-8">
        {visibleFields.method && data.method && (
          <span className="font-mono font-bold uppercase tracking-widest text-xl px-5 py-2 rounded-full border-2 self-start"
            style={{ borderColor: accentColor, color: accentColor }}>
            {data.method}
          </span>
        )}

        {visibleFields.recipeName && (
          <h1 className="font-black leading-[0.88] tracking-tight" style={{ fontSize: 'clamp(4rem, 8vw, 7rem)', color: accentColor }}>
            {data.recipeName || data.title}
          </h1>
        )}

        {visibleFields.coffee && data.coffee && (
          <div className="bg-white/40 backdrop-blur-md rounded-3xl p-8 border border-white/60">
            <p className="text-2xl font-bold" style={{ color: accentColor }}>{data.coffee.name}</p>
            <p className="text-lg mt-1" style={{ color: `${accentColor}99` }}>
              {[data.coffee.roaster, data.coffee.origin, data.coffee.process].filter(Boolean).join(' · ')}
            </p>
            {data.coffee.variety && (
              <p className="text-sm font-mono mt-2" style={{ color: brightColor }}>
                {data.coffee.variety}
              </p>
            )}
          </div>
        )}

        {visibleFields.parameters && data.parameters && (
          <div className="flex flex-wrap gap-4">
            {[
              data.parameters.ratio && { label: 'Ratio', value: data.parameters.ratio },
              data.parameters.temperatureC && { label: 'Temp', value: `${data.parameters.temperatureC}°C` },
              data.parameters.brewTime && { label: 'Tiempo', value: data.parameters.brewTime },
              data.parameters.doseG && { label: 'Dosis', value: `${data.parameters.doseG}g` },
            ].filter(Boolean).map((item) => item && (
              <div key={item.label} className="flex-1 min-w-[120px] bg-white/50 backdrop-blur-sm rounded-2xl p-5 text-center border border-white/70">
                <p className="font-mono font-black text-3xl" style={{ color: accentColor }}>{item.value}</p>
                <p className="text-sm uppercase tracking-widest mt-1" style={{ color: `${accentColor}80` }}>{item.label}</p>
              </div>
            ))}
          </div>
        )}

        {visibleFields.sensoryNotes && data.sensoryNotes && data.sensoryNotes.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {data.sensoryNotes.slice(0, 6).map((note, i) => (
              <span key={i} className="px-4 py-2 rounded-full text-lg font-medium"
                style={{ background: `${accentColor}18`, color: accentColor, border: `1px solid ${accentColor}30` }}>
                {note}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="relative z-10 px-12 py-8 flex justify-between items-center border-t border-purple-300/30">
        <p className="font-mono font-bold text-sm" style={{ color: accentColor }}>brew.it.again()</p>
        {data.score && (
          <span className="font-mono font-black text-lg" style={{ color: brightColor }}>
            {(data.score / 20).toFixed(1)} ★
          </span>
        )}
      </footer>
    </div>
  )
}
