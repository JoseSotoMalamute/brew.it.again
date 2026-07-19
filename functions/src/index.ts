import { createHash } from 'node:crypto'
import { getApps, initializeApp } from 'firebase-admin/app'
import { getStorage } from 'firebase-admin/storage'
import { defineSecret } from 'firebase-functions/params'
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https'
import OpenAI from 'openai'
import { zodTextFormat } from 'openai/helpers/zod'
import {
  analyzeCoffeePhotoInputSchema,
  coffeePhotoExtractionSchema,
  validateOwnedImportPath,
  type CoffeePhotoExtraction,
} from './coffeePhotoSchema.js'

if (!getApps().length) initializeApp()

const OPENAI_API_KEY = defineSecret('OPENAI_API_KEY')
const MODEL = 'gpt-5.6-luna'
const MAX_ANALYSIS_BYTES = 8 * 1024 * 1024
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const EXTRACTOR_PROMPT = 'You extract coffee-product metadata visible on a coffee-bag label. Return null when information is absent or unreadable. Never infer origin, process, variety, producer, altitude, dates, or tasting notes from general knowledge. Preserve proper nouns exactly as printed. Distinguish roast date from expiration or best-before dates. Normalize a date to ISO only when unambiguous and retain the visible raw value. Return only the requested structured output.'

type MinimalCallableRequest = Pick<CallableRequest<unknown>, 'auth' | 'data'>

function clientError(error: unknown): HttpsError {
  if (error instanceof HttpsError) return error
  if (error instanceof OpenAI.RateLimitError)
    return new HttpsError('resource-exhausted', 'OpenAI rate limit reached. Retry manually in a moment.')
  if (error instanceof OpenAI.APIConnectionError || error instanceof OpenAI.InternalServerError)
    return new HttpsError('unavailable', 'The label analyzer is temporarily unavailable. Retry manually.')
  return new HttpsError('internal', 'We could not analyze this coffee label.')
}

export async function analyzeCoffeePhotoHandler(request: MinimalCallableRequest): Promise<CoffeePhotoExtraction> {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in before analyzing a coffee photo.')
  const input = analyzeCoffeePhotoInputSchema.safeParse(request.data)
  if (!input.success) throw new HttpsError('invalid-argument', 'Invalid analysis request.')
  if (!validateOwnedImportPath(request.auth.uid, input.data.storagePath))
    throw new HttpsError('permission-denied', 'The temporary image does not belong to this user.')

  const startedAt = Date.now()
  const anonymousUser = createHash('sha256').update(request.auth.uid).digest('hex').slice(0, 12)
  const file = getStorage().bucket().file(input.data.storagePath)
  try {
    const [metadata] = await file.getMetadata()
    const contentType = metadata.contentType || ''
    const size = Number(metadata.size || 0)
    if (!ALLOWED_TYPES.has(contentType)) throw new HttpsError('invalid-argument', 'Unsupported image type.')
    if (!Number.isFinite(size) || size < 1 || size > MAX_ANALYSIS_BYTES)
      throw new HttpsError('invalid-argument', 'The prepared image is too large.')
    const [image] = await file.download()
    const client = new OpenAI({ apiKey: OPENAI_API_KEY.value(), maxRetries: 0, timeout: 55_000 })
    const response = await client.responses.parse({
      model: MODEL,
      store: false,
      reasoning: { effort: 'none' },
      max_output_tokens: 900,
      input: [
        { role: 'system', content: [{ type: 'input_text', text: EXTRACTOR_PROMPT }] },
        {
          role: 'user',
          content: [
            { type: 'input_text', text: `Read this coffee-bag label. Respond in ${input.data.outputLanguage === 'en' ? 'English' : 'Spanish'} only for image issues and warnings; never translate product names.` },
            { type: 'input_image', image_url: `data:${contentType};base64,${image.toString('base64')}`, detail: 'high' },
          ],
        },
      ],
      text: { format: zodTextFormat(coffeePhotoExtractionSchema, 'coffee_photo_extraction') },
    })
    if (!response.output_parsed) throw new HttpsError('data-loss', 'The model returned an invalid structured result.')
    const result = coffeePhotoExtractionSchema.parse(response.output_parsed)
    console.info('coffee_photo_analysis', {
      model: MODEL,
      latencyMs: Date.now() - startedAt,
      inputTokens: response.usage?.input_tokens,
      outputTokens: response.usage?.output_tokens,
      status: 'success',
      user: anonymousUser,
    })
    return result
  } catch (error) {
    const mapped = clientError(error)
    console.warn('coffee_photo_analysis', {
      model: MODEL,
      latencyMs: Date.now() - startedAt,
      status: 'error',
      code: mapped.code,
      user: anonymousUser,
    })
    throw mapped
  } finally {
    await file.delete({ ignoreNotFound: true }).catch(() => undefined)
  }
}

export const analyzeCoffeePhoto = onCall(
  {
    region: 'southamerica-west1',
    secrets: [OPENAI_API_KEY],
    timeoutSeconds: 60,
    memory: '512MiB',
    maxInstances: 2,
    enforceAppCheck: false,
    cors: true,
  },
  analyzeCoffeePhotoHandler,
)
