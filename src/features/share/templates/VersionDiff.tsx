import React from 'react'
import type { ShareTemplateProps } from '../types'

export const VersionDiff: React.FC<ShareTemplateProps> = ({ data, visibleFields }) => {
  return (
    <div className="w-full h-full bg-[#151515] text-[#FAFAF7] font-sans flex flex-col p-12 relative overflow-hidden">
      <header className="mb-16">
        {visibleFields.recipeName && (
          <h1 className="text-4xl font-bold tracking-tight text-white/50 mb-4">
            {data.recipeName || data.title}
          </h1>
        )}
        <div className="flex items-center gap-6">
          <span className="text-6xl font-mono font-bold text-[#8A5A35]">
            v{Math.max(1, parseInt(data.versionName?.replace('v', '') || '1') - 1)}.0
          </span>
          <span className="text-4xl text-white/30">→</span>
          <span className="text-6xl font-mono font-bold text-[#48624D]">
            {data.versionName || 'v1.0'}
          </span>
        </div>
      </header>

      <main className="flex-1 space-y-12">
        {visibleFields.parameters && data.parameters && (
          <>
            {data.parameters.grind && (
              <div className="border-l-4 border-[#48624D] pl-8">
                <p className="text-sm uppercase tracking-widest text-white/50 font-bold mb-2">Molienda</p>
                <div className="text-4xl font-medium">
                  {data.parameters.grind}
                </div>
              </div>
            )}

            {data.parameters.temperatureC && (
               <div className="border-l-4 border-[#48624D] pl-8">
                <p className="text-sm uppercase tracking-widest text-white/50 font-bold mb-2">Temperatura</p>
                <div className="text-4xl font-medium">
                  {data.parameters.temperatureC}°C
                </div>
              </div>
            )}

            {data.parameters.brewTime && (
               <div className="border-l-4 border-[#48624D] pl-8">
                <p className="text-sm uppercase tracking-widest text-white/50 font-bold mb-2">Tiempo</p>
                <div className="text-4xl font-medium">
                  {data.parameters.brewTime}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="mt-auto border-t border-white/20 pt-8 flex justify-between items-end">
        <div>
          {visibleFields.attribution && data.attribution?.versionAuthor && (
            <p className="text-lg text-white/50 mb-1">
              Adaptación por <span className="text-white/90">{data.attribution.versionAuthor}</span>
            </p>
          )}
          {visibleFields.attribution && data.attribution?.originalAuthor && (
            <p className="text-sm text-white/30">
              Original de {data.attribution.originalAuthor}
            </p>
          )}
        </div>
        <p className="font-mono font-bold tracking-tight text-xl text-[#8A5A35]">
          brew.it.again()
        </p>
      </footer>
    </div>
  )
}
