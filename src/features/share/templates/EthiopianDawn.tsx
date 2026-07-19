/**
 * EthiopianDawn — Amanecer etíope con gradiente naranja/amber y ondas de espresso
 * Paleta: #E9C46A → #F4A261 → #E76F51 (amanecer sobre los cafetales)
 */
import React, { useMemo } from 'react'
import type { ShareTemplateProps } from '../types'
import { Random } from '../utils/shapeGenerator'

export const EthiopianDawn: React.FC<ShareTemplateProps> = ({ data, visibleFields, variant }) => {
  const rng = useMemo(() => new Random(`dawn-${variant.seed}-${variant.shapeVariant}`), [variant])

  const waves = useMemo(() => {
    const items = []
    const count = rng.nextInt(4, 7)
    for (let i = 0; i < count; i++) {
      const cx = rng.nextInt(0, 1080)
      const cy = rng.nextInt(200, 1720)
      const maxR = rng.nextInt(120, 500)
      items.push({ cx, cy, maxR, rings: rng.nextInt(2, 5), opacity: rng.nextInt(4, 12) / 100 })
    }
    return items
  }, [rng])

  return (
    <div className="w-full h-full font-sans relative overflow-hidden flex flex-col"
      style={{ background: 'linear-gradient(160deg, #1A0A00 0%, #3D1C00 25%, #7A3200 55%, #C4622D 80%, #E9A84A 100%)' }}>

      {/* Sunrise rays from bottom */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
        {/* Radial sun rays */}
        {[0, 22, 44, 66, 88, 110, 132, 154, 176].map((angle, i) => (
          <line
            key={`ray-${i}`}
            x1="540" y1="1920"
            x2={540 + Math.cos((angle - 90) * Math.PI / 180) * 2200}
            y2={1920 + Math.sin((angle - 90) * Math.PI / 180) * 2200}
            stroke="#E9C46A"
            strokeWidth={rng.nextInt(1, 3)}
            opacity={0.04 + (i % 3) * 0.015}
          />
        ))}

        {/* Concentric espresso waves */}
        {waves.map((w, i) => (
          Array.from({ length: w.rings }).map((_, j) => (
            <circle
              key={`wave-${i}-${j}`}
              cx={w.cx} cy={w.cy}
              r={w.maxR * ((j + 1) / w.rings)}
              fill="none"
              stroke="#E9C46A"
              strokeWidth={2 + j * 0.5}
              opacity={w.opacity * (1 - j * 0.15)}
            />
          ))
        ))}

        {/* Large V60 silhouette */}
        <g transform="translate(780, 180) scale(1.4) rotate(8)" opacity="0.09">
          <path d="M-150 0 L150 0 L0 380 Z" fill="#E9C46A"/>
          <rect x="-25" y="385" width="50" height="90" fill="#E9C46A" rx="8"/>
          <ellipse cx="0" cy="480" rx="100" ry="22" fill="#E9C46A"/>
          {/* Paper filter outline */}
          <path d="M-140 0 L0 350 L140 0" fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="8"/>
          {/* Ribs */}
          {[-80, -40, 0, 40, 80].map((x, idx) => (
            <line key={idx} x1={x} y1={Math.abs(x) < 5 ? -5 : 5} x2={x * 0.1} y2={340}
              stroke="rgba(0,0,0,0.15)" strokeWidth="6" strokeLinecap="round"/>
          ))}
        </g>

        {/* Grano de café grande esquina inferior */}
        <g transform="translate(150, 1750) rotate(-20)" opacity="0.08">
          <ellipse cx="0" cy="0" rx="120" ry="180" fill="#E9C46A"/>
          <line x1="0" y1="-160" x2="0" y2="160" stroke="#1A0A00" strokeWidth="10" strokeLinecap="round"/>
        </g>
      </svg>

      {/* Top */}
      <div className="relative z-10 p-12 pb-0">
        <p className="font-mono text-sm tracking-[.3em] uppercase text-[#E9C46A]/70">brew.it.again()</p>
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 flex flex-col justify-end p-12 gap-8">
        {visibleFields.method && data.method && (
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-gradient-to-r from-[#E9C46A]/50 to-transparent max-w-[100px]" />
            <span className="font-mono tracking-[.4em] uppercase text-[#E9C46A] font-bold text-xl">
              {data.method}
            </span>
          </div>
        )}

        {visibleFields.recipeName && (
          <h1 className="font-black leading-[0.88] tracking-tight text-white"
            style={{ fontSize: 'clamp(4rem, 8vw, 7.5rem)', textShadow: '0 8px 40px rgba(0,0,0,0.6)' }}>
            {data.recipeName || data.title}
          </h1>
        )}

        {visibleFields.coffee && data.coffee && (
          <div>
            <p className="text-[#E9C46A] font-semibold text-2xl">{data.coffee.name}</p>
            <p className="text-white/60 text-lg mt-1">
              {[data.coffee.roaster, data.coffee.origin, data.coffee.variety].filter(Boolean).join(' · ')}
            </p>
          </div>
        )}

        {visibleFields.parameters && data.parameters && (
          <div className="flex flex-wrap gap-px bg-white/10 rounded-2xl overflow-hidden border border-white/10">
            {[
              data.parameters.ratio && { label: 'Ratio', value: data.parameters.ratio },
              data.parameters.temperatureC && { label: 'Temp', value: `${data.parameters.temperatureC}°C` },
              data.parameters.brewTime && { label: 'Tiempo', value: data.parameters.brewTime },
              data.parameters.doseG && { label: 'Dosis', value: `${data.parameters.doseG}g` },
            ].filter(Boolean).map((item) => item && (
              <div key={item.label} className="flex-1 min-w-[120px] py-5 text-center bg-black/20">
                <p className="font-mono font-black text-[#E9C46A] text-3xl">{item.value}</p>
                <p className="text-white/40 text-xs uppercase tracking-widest mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        )}

        {visibleFields.sensoryNotes && data.sensoryNotes && data.sensoryNotes.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {data.sensoryNotes.slice(0, 5).map((note, i) => (
              <span key={i} className="px-4 py-2 rounded-full bg-[#E9C46A]/15 border border-[#E9C46A]/30 text-[#E9C46A] text-lg">
                {note}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="relative z-10 px-12 py-8 border-t border-[#E9C46A]/15 flex justify-between items-center">
        {visibleFields.attribution && data.attribution?.originalAuthor && (
          <p className="text-white/40 text-sm">Por {data.attribution.originalAuthor}</p>
        )}
        <p className="text-[#E9C46A]/60 text-sm font-mono ml-auto">#specialtycoffee</p>
      </footer>
    </div>
  )
}
