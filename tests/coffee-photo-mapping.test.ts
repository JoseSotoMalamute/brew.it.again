import { describe, expect, it } from 'vitest'
import { mapCoffeePhotoExtractionToCoffeeDraft } from '@/features/coffee-photo-import/mapping'
import type { CoffeePhotoExtraction } from '@/features/coffee-photo-import/types'

const extraction: CoffeePhotoExtraction = {
  imageUsable: true, imageIssue: null, roaster: 'Tostador Sur', coffeeName: 'Lote 27', country: 'Colombia',
  region: 'Huila', farm: null, producer: null, lot: 'A-7', variety: ['Caturra'], process: 'Lavado',
  altitudeMinM: 1700, altitudeMaxM: 1900, roastDateIso: '2026-07-10', roastDateRaw: '10 JUL 2026',
  tastingNotes: ['Cacao', 'Ciruela'], bagWeightG: 250, uncertainFields: [], missingFields: ['farm', 'producer'], warnings: [],
}

describe('coffee photo extraction mapping', () => {
  it('maps structured extraction to the existing Coffee draft', () => {
    const mapped = mapCoffeePhotoExtractionToCoffeeDraft(extraction)
    expect(mapped.coffee).toMatchObject({ name: 'Lote 27', roasterName: 'Tostador Sur', originRegion: 'Huila', lotCode: 'A-7', packageWeight: 250 })
    expect(mapped.coffee.varieties).toEqual(['Caturra'])
    expect(mapped.roastDate).toBe('2026-07-10')
  })

  it('keeps absent fields empty without inventing data', () => {
    const mapped = mapCoffeePhotoExtractionToCoffeeDraft({ ...extraction, country: null, farm: null, tastingNotes: [], altitudeMinM: null })
    expect(mapped.coffee.country).toBe('')
    expect(mapped.coffee.farm).toBe('')
    expect(mapped.coffee.roasterFlavorNotes).toEqual([])
    expect(mapped.coffee.altitudeMin).toBeNull()
  })
})
