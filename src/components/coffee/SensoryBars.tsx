import type { SensoryVector } from '@/types'

const labels: Record<keyof SensoryVector, string> = {
  sweetness: 'Dulzor',
  acidity: 'Acidez',
  body: 'Cuerpo',
  intensity: 'Intensidad',
  fermentation: 'Fermentación',
}

const barColors: Record<keyof SensoryVector, string> = {
  sweetness: 'bg-gradient-to-r from-caramel to-[#C27A3F]',
  acidity: 'bg-gradient-to-r from-fruit to-[#B8456A]',
  body: 'bg-gradient-to-r from-[#6B4423] to-caramel',
  intensity: 'bg-gradient-to-r from-espresso to-[#3A3A3A]',
  fermentation: 'bg-gradient-to-r from-leaf to-[#5A8B62]',
}

export function SensoryBars({ values }: { values: SensoryVector }) {
  return (
    <div className="grid gap-3.5">
      {(Object.keys(labels) as (keyof SensoryVector)[]).map((key) => {
        const pct = Math.max(0, Math.min(5, values[key])) * 20
        return (
          <div
            className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-3 text-sm"
            key={key}
          >
            <span className="text-soft">{labels[key]}</span>
            <span className="relative h-2.5 overflow-hidden rounded-full bg-espresso/[.06] dark:bg-white/[.06]">
              <span
                className={`absolute inset-y-0 left-0 rounded-full ${barColors[key]} transition-all duration-700 ease-smooth`}
                style={{ width: `${pct}%` }}
              />
            </span>
            <strong className="text-right font-mono text-xs tabular-nums">
              {values[key].toFixed(1)}
            </strong>
          </div>
        )
      })}
    </div>
  )
}
