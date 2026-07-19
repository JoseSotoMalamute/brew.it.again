import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { Coffee } from '@/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function normalizeText(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ')
}

export function searchKeywords(...values: Array<string | null | undefined>) {
  const words = normalizeText(values.filter(Boolean).join(' ')).split(' ').filter(Boolean)
  return [...new Set(words.flatMap((word) => Array.from({ length: word.length - 1 }, (_, i) => word.slice(0, i + 2))))].slice(0, 80)
}

export function calculateRatio(coffeeDose: number, waterAmount: number) {
  if (!Number.isFinite(coffeeDose) || !Number.isFinite(waterAmount) || coffeeDose <= 0 || waterAmount <= 0) return 0
  return Number((waterAmount / coffeeDose).toFixed(1))
}

export function formatDate(value?: { toDate?: () => Date } | Date | string | null) {
  const date = value instanceof Date ? value : typeof value === 'string' ? new Date(value) : value?.toDate?.()
  return date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium' }).format(date) : 'Hoy'
}

export function formatRoastMonth(value?: string | null) {
  const match = value?.match(/^(\d{4})-(\d{2})$/)
  if (!match) return ''
  const year = Number(match[1]), month = Number(match[2])
  if (month < 1 || month > 12) return ''
  const monthName = new Intl.DateTimeFormat('es-CL', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)))
  return `${monthName}/${year}`
}

export function coffeeEditionLabel(coffee: Pick<Coffee, 'name' | 'roasterName' | 'roastMonth'>) {
  return [coffee.name, coffee.roasterName, formatRoastMonth(coffee.roastMonth)].filter(Boolean).join(' · ')
}

export function initials(name: string) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
}
