import React from 'react'
import type { ShareTemplateProps } from '../types'

export const CafeLocation: React.FC<ShareTemplateProps> = ({ data, visibleFields }) => {
  return (
    <div className="w-full h-full bg-[#48624D] text-[#FAFAF7] font-sans flex flex-col p-12 relative overflow-hidden">
      <div className="absolute top-0 right-0 p-12 opacity-10">
        <svg width="200" height="200" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      </div>

      <header className="mb-auto relative z-10">
        <p className="text-xl text-white/70 font-mono mb-4">📍 Check-in</p>

        {visibleFields.location && data.location?.venue ? (
          <>
            <h1 className="text-6xl font-bold tracking-tight leading-none mb-4">
              {data.location.venue}
            </h1>
            {data.location.city && (
              <p className="text-3xl text-white/80">{data.location.city}</p>
            )}
          </>
        ) : (
          <h1 className="text-6xl font-bold tracking-tight leading-none mb-4">
            Sin Ubicación
          </h1>
        )}
      </header>

      <main className="relative z-10 bg-white/10 backdrop-blur-md rounded-[32px] p-10 mb-12">
        {visibleFields.coffee && data.coffee && (
          <div className="mb-8 border-b border-white/20 pb-8">
            <p className="text-sm uppercase tracking-widest text-white/60 font-bold mb-2">Café</p>
            <p className="text-4xl font-medium mb-2">{data.coffee.name}</p>
            <p className="text-xl text-white/80">
              {[data.coffee.roaster, data.coffee.origin].filter(Boolean).join(' · ')}
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-8">
          {visibleFields.method && data.method && (
            <div>
              <p className="text-sm uppercase tracking-widest text-white/60 font-bold mb-1">Preparación</p>
              <p className="text-2xl">{data.method}</p>
            </div>
          )}

          {visibleFields.score && data.score && (
            <div>
              <p className="text-sm uppercase tracking-widest text-white/60 font-bold mb-1">Puntuación</p>
              <p className="text-2xl font-mono">{data.score}/100</p>
            </div>
          )}
        </div>
      </main>

      <footer className="relative z-10 flex justify-between items-end">
        <div>
          {visibleFields.attribution && data.attribution?.originalAuthor && (
            <p className="text-white/80">
              Por {data.attribution.originalAuthor}
            </p>
          )}
        </div>
        <p className="font-mono font-bold tracking-tight text-xl text-[#FAFAF7]">
          brew.it.again()
        </p>
      </footer>
    </div>
  )
}
