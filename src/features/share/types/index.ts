export type ShareContentType = 'recipe' | 'brew' | 'coffee' | 'recipe_version'

export type ShareFormat = 'story' | 'portrait' | 'square'

export type ShareDensity = 'minimal' | 'standard' | 'detailed'

export interface ShareCardData {
  contentType: ShareContentType

  title: string
  subtitle?: string

  recipeId?: string
  brewId?: string
  coffeeId?: string

  recipeName?: string
  versionName?: string
  method?: string

  coffee?: {
    name?: string
    roaster?: string
    origin?: string
    region?: string
    producer?: string
    variety?: string
    process?: string
    roastDate?: string
  }

  parameters?: {
    doseG?: number
    waterG?: number
    ratio?: string
    temperatureC?: number
    brewTime?: string
    grind?: string
  }

  equipment?: {
    brewer?: string
    grinder?: string
    scale?: string
    kettle?: string
    filter?: string
  }

  sensoryNotes?: string[]
  score?: number

  location?: {
    venue?: string
    city?: string
    country?: string
  }

  attribution?: {
    originalAuthor?: string
    versionAuthor?: string
    sourceName?: string
  }

  imageUrl?: string
  userPhoto?: string  // base64 or object URL from user's camera/gallery
  publicUrl?: string
}

export type BackgroundMode =
  | 'solid'
  | 'gradient'
  | 'geometric'
  | 'photo'
  | 'photo_overlay'
  | 'pattern'

export interface TemplateVariant {
  seed: string
  layoutVariant: number
  accentVariant: number
  shapeVariant: number
}

export interface ShareTemplateProps {
  data: ShareCardData
  format: ShareFormat
  density: ShareDensity
  variant: TemplateVariant
  visibleFields: Record<string, boolean> // Keys like 'recipeName', 'coffee', 'method', 'equipment', 'parameters', 'sensoryNotes', 'location', 'attribution', 'versionChanges', 'score'
}

export interface ShareTemplateDefinition {
  id: string
  name: string
  description: string
  supportedFormats: ShareFormat[]
  supportedContentTypes: ShareContentType[]
  backgroundMode: BackgroundMode
  defaultDensity: ShareDensity
  render: React.ComponentType<ShareTemplateProps>
}
