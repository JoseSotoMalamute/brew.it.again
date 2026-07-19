/**
 * DarkRitual — Fondo negro profundo con acentos dorados, taza de café con vapor SVG
 * Paleta: obsidiana + oro líquido (#F5C842) — para preparaciones serias
 */
import React, { useMemo } from 'react'
import type { ShareTemplateProps } from '../types'
import { Random } from '../utils/shapeGenerator'

export const DarkRitual: React.FC<ShareTemplateProps> = ({ data, visibleFields, variant }) => {
  const rng = useMemo(() => new Random(`dark-${variant.seed}-${variant.shapeVariant}`), [variant])

  const rings = useMemo(() => {
    const items = []
    const count = rng.nextInt(3, 5)
    for (let i = 0; i < count; i++) {
      items.push({
        cx: rng.nextInt(100, 980),
        cy: rng.nextInt(100, 1820),
        r: rng.nextInt(60, 280),
        opacity: rng.nextInt(4, 14) / 100,
        strokeW: rng.nextInt(1, 4),
      })
    }
    return items
  }, [rng])

  return (
    <div className="w-full h-full font-sans relative overflow-hidden flex flex-col"
      style={{ background: 'linear-gradient(170deg, #0D0D0D 0%, #1A1208 50%, #0D0D0D 100%)' }}>

      {/* Gold ring decorations + cup steam shape */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
        {/* Background rings */}
        {rings.map((r, i) => (
          <circle key={i} cx={r.cx} cy={r.cy} r={r.r} fill="none" stroke="#F5C842" strokeWidth={r.strokeW} opacity={r.opacity} />
        ))}

        {/* Large decorative cup silhouette top-right */}
        <g transform="translate(780, -80) rotate(15)" opacity="0.06" fill="#F5C842">
          {/* Cup body */}
          <path d="M-120 0 L-90 300 C-90 340, 90 340, 90 300 L120 0 Z" />
          {/* Cup handle */}
          <path d="M90 60 C180 60, 200 140, 200 160 C200 210, 180 240, 90 240" fill="none" stroke="#F5C842" strokeWidth="28" />
          {/* Saucer */}
          <ellipse cx="0" cy="310" rx="180" ry="30" />
          {/* Steam wisps */}
          <path d="M-40 -30 C-40 -80, -20 -90, -20 -140 C-20 -185, -40 -195, -40 -240" fill="none" stroke="#F5C842" strokeWidth="12" strokeLinecap="round" opacity="0.8"/>
          <path d="M10 -50 C10 -100, 30 -110, 30 -165" fill="none" stroke="#F5C842" strokeWidth="10" strokeLinecap="round" opacity="0.6"/>
          <path d="M55 -20 C55 -65, 75 -75, 75 -120" fill="none" stroke="#F5C842" strokeWidth="9" strokeLinecap="round" opacity="0.5"/>
        </g>

        {/* Small V60 dripper bottom-left */}
        <g transform="translate(-30, 1580) rotate(-10)" opacity="0.07" fill="#F5C842">
          <path d="M0 0 L240 0 L120 300 Z" />
          <rect x="100" y="300" width="40" height="80" />
          <ellipse cx="120" cy="380" rx="80" ry="20" />
          {/* Ribs */}
          <line x1="80" y1="60" x2="120" y2="280" stroke="#0D0D0D" strokeWidth="6" opacity="0.4"/>
          <line x1="120" y1="40" x2="120" y2="280" stroke="#0D0D0D" strokeWidth="6" opacity="0.4"/>
          <line x1="160" y1="60" x2="120" y2="280" stroke="#0D0D0D" strokeWidth="6" opacity="0.4"/>
        </g>
      </svg>

      {/* Top strip - method */}
      <div className="relative z-10 p-12 pb-0 flex items-center gap-4">
        {visibleFields.method && data.method && (
          <span className="font-mono tracking-[.4em] uppercase text-[#F5C842] text-xl font-bold">
            — {data.method}
          </span>
        )}
      </div>

      {/* Main */}
      <div className="relative z-10 flex-1 flex flex-col justify-center p-12 gap-10">
        {visibleFields.recipeName && (
          <h1 className="font-black tracking-tight leading-[0.85] text-white"
            style={{ fontSize: 'clamp(4rem, 8vw, 7rem)', textShadow: '0 0 60px rgba(245,200,66,0.15)' }}>
            {data.recipeName || data.title}
          </h1>
        )}

        {visibleFields.coffee && data.coffee && (
          <div className="border-l-4 border-[#F5C842] pl-6">
            <p className="text-[#F5C842] font-bold text-2xl mb-1">{data.coffee.name}</p>
            <p className="text-white/50 text-lg">
              {[data.coffee.roaster, data.coffee.origin, data.coffee.process].filter(Boolean).join(' · ')}
            </p>
          </div>
        )}

        {visibleFields.parameters && data.parameters && (
          <div className="grid grid-cols-3 gap-px bg-[#F5C842]/10 rounded-2xl overflow-hidden border border-[#F5C842]/10">
            {[
              data.parameters.ratio && { label: 'Ratio', value: data.parameters.ratio },
              data.parameters.temperatureC && { label: 'Temp', value: `${data.parameters.temperatureC}°C` },
              data.parameters.brewTime && { label: 'Tiempo', value: data.parameters.brewTime },
            ].filter(Boolean).map((item) => item && (
              <div key={item.label} className="bg-white/[0.03] py-6 text-center">
                <p className="font-mono font-black text-[#F5C842] text-3xl">{item.value}</p>
                <p className="text-white/40 text-xs uppercase tracking-widest mt-2">{item.label}</p>
              </div>
            ))}
          </div>
        )}

        {visibleFields.sensoryNotes && data.sensoryNotes && data.sensoryNotes.length > 0 && (
          <div>
            <p className="text-xs uppercase tracking-[.3em] text-[#F5C842]/60 mb-4 font-bold">Notas de cata</p>
            <div className="flex flex-wrap gap-2">
              {data.sensoryNotes.slice(0, 6).map((note, i) => (
                <span key={i} className="px-4 py-1.5 rounded-full border border-[#F5C842]/30 text-[#F5C842]/80 text-lg font-mono">
                  {note}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="relative z-10 px-12 py-8 flex justify-between items-center border-t border-[#F5C842]/10">
        <p className="font-mono text-[#F5C842]/60 text-sm tracking-widest">brew.it.again()</p>
        {data.score && (
          <div className="flex items-center gap-2">
            <span className="text-[#F5C842] text-2xl">★</span>
            <span className="font-mono font-black text-white text-xl">{(data.score / 20).toFixed(1)}</span>
          </div>
        )}
      </footer>
    </div>
  )
}
