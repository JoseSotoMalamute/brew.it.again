import { describe, it, expect } from 'vitest'
import { coffeeToShareCardData } from './coffeeAdapter'
import type { Coffee } from '@/types'

describe('coffeeAdapter', () => {
  it('should map Coffee to ShareCardData correctly', () => {
    const coffee: Coffee = {
      id: 'coffee-1',
      createdByUid: 'user-1',
      name: 'Geisha Hacienda La Esmeralda',
      nameNormalized: 'geisha hacienda la esmeralda',
      roasterId: 'panama-coffee',
      roasterName: 'Panama Coffee',
      country: 'Panama',
      originRegion: 'Boquete',
      process: 'Washed',
      varieties: ['Geisha'],
      altitudeMin: 1500,
      altitudeMax: 1700,
      roastLevel: 'Light',
      description: 'A delicate and floral coffee.',
      roasterFlavorNotes: ['Jasmine', 'Bergamot', 'Peach'],
      purchaseUrl: 'https://example.com/coffee',
      createdAt: new Date(),
      updatedAt: new Date(),
      availabilityStatus: 'available',
      verificationStatus: 'verified',
      searchKeywords: ['geisha', 'panama', 'coffee'],
      imageDataUrl: 'data:image/jpeg;base64,...',
    }

    const data = coffeeToShareCardData(coffee)
    expect(data.contentType).toBe('coffee')
    expect(data.coffeeId).toBe('coffee-1')
    expect(data.coffee?.name).toBe('Geisha Hacienda La Esmeralda')
    expect(data.coffee?.roaster).toBe('Panama Coffee')
    expect(data.coffee?.origin).toBe('Panama')
    expect(data.coffee?.region).toBe('Boquete')
    expect(data.coffee?.process).toBe('Washed')
    expect(data.coffee?.variety).toBe('Geisha')

    expect(data.sensoryNotes).toEqual(['Jasmine', 'Bergamot', 'Peach'])
    expect(data.publicUrl).toBe('https://brewitagain.web.app/cafes/coffee-1')
    expect(data.imageUrl).toBe('data:image/jpeg;base64,...')
  })

  it('should map archived coffee without public url', () => {
    const coffee: Coffee = {
      id: 'coffee-2',
      name: 'Archived Blend',
      nameNormalized: 'archived blend',
      roasterId: 'archive-roaster',
      roasterName: 'Archive Roaster',
      country: 'Chile',
      varieties: [],
      process: 'Lavado',
      roastLevel: 'Medio',
      roasterFlavorNotes: [],
      description: '',
      availabilityStatus: 'unavailable',
      verificationStatus: 'archived',
      createdByUid: 'user-1',
      searchKeywords: ['archived', 'blend'],
    }

    const data = coffeeToShareCardData(coffee)
    expect(data.publicUrl).toBeUndefined()
  })
})
