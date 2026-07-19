import React from 'react'
import type { ShareTemplateProps } from '../types'

export const EditorialWhite: React.FC<ShareTemplateProps> = ({ data, visibleFields }) => {
  return (
    <div className="w-full h-full bg-[#FAFAF7] text-[#151515] font-sans flex flex-col p-12 relative overflow-hidden">
      {/* Decorative top line */}
      <div className="absolute top-0 left-0 w-full h-2 bg-[#8A5A35]" />

      <div className="flex-1 flex flex-col justify-between">
        <header className="mb-8">
          {visibleFields.recipeName && (
            <h1 className="text-6xl font-semibold tracking-tight leading-none mb-4">
              {data.recipeName || data.title}
            </h1>
          )}
          {visibleFields.versionChanges && data.versionName && (
            <span className="font-mono text-xl text-[#72736D]">
              {data.versionName}
            </span>
          )}
        </header>

        <div className="grid grid-cols-2 gap-8 mb-8 flex-1">
          {visibleFields.coffee && data.coffee && (
            <div className="col-span-2">
              <p className="text-sm uppercase tracking-widest text-[#72736D] font-bold mb-1">Café</p>
              <p className="text-3xl font-medium">{data.coffee.name}</p>
              <p className="text-xl text-[#72736D] mt-1">
                {[data.coffee.roaster, data.coffee.origin, data.coffee.process].filter(Boolean).join(' • ')}
              </p>
            </div>
          )}

          {visibleFields.parameters && data.parameters && (
            <>
              {data.parameters.doseG && data.parameters.waterG && (
                <div>
                  <p className="text-sm uppercase tracking-widest text-[#72736D] font-bold mb-1">Receta</p>
                  <p className="font-mono text-2xl">
                    {data.parameters.doseG}g : {data.parameters.waterG}g
                  </p>
                </div>
              )}
              {data.parameters.temperatureC && (
                <div>
                  <p className="text-sm uppercase tracking-widest text-[#72736D] font-bold mb-1">Temp</p>
                  <p className="font-mono text-2xl">{data.parameters.temperatureC}°C</p>
                </div>
              )}
              {data.parameters.brewTime && (
                <div>
                  <p className="text-sm uppercase tracking-widest text-[#72736D] font-bold mb-1">Tiempo</p>
                  <p className="font-mono text-2xl">{data.parameters.brewTime}</p>
                </div>
              )}
            </>
          )}

          {visibleFields.method && data.method && (
            <div>
              <p className="text-sm uppercase tracking-widest text-[#72736D] font-bold mb-1">Método</p>
              <p className="text-2xl">{data.method}</p>
            </div>
          )}

          {visibleFields.sensoryNotes && data.sensoryNotes && data.sensoryNotes.length > 0 && (
            <div className="col-span-2 mt-4">
              <p className="text-sm uppercase tracking-widest text-[#72736D] font-bold mb-2">Notas</p>
              <div className="flex flex-wrap gap-2">
                {data.sensoryNotes.map((note, i) => (
                  <span key={i} className="px-3 py-1 bg-[#E7E4DC] rounded-full text-lg">
                    {note}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <footer className="pt-8 border-t border-[#E7E4DC] flex justify-between items-end">
          <div>
            {visibleFields.attribution && data.attribution?.originalAuthor && (
              <p className="text-sm text-[#72736D]">
                Por {data.attribution.originalAuthor}
              </p>
            )}
            {visibleFields.location && data.location?.venue && (
              <p className="text-sm text-[#72736D]">
                En {data.location.venue} {data.location.city ? `· ${data.location.city}` : ''}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="font-mono font-bold tracking-tight text-xl">brew.it.again()</p>
          </div>
        </footer>
      </div>
    </div>
  )
}
