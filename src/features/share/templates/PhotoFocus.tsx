import React from 'react'
import type { ShareTemplateProps } from '../types'

export const PhotoFocus: React.FC<ShareTemplateProps> = ({ data, visibleFields }) => {
  return (
    <div className="w-full h-full bg-[#151515] text-[#FAFAF7] font-sans flex flex-col relative overflow-hidden">
      {/* Background Image */}
      {data.imageUrl ? (
        <img
          src={data.imageUrl}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          crossOrigin="anonymous"
        />
      ) : (
        <div className="absolute inset-0 w-full h-full bg-[#8A5A35]/20" />
      )}

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#151515] via-[#151515]/60 to-transparent" />

      <div className="relative z-10 flex-1 flex flex-col justify-end p-12">
        {visibleFields.method && data.method && (
          <div className="mb-4">
             <span className="px-4 py-1 rounded-full bg-white/20 backdrop-blur-md text-sm font-mono tracking-widest uppercase">
              {data.method}
            </span>
          </div>
        )}

        <h1 className="text-6xl font-bold tracking-tight leading-tight mb-4">
          {data.recipeName || data.title}
        </h1>

        {visibleFields.coffee && data.coffee && (
          <p className="text-2xl text-white/90 mb-8 max-w-md">
            {data.coffee.name} {data.coffee.roaster ? `· ${data.coffee.roaster}` : ''}
          </p>
        )}

        {visibleFields.parameters && data.parameters && (
          <div className="flex flex-wrap gap-8 pt-8 border-t border-white/20">
            {data.parameters.doseG && data.parameters.waterG && (
              <div>
                <p className="text-xs uppercase tracking-widest text-white/60 mb-1">Ratio</p>
                <p className="font-mono text-2xl">{data.parameters.doseG}g : {data.parameters.waterG}g</p>
              </div>
            )}
            {data.parameters.temperatureC && (
              <div>
                <p className="text-xs uppercase tracking-widest text-white/60 mb-1">Temp</p>
                <p className="font-mono text-2xl">{data.parameters.temperatureC}°C</p>
              </div>
            )}
            {data.parameters.brewTime && (
              <div>
                <p className="text-xs uppercase tracking-widest text-white/60 mb-1">Tiempo</p>
                <p className="font-mono text-2xl">{data.parameters.brewTime}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <footer className="relative z-10 p-12 pt-0 flex justify-between items-end mt-4">
        {visibleFields.attribution && data.attribution?.originalAuthor && (
          <p className="text-white/60">Por {data.attribution.originalAuthor}</p>
        )}
        <p className="font-mono font-bold tracking-tight text-xl text-white">
          brew.it.again()
        </p>
      </footer>
    </div>
  )
}
