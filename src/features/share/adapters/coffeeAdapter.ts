import type { Coffee } from '@/types'
import type { ShareCardData } from '../types'

export function coffeeToShareCardData(
  coffee: Coffee
): ShareCardData {
  return {
    contentType: 'coffee',
    title: coffee.name,
    coffeeId: coffee.id,
    coffee: {
      name: coffee.name,
      roaster: coffee.roasterName,
      origin: coffee.country,
      region: coffee.originRegion,
      producer: coffee.producer,
      variety: coffee.varieties?.join(', '),
      process: coffee.process,
    },
    sensoryNotes: coffee.roasterFlavorNotes,
    imageUrl: coffee.imageDataUrl || undefined,
    publicUrl:
      coffee.verificationStatus !== 'archived'
        ? `https://brewitagain.web.app/cafes/${coffee.id}`
        : undefined,
  }
}
