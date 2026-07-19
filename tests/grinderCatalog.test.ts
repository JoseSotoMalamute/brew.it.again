import { describe, expect, it } from 'vitest'
import { ALL_GRINDERS, MANUAL_GRINDERS, ELECTRIC_GRINDERS } from '@/data/grinderCatalog'
import { matchGrinder, normalizeSearchText } from '@/data/searchUtils'

describe('Grinder Catalog and Search Utils', () => {
  it('should load exactly 60 catalog items (30 manual, 30 electric)', () => {
    expect(ALL_GRINDERS.length).toBe(60)
    expect(MANUAL_GRINDERS.length).toBe(30)
    expect(ELECTRIC_GRINDERS.length).toBe(30)

    // Ensure all have unique ids
    const ids = ALL_GRINDERS.map(g => g.id)
    const uniqueIds = new Set(ids)
    expect(uniqueIds.size).toBe(60)
  })

  it('should normalize search query text correctly', () => {
    expect(normalizeSearchText('Specialità')).toBe('specialita')
    expect(normalizeSearchText('1Zpresso K-Pro')).toBe('1zpressokpro')
    expect(normalizeSearchText('DF64 Gen 2')).toBe('df64gen2')
  })

  it('should match grinders correctly by brand, model, and aliases with accent/case tolerance', () => {
    const eurekaSpecialita = ALL_GRINDERS.find(g => g.id === 'electric-eureka-mignon-specialita')!
    expect(eurekaSpecialita).toBeDefined()

    // Match exact brand/model
    expect(matchGrinder('Eureka', eurekaSpecialita)).toBe(true)
    expect(matchGrinder('Specialità', eurekaSpecialita)).toBe(true)

    // Match normalized lowercase without accent
    expect(matchGrinder('specialita', eurekaSpecialita)).toBe(true)

    // Match alias
    expect(matchGrinder('Mignon', eurekaSpecialita)).toBe(true)
  })

  it('should match 1Zpresso grinders by their common variations and aliases', () => {
    const kUltra = ALL_GRINDERS.find(g => g.id === 'manual-1zpresso-k-ultra')!
    expect(kUltra).toBeDefined()

    expect(matchGrinder('1zpresso', kUltra)).toBe(true)
    expect(matchGrinder('k-ultra', kUltra)).toBe(true)
    expect(matchGrinder('k ultra', kUltra)).toBe(true)
  })

  it('should match DF64 Gen 2 by driveType and query aliases', () => {
    const df64 = ALL_GRINDERS.find(g => g.id === 'electric-df64-gen-2')!
    expect(df64).toBeDefined()

    expect(matchGrinder('df64 ii', df64)).toBe(true)
    expect(matchGrinder('gen 2', df64)).toBe(true)
  })
})
