import type { CommunityCoffeeInput } from '@/services/data'
import type { CoffeePhotoExtraction } from './types'

function value(value: string | null) {
  return value?.trim() || ''
}

export function mapCoffeePhotoExtractionToCoffeeDraft(extraction: CoffeePhotoExtraction): { coffee: CommunityCoffeeInput; roastDate: string } {
  return { coffee: {
    name: value(extraction.coffeeName),
    roasterName: value(extraction.roaster),
    country: value(extraction.country),
    roastedInCountry: '',
    roastMonth: extraction.roastDateIso?.slice(0, 7) || '',
    process: value(extraction.process),
    imageDataUrl: null,
    purchaseUrl: '',
    originRegion: value(extraction.region),
    farm: value(extraction.farm),
    producer: value(extraction.producer),
    lotCode: value(extraction.lot),
    varieties: extraction.variety,
    altitudeMin: extraction.altitudeMinM,
    altitudeMax: extraction.altitudeMaxM,
    roasterFlavorNotes: extraction.tastingNotes,
    packageWeight: extraction.bagWeightG,
  }, roastDate: extraction.roastDateIso || '' }
}
