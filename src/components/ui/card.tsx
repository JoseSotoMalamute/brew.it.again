import { useRef, type HTMLAttributes, type MouseEvent } from 'react'
import { cn } from '@/lib/utils'

export function Card({ className, onMouseMove, ...props }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null)
  function handleMouse(e: MouseEvent<HTMLDivElement>) {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect()
      ref.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`)
      ref.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`)
    }
    onMouseMove?.(e)
  }
  return (
    <div
      ref={ref}
      onMouseMove={handleMouse}
      className={cn(
        'card-glow rounded-3xl border border-espresso/[.06] dark:border-white/[.08] bg-warm dark:bg-[#1C1C19] shadow-card text-espresso dark:text-warm transition-all duration-300 ease-smooth',
        className,
      )}
      {...props}
    />
  )
}
