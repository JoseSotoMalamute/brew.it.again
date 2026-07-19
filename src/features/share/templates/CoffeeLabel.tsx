import React from 'react'
import type { ShareTemplateProps } from '../types'

export const CoffeeLabel: React.FC<ShareTemplateProps> = ({ data, visibleFields }) => {
  return (
    <div className="w-full h-full bg-[#151515] text-[#FAFAF7] font-sans flex flex-col p-16 relative overflow-hidden">
      <div className="absolute inset-8 border border-white/20 rounded-[24px]" />

      <div className="relative z-10 flex-1 flex flex-col items-center text-center justify-center">
        {visibleFields.coffee && data.coffee && (
          <>
            <p className="text-sm uppercase tracking-[0.3em] text-[#FAFAF7]/60 font-bold mb-4">
              {data.coffee.roaster || 'Tostador'}
            </p>
            <h1 className="text-7xl font-bold tracking-tight leading-none mb-12">
              {data.coffee.name}
            </h1>

            <div className="w-16 h-px bg-white/30 mb-12" />

            <div className="grid grid-cols-2 gap-x-12 gap-y-8 text-left w-full max-w-lg mb-12">
              {data.coffee.origin && (
                <div>
                  <p className="text-xs uppercase tracking-widest text-white/50 mb-1">Origen</p>
                  <p className="text-2xl font-medium">{data.coffee.origin}</p>
                </div>
              )}
              {data.coffee.process && (
                <div>
                  <p className="text-xs uppercase tracking-widest text-white/50 mb-1">Proceso</p>
                  <p className="text-2xl font-medium">{data.coffee.process}</p>
                </div>
              )}
              {data.coffee.producer && (
                <div>
                  <p className="text-xs uppercase tracking-widest text-white/50 mb-1">Productor</p>
                  <p className="text-2xl font-medium">{data.coffee.producer}</p>
                </div>
              )}
              {data.coffee.variety && (
                <div>
                  <p className="text-xs uppercase tracking-widest text-white/50 mb-1">Variedad</p>
                  <p className="text-2xl font-medium">{data.coffee.variety}</p>
                </div>
              )}
            </div>
          </>
        )}

        {visibleFields.sensoryNotes && data.sensoryNotes && data.sensoryNotes.length > 0 && (
          <div className="mt-8 mb-12">
            <p className="text-xs uppercase tracking-widest text-white/50 mb-4">Notas de Cata</p>
            <p className="text-3xl font-serif italic text-white/90">
              {data.sensoryNotes.join(' · ')}
            </p>
          </div>
        )}

        {visibleFields.method && data.method && (
          <div className="mt-auto pt-12 border-t border-white/20 w-full max-w-lg flex justify-between items-end">
            <div>
              <p className="text-xs uppercase tracking-widest text-white/50 mb-1">Recomendado en</p>
              <p className="text-2xl font-medium">{data.method}</p>
            </div>
            <p className="font-mono font-bold tracking-tight text-xl text-[#8A5A35]">
              brew.it.again()
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
