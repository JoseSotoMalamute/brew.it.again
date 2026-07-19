/**
 * UserPhotoOverlay — Foto personalizada del usuario como fondo
 * La info de la receta/preparación flota sobre la imagen con degradado
 */
import React from 'react'
import type { ShareTemplateProps } from '../types'

export const UserPhotoOverlay: React.FC<ShareTemplateProps> = ({ data, visibleFields }) => {
  const photo = data.userPhoto || data.imageUrl

  return (
    <div className="w-full h-full font-sans relative overflow-hidden flex flex-col text-white">
      {/* Background photo */}
      {photo ? (
        <img
          src={photo}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          crossOrigin="anonymous"
        />
      ) : (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(145deg, #4A2C0A 0%, #8B5E34 50%, #C4854A 100%)' }} />
      )}

      {/* Multi-layer gradient overlay for readability */}
      <div className="absolute inset-0" style={{
        background: 'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0.15) 70%, rgba(0,0,0,0.4) 100%)'
      }} />

      {/* Top branding */}
      <div className="relative z-10 p-10 pb-0 flex justify-between items-start">
        <div className="flex items-center gap-2 bg-black/30 backdrop-blur-md rounded-full px-5 py-2 border border-white/20">
          {/* Coffee bean icon */}
          <svg width="20" height="26" viewBox="0 0 20 26" fill="none">
            <ellipse cx="10" cy="13" rx="9" ry="12" fill="white" opacity="0.9"/>
            <line x1="10" y1="2" x2="10" y2="24" stroke="rgba(0,0,0,0.4)" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <span className="font-mono text-sm font-bold tracking-widest text-white">brew.it.again()</span>
        </div>
        {visibleFields.method && data.method && (
          <span className="bg-black/30 backdrop-blur-md rounded-full px-5 py-2 text-sm font-mono uppercase tracking-widest border border-white/20">
            {data.method}
          </span>
        )}
      </div>

      {/* Content at bottom */}
      <div className="relative z-10 flex-1 flex flex-col justify-end p-10 gap-6">
        {visibleFields.recipeName && (
          <h1 className="font-black leading-tight text-white" style={{ fontSize: 'clamp(3.5rem, 7vw, 6.5rem)', textShadow: '0 4px 32px rgba(0,0,0,0.8)' }}>
            {data.recipeName || data.title}
          </h1>
        )}

        {visibleFields.coffee && data.coffee && (
          <div>
            <p className="text-2xl font-semibold text-white/95" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.8)' }}>
              {data.coffee.name}
            </p>
            <p className="text-lg text-white/65 mt-1" style={{ textShadow: '0 2px 8px rgba(0,0,0,0.8)' }}>
              {[data.coffee.roaster, data.coffee.origin, data.coffee.process].filter(Boolean).join(' · ')}
            </p>
          </div>
        )}

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-white/40 via-white/20 to-transparent" />

        {/* Parameters row */}
        {visibleFields.parameters && data.parameters && (
          <div className="flex flex-wrap gap-5">
            {[
              data.parameters.ratio && { label: 'Ratio', value: data.parameters.ratio },
              data.parameters.temperatureC && { label: 'Temp', value: `${data.parameters.temperatureC}°C` },
              data.parameters.brewTime && { label: 'Tiempo', value: data.parameters.brewTime },
              data.parameters.doseG && data.parameters.waterG && { label: 'Receta', value: `${data.parameters.doseG}g:${data.parameters.waterG}g` },
            ].filter(Boolean).map((item) => item && (
              <div key={item.label} className="bg-black/40 backdrop-blur-md rounded-2xl px-6 py-4 border border-white/15">
                <p className="font-mono font-black text-white text-2xl">{item.value}</p>
                <p className="text-white/50 text-xs uppercase tracking-widest mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Sensory notes */}
        {visibleFields.sensoryNotes && data.sensoryNotes && data.sensoryNotes.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {data.sensoryNotes.slice(0, 5).map((note, i) => (
              <span key={i} className="px-4 py-2 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-base font-medium">
                {note}
              </span>
            ))}
          </div>
        )}

        {/* Score */}
        {data.score && (
          <div className="flex items-center gap-2">
            <span className="text-3xl font-black text-white">{(data.score / 20).toFixed(1)}</span>
            <span className="text-white/50 text-xl">/5</span>
            <span className="text-yellow-400 text-2xl">★</span>
          </div>
        )}
      </div>
    </div>
  )
}
