import React from 'react'
import type { ShareTemplateProps } from '../types'

export const BrewPassport: React.FC<ShareTemplateProps> = ({ data, visibleFields }) => {
  return (
    <div className="w-full h-full bg-[#E7E4DC] text-[#151515] font-sans flex flex-col p-12 relative overflow-hidden">
      {/* Texture / Stamp overlay approximation */}
      <div className="absolute top-20 right-20 w-64 h-64 border-4 border-[#8A5A35]/20 rounded-full flex items-center justify-center transform rotate-12">
        <div className="text-[#8A5A35]/20 font-mono text-4xl uppercase font-bold tracking-widest">
          BREW
        </div>
      </div>

      <div className="bg-[#FAFAF7] rounded-[24px] shadow-sm flex-1 p-12 flex flex-col relative z-10">
        <header className="border-b-2 border-[#151515] pb-6 mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-5xl font-bold uppercase tracking-tight">Pasaporte de Origen</h1>
            <p className="text-xl text-[#72736D] font-mono mt-2"># {data.brewId || data.recipeId || '0001'}</p>
          </div>
          <div className="w-24 h-32 border-2 border-[#151515] border-dashed flex flex-col items-center justify-center text-[#72736D]/50 text-sm">
            FOTO
          </div>
        </header>

        <div className="flex-1 grid grid-cols-2 gap-x-12 gap-y-8">
          {visibleFields.coffee && data.coffee && (
            <>
              <div className="col-span-2">
                <label className="text-xs uppercase tracking-widest text-[#72736D] font-bold block mb-1">Nombre</label>
                <div className="text-4xl font-medium border-b border-[#E7E4DC] pb-2">{data.coffee.name}</div>
              </div>

              <div>
                <label className="text-xs uppercase tracking-widest text-[#72736D] font-bold block mb-1">País</label>
                <div className="text-2xl font-mono border-b border-[#E7E4DC] pb-1">{data.coffee.origin || '-'}</div>
              </div>

              <div>
                <label className="text-xs uppercase tracking-widest text-[#72736D] font-bold block mb-1">Región</label>
                <div className="text-2xl font-mono border-b border-[#E7E4DC] pb-1">{data.coffee.region || '-'}</div>
              </div>

              <div>
                <label className="text-xs uppercase tracking-widest text-[#72736D] font-bold block mb-1">Productor</label>
                <div className="text-2xl font-mono border-b border-[#E7E4DC] pb-1">{data.coffee.producer || '-'}</div>
              </div>

              <div>
                <label className="text-xs uppercase tracking-widest text-[#72736D] font-bold block mb-1">Proceso</label>
                <div className="text-2xl font-mono border-b border-[#E7E4DC] pb-1">{data.coffee.process || '-'}</div>
              </div>
            </>
          )}

          {visibleFields.method && data.method && (
             <div className="col-span-2 mt-4">
              <label className="text-xs uppercase tracking-widest text-[#72736D] font-bold block mb-1">Método de Preparación</label>
              <div className="text-3xl font-medium border-b border-[#E7E4DC] pb-2">{data.method}</div>
            </div>
          )}

          {visibleFields.location && data.location?.venue && (
             <div className="col-span-2">
              <label className="text-xs uppercase tracking-widest text-[#72736D] font-bold block mb-1">Lugar de Visado</label>
              <div className="text-2xl font-mono border-b border-[#E7E4DC] pb-2">{data.location.venue} {data.location.city ? `(${data.location.city})` : ''}</div>
            </div>
          )}
        </div>

        <footer className="mt-8 flex justify-between items-center text-sm font-bold tracking-widest uppercase text-[#72736D]">
          <p>brew.it.again()</p>
          {visibleFields.attribution && data.attribution?.originalAuthor && (
            <p>Firma: {data.attribution.originalAuthor}</p>
          )}
        </footer>
      </div>
    </div>
  )
}
