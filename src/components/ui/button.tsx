import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva('inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold tracking-[-.01em] transition-all duration-300 ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50', {
  variants: { variant: { default: 'bg-gradient-to-br from-leaf to-[#1f4c3f] text-white shadow-sm hover:-translate-y-0.5 hover:shadow-glow-leaf active:translate-y-0 active:shadow-sm', accent: 'bg-gradient-to-br from-caramel to-[#7f391b] text-white shadow-sm hover:-translate-y-0.5 hover:shadow-glow-caramel active:translate-y-0 active:shadow-sm', outline: 'border border-leaf/20 bg-white/70 dark:bg-white/5 text-espresso dark:text-warm hover:border-leaf/45 hover:bg-mint dark:hover:bg-white/10 dark:border-white/10', ghost: 'text-espresso dark:text-warm hover:bg-leaf/[.07] dark:hover:bg-white/[.07]', danger: 'bg-fruit text-white hover:bg-fruit/85' }, size: { default: '', sm: 'min-h-9 rounded-lg px-4 text-xs', icon: 'h-11 w-11 rounded-full p-0' } }, defaultVariants: { variant: 'default', size: 'default' },
})

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, ...props }, ref) => <button className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />)
Button.displayName = 'Button'
export { buttonVariants }
