import React, { useMemo } from 'react'
import type { ShareTemplateProps } from '../types'
import { Random } from '../utils/shapeGenerator'

export const GeometricBrew: React.FC<ShareTemplateProps> = ({ data, visibleFields, variant }) => {
  const shapes = useMemo(() => {
    const rng = new Random(`${variant.seed}-${variant.shapeVariant}`)
    const elements = []
    const numShapes = rng.nextInt(3, 6)

    for (let i = 0; i < numShapes; i++) {
      const size = rng.nextInt(100, 400)
      const x = rng.nextInt(-50, 1080)
      const y = rng.nextInt(-50, 1920)
      const type = rng.choice(['circle', 'arc', 'dots'])
      const color = rng.choice(['#E7EEE6', '#E7E4DC', '#FAFAF7', 'rgba(138,90,53,0.1)', 'rgba(69,101,75,0.1)'])

      if (type === 'circle') {
        elements.push(<circle key={i} cx={x} cy={y} r={size} fill={color} />)
      } else if (type === 'arc') {
        elements.push(
          <path
            key={i}
            d={`M ${x - size} ${y} A ${size} ${size} 0 0 1 ${x + size} ${y}`}
            stroke={color}
            strokeWidth={rng.nextInt(2, 20)}
            fill="none"
          />
        )
      }
    }
    return elements
  }, [variant])

  const layoutAlign = variant.layoutVariant % 2 === 0 ? 'items-start text-left' : 'items-center text-center'

  return (
    <div className="w-full h-full bg-[#FAFAF7] text-[#151515] font-sans relative overflow-hidden flex flex-col p-12">
      {/* Background Shapes */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
        {shapes}
      </svg>

      <div className={`relative z-10 flex-1 flex flex-col justify-center ${layoutAlign}`}>
        {visibleFields.method && data.method && (
          <div className="inline-block px-4 py-1 mb-6 rounded-full border border-[#8A5A35] text-[#8A5A35] font-mono text-sm tracking-widest uppercase">
            {data.method}
          </div>
        )}

        {visibleFields.recipeName && (
          <h1 className="text-7xl font-bold tracking-tight leading-tight mb-8 max-w-lg">
            {data.recipeName || data.title}
          </h1>
        )}

        {visibleFields.coffee && data.coffee && (
          <div className="mb-12 max-w-md">
            <p className="text-3xl font-medium mb-2">{data.coffee.name}</p>
            <p className="text-[#72736D] text-xl">
              {[data.coffee.roaster, data.coffee.origin].filter(Boolean).join(' · ')}
            </p>
          </div>
        )}

        {visibleFields.parameters && data.parameters && (
          <div className={`flex flex-wrap gap-8 ${variant.layoutVariant % 2 === 0 ? 'justify-start' : 'justify-center'} bg-white/60 backdrop-blur-md p-8 rounded-[32px] border border-white/40 shadow-sm`}>
            {data.parameters.doseG && data.parameters.waterG && (
              <div className="text-center">
                <p className="text-sm uppercase tracking-widest text-[#72736D] font-bold mb-2">Ratio</p>
                <p className="font-mono text-3xl font-medium">{data.parameters.doseG}g : {data.parameters.waterG}g</p>
              </div>
            )}
            {data.parameters.temperatureC && (
              <div className="text-center">
                <p className="text-sm uppercase tracking-widest text-[#72736D] font-bold mb-2">Temp</p>
                <p className="font-mono text-3xl font-medium">{data.parameters.temperatureC}°C</p>
              </div>
            )}
            {data.parameters.brewTime && (
              <div className="text-center">
                <p className="text-sm uppercase tracking-widest text-[#72736D] font-bold mb-2">Tiempo</p>
                <p className="font-mono text-3xl font-medium">{data.parameters.brewTime}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <footer className="relative z-10 w-full flex justify-between items-end mt-auto pt-8">
        <p className="font-mono text-[#8A5A35] font-bold tracking-tight text-xl">
          brew.it.again()
        </p>
        {visibleFields.versionChanges && data.versionName && (
          <p className="font-mono text-[#72736D]">{data.versionName}</p>
        )}
      </footer>
    </div>
  )
}
