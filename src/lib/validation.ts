import { z } from 'zod'

const reservedUsernames = new Set([
  'admin', 'api', 'app', 'brewitagain', 'comunidad', 'invite', 'login', 'moderacion',
  'notificaciones', 'recetas', 'root', 'soporte', 'support', 'system', 'usuarios',
])

export const usernameSchema = z.string().trim().min(3, 'Usa al menos 3 caracteres').max(24)
  .regex(/^[a-z0-9_]+$/, 'Solo minúsculas, números y guion bajo')
  .refine((value) => !reservedUsernames.has(value), 'Ese username está reservado')

export const onboardingSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  username: usernameSchema,
  region: z.string().max(50), commune: z.string().max(50), bio: z.string().max(180),
  experienceLevel: z.string().min(1), methods: z.array(z.string()).min(1, 'Selecciona al menos un método'),
})

export function normalizePurchaseUrl(value?: string | null) {
  const trimmed = value?.trim()
  if (!trimmed) return null
  if (trimmed.length > 1000) throw new Error('El enlace de compra es demasiado largo.')
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error()
    return url.toString()
  } catch {
    throw new Error('Usa un enlace de compra válido que comience con https://.')
  }
}

export function safePurchaseUrl(value?: string | null) {
  try {
    return normalizePurchaseUrl(value)
  } catch {
    return null
  }
}

export const cafeLogSchema = z.object({
  coffeeId: z.string().min(1, 'Selecciona un café'), method: z.string().min(1), brewedAt: z.string().min(1),
  activeBagId: z.string().nullable(), blindTasting: z.boolean(),
  coffeeDose: z.number().min(0).max(100), waterAmount: z.number().min(0).max(2000),
  temperature: z.number().min(0).max(100), brewTimeSeconds: z.number().min(0).max(3600),
  overallRating: z.number().min(1).max(5), sweetness: z.number().min(1).max(5), acidity: z.number().min(1).max(5), body: z.number().min(1).max(5), intensity: z.number().min(1).max(5), fermentation: z.number().min(0).max(5),
  recipeRating: z.number().min(1).max(5).nullable().optional(),
  coffeeRating: z.number().min(1).max(5).nullable().optional(),
  recipeId: z.string().nullable().optional(),
  recipeVersionId: z.string().nullable().optional(),
  repurchase: z.boolean(),
  recipeText: z.string().max(1000), personalNotes: z.string().max(1000), descriptors: z.array(z.string().max(32)).max(12), flavorFamilies: z.array(z.string()).max(8), visibility: z.enum(['public', 'followers', 'friends', 'private']),
  grinder: z.string().max(80), grindSetting: z.string().max(60), filterType: z.string().max(80), waterDescription: z.string().max(120), pours: z.string().max(500), agitation: z.string().max(120),
  aroma: z.number().min(0).max(5), balance: z.number().min(0).max(5), cleanliness: z.number().min(0).max(5), texture: z.number().min(0).max(5), aftertaste: z.number().min(0).max(5), complexity: z.number().min(0).max(5), uniformity: z.number().min(0).max(5),
  defects: z.array(z.string().max(40)).max(8), score100: z.number().min(0).max(100).nullable(),
})
