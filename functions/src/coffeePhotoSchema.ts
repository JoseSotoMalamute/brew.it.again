import { z } from 'zod'

const nullableText = (max: number) => z.string().trim().max(max).nullable()
const fieldNames = [
  'roaster', 'coffeeName', 'country', 'region', 'farm', 'producer', 'lot', 'variety',
  'process', 'altitudeMinM', 'altitudeMaxM', 'roastDateIso', 'roastDateRaw',
  'tastingNotes', 'bagWeightG',
] as const

export const coffeePhotoExtractionSchema = z.object({
  imageUsable: z.boolean(),
  imageIssue: nullableText(160),
  roaster: nullableText(120),
  coffeeName: nullableText(120),
  country: nullableText(80),
  region: nullableText(120),
  farm: nullableText(120),
  producer: nullableText(120),
  lot: nullableText(80),
  variety: z.array(z.string().trim().min(1).max(80)).max(8),
  process: nullableText(100),
  altitudeMinM: z.number().int().min(0).max(10000).nullable(),
  altitudeMaxM: z.number().int().min(0).max(10000).nullable(),
  roastDateIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  roastDateRaw: nullableText(80),
  tastingNotes: z.array(z.string().trim().min(1).max(80)).max(10),
  bagWeightG: z.number().positive().max(10000).nullable(),
  uncertainFields: z.array(z.enum(fieldNames)).max(15),
  missingFields: z.array(z.enum(fieldNames)).max(15),
  warnings: z.array(z.string().trim().min(1).max(160)).max(5),
}).strict().refine(
  (value) => value.altitudeMinM === null || value.altitudeMaxM === null || value.altitudeMinM <= value.altitudeMaxM,
  { message: 'altitudeMinM must not exceed altitudeMaxM' },
)

export type CoffeePhotoExtraction = z.infer<typeof coffeePhotoExtractionSchema>

export const analyzeCoffeePhotoInputSchema = z.object({
  storagePath: z.string().min(1).max(240),
  outputLanguage: z.enum(['es', 'en', 'brewpp']),
}).strict()

export function expectedImportPrefix(uid: string) {
  return `users/${uid}/coffee-imports/`
}

export function validateOwnedImportPath(uid: string, storagePath: string) {
  const prefix = expectedImportPrefix(uid)
  return storagePath.startsWith(prefix)
    && /^users\/[^/]+\/coffee-imports\/[A-Za-z0-9_-]{8,80}\/analysis\.jpg$/.test(storagePath)
    && !storagePath.includes('..')
}
