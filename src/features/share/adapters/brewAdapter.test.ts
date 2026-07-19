import { describe, it, expect } from 'vitest'
import { cafeLogToShareCardData } from './brewAdapter'
import type { CafeLog, Coffee } from '@/types'

describe('brewAdapter', () => {
  it('should map CafeLog to ShareCardData correctly without coffee', () => {
    const log: CafeLog = {
      id: 'log-1',
      userId: 'user-1',
      username: 'johndoe',
      userDisplayName: 'John Doe',
      userAvatarUrl: null,
      coffeeId: 'coffee-1',
      coffeeName: 'Ethiopia Yirgacheffe',
      roasterId: 'onyx',
      roasterName: 'Onyx Coffee Lab',
      method: 'V60',
      brewedAt: '2026-07-16',
      coffeeDose: 15,
      waterAmount: 250,
      ratio: 16.6,
      temperature: 95,
      grindSetting: '20 clicks',
      brewTimeSeconds: 150,
      filterType: 'Hario Paper',
      grinder: 'Comandante C40',
      waterDescription: 'Third Wave Water',
      score100: 85,
      overallRating: 4.5,
      descriptors: ['floral', 'peach'],
      flavorFamilies: ['Floral', 'Frutal'],
      createdAt: new Date(),
      visibility: 'public',
      status: 'published',
      blindTasting: false,
      sweetness: 4,
      acidity: 4,
      body: 3,
      intensity: 3,
      fermentation: 1,
      repurchase: true,
      activeBagId: 'bag-1',
      recipeText: '',
      tastingMode: 'simple',
      personalNotes: '',
      parentCafeLogId: null,
      rootCafeLogId: null,
      replicationType: null,
      isPreferredRecipe: false,
      experimentId: null,
      experimentOption: null,
    }

    const data = cafeLogToShareCardData(log)
    expect(data.contentType).toBe('brew')
    expect(data.brewId).toBe('log-1')
    expect(data.coffeeId).toBe('coffee-1')
    expect(data.method).toBe('V60')
    expect(data.coffee?.name).toBe('Ethiopia Yirgacheffe')
    expect(data.coffee?.roaster).toBe('Onyx Coffee Lab')
    expect(data.parameters?.doseG).toBe(15)
    expect(data.parameters?.waterG).toBe(250)
    expect(data.parameters?.ratio).toBe('1:16.6')
    expect(data.parameters?.temperatureC).toBe(95)
    expect(data.parameters?.brewTime).toBe('2:30')
    expect(data.parameters?.grind).toBe('20 clicks')
    expect(data.equipment?.grinder).toBe('Comandante C40')
    expect(data.equipment?.filter).toBe('Hario Paper')
    expect(data.sensoryNotes).toEqual(['floral', 'peach'])
    expect(data.score).toBe(85)
    expect(data.attribution?.originalAuthor).toBe('John Doe')
    expect(data.publicUrl).toBe('https://brewitagain.web.app/resultados/log-1')
  })

  it('should map CafeLog to ShareCardData with coffee data', () => {
    const log = {
      id: 'log-1',
      userId: 'user-1',
      username: 'johndoe',
      userDisplayName: 'John Doe',
      userAvatarUrl: null,
      coffeeId: 'coffee-1',
      coffeeName: 'Ethiopia Yirgacheffe',
      roasterId: 'onyx',
      roasterName: 'Onyx Coffee Lab',
      method: 'V60',
      brewedAt: '2026-07-16',
      coffeeDose: 15,
      waterAmount: 250,
      ratio: 16.7,
      temperature: 94,
      brewTimeSeconds: 150,
      recipeText: '',
      tastingMode: 'simple',
      activeBagId: null,
      descriptors: [],
      flavorFamilies: [],
      overallRating: 4,
      visibility: 'private',
      status: 'published',
      blindTasting: false,
      createdAt: new Date(),
      sweetness: 4,
      acidity: 4,
      body: 3,
      intensity: 3,
      fermentation: 1,
      repurchase: true,
      personalNotes: '',
      parentCafeLogId: null,
      rootCafeLogId: null,
      replicationType: null,
      isPreferredRecipe: false,
      experimentId: null,
      experimentOption: null,
    } satisfies CafeLog

    const coffee: Coffee = {
      id: 'coffee-1',
      createdByUid: 'user-1',
      name: 'Ethiopia Yirgacheffe',
      nameNormalized: 'ethiopia yirgacheffe',
      roasterId: 'onyx',
      roasterName: 'Onyx Coffee Lab',
      country: 'Ethiopia',
      originRegion: 'Yirgacheffe',
      process: 'Washed',
      varieties: ['Heirloom'],
      roastLevel: 'Light',
      description: '',
      createdAt: new Date(),
      roasterFlavorNotes: [],
      availabilityStatus: 'available',
      verificationStatus: 'community',
      searchKeywords: ['ethiopia', 'yirgacheffe'],
      updatedAt: new Date(),
    }

    const data = cafeLogToShareCardData(log, coffee)
    expect(data.coffee?.origin).toBe('Ethiopia')
    expect(data.coffee?.region).toBe('Yirgacheffe')
    expect(data.coffee?.process).toBe('Washed')
    expect(data.coffee?.variety).toBe('Heirloom')
    expect(data.publicUrl).toBeUndefined()
  })
})
