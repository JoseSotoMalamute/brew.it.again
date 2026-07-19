export const coffeePhotoFieldNames = [
  'roaster', 'coffeeName', 'country', 'region', 'farm', 'producer', 'lot', 'variety',
  'process', 'altitudeMinM', 'altitudeMaxM', 'roastDateIso', 'roastDateRaw',
  'tastingNotes', 'bagWeightG',
] as const

export type CoffeePhotoFieldName = typeof coffeePhotoFieldNames[number]

export interface CoffeePhotoExtraction {
  imageUsable: boolean
  imageIssue: string | null
  roaster: string | null
  coffeeName: string | null
  country: string | null
  region: string | null
  farm: string | null
  producer: string | null
  lot: string | null
  variety: string[]
  process: string | null
  altitudeMinM: number | null
  altitudeMaxM: number | null
  roastDateIso: string | null
  roastDateRaw: string | null
  tastingNotes: string[]
  bagWeightG: number | null
  uncertainFields: CoffeePhotoFieldName[]
  missingFields: CoffeePhotoFieldName[]
  warnings: string[]
}

export interface PreparedCoffeePhoto {
  analysisBlob: Blob
  sourceBlob: Blob
  width: number
  height: number
  mimeType: 'image/jpeg'
  previewUrl: string
}

export type CoffeeImageChoice = 'source' | 'none'
