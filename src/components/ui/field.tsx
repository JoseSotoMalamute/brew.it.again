import * as React from 'react'
import { cn } from '@/lib/utils'

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => <input ref={ref} className={cn('min-h-11 w-full rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-white/5 px-4 text-ink dark:text-warm outline-none placeholder:text-soft focus:border-caramel focus:ring-2 focus:ring-caramel/20', className)} {...props} />)
Input.displayName = 'Input'
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => <textarea ref={ref} className={cn('min-h-28 w-full resize-y rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-3 text-ink dark:text-warm outline-none placeholder:text-soft focus:border-caramel focus:ring-2 focus:ring-caramel/20', className)} {...props} />)
Textarea.displayName = 'Textarea'
export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: React.ReactNode; className?: string }) { return <label className={cn('grid gap-2 text-sm font-medium text-ink dark:text-warm', className)}><span>{label}</span>{children}{(error || hint) && <span className={cn('text-xs font-normal', error ? 'text-fruit' : 'text-soft')}>{error || hint}</span>}</label> }
