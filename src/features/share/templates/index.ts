import type { ShareTemplateDefinition } from '../types'
import { EditorialWhite } from './EditorialWhite'
import { GeometricBrew } from './GeometricBrew'
import { TerminalLight } from './TerminalLight'
import { CoffeeLabel } from './CoffeeLabel'
import { BrewPassport } from './BrewPassport'
import { VersionDiff } from './VersionDiff'
import { UserPhotoOverlay } from './UserPhotoOverlay'
import { CafeLocation } from './CafeLocation'
import { EspressoBlaze } from './EspressoBlaze'
import { DarkRitual } from './DarkRitual'
import { NaturalProcess } from './NaturalProcess'
import { EthiopianDawn } from './EthiopianDawn'

export const templates: [ShareTemplateDefinition, ...ShareTemplateDefinition[]] = [
  {
    id: 'espresso_blaze',
    name: 'Espresso Blaze',
    description: 'Naranja tostado vibrante con gotas y granos de café.',
    supportedFormats: ['story', 'portrait', 'square'],
    supportedContentTypes: ['recipe', 'recipe_version', 'brew', 'coffee'],
    backgroundMode: 'geometric',
    defaultDensity: 'standard',
    render: EspressoBlaze,
  },
  {
    id: 'dark_ritual',
    name: 'Dark Ritual',
    description: 'Negro obsidiana con acentos dorados y taza de café.',
    supportedFormats: ['story', 'portrait', 'square'],
    supportedContentTypes: ['recipe', 'recipe_version', 'brew', 'coffee'],
    backgroundMode: 'geometric',
    defaultDensity: 'standard',
    render: DarkRitual,
  },
  {
    id: 'natural_process',
    name: 'Natural Process',
    description: 'Mora fermentada con anillos concéntricos y granos.',
    supportedFormats: ['story', 'portrait', 'square'],
    supportedContentTypes: ['recipe', 'recipe_version', 'brew', 'coffee'],
    backgroundMode: 'geometric',
    defaultDensity: 'standard',
    render: NaturalProcess,
  },
  {
    id: 'ethiopian_dawn',
    name: 'Ethiopian Dawn',
    description: 'Amanecer etíope con V60 y ondas de espresso.',
    supportedFormats: ['story', 'portrait', 'square'],
    supportedContentTypes: ['recipe', 'recipe_version', 'brew', 'coffee'],
    backgroundMode: 'geometric',
    defaultDensity: 'standard',
    render: EthiopianDawn,
  },
  {
    id: 'geometric_brew',
    name: 'Geométrico',
    description: 'Formas modernas basadas en métodos de filtrado.',
    supportedFormats: ['story', 'portrait', 'square'],
    supportedContentTypes: ['recipe', 'recipe_version', 'brew', 'coffee'],
    backgroundMode: 'geometric',
    defaultDensity: 'minimal',
    render: GeometricBrew,
  },
  {
    id: 'editorial_white',
    name: 'Editorial',
    description: 'Minimalista con amplio espacio negativo.',
    supportedFormats: ['story', 'portrait', 'square'],
    supportedContentTypes: ['recipe', 'recipe_version', 'brew', 'coffee'],
    backgroundMode: 'solid',
    defaultDensity: 'standard',
    render: EditorialWhite,
  },
  {
    id: 'terminal_light',
    name: 'Terminal',
    description: 'Estética limpia de código para puristas.',
    supportedFormats: ['story', 'portrait'],
    supportedContentTypes: ['recipe', 'recipe_version', 'brew'],
    backgroundMode: 'solid',
    defaultDensity: 'detailed',
    render: TerminalLight,
  },
  {
    id: 'coffee_label',
    name: 'Etiqueta',
    description: 'Inspirado en empaques de cafés de especialidad.',
    supportedFormats: ['story', 'portrait', 'square'],
    supportedContentTypes: ['coffee', 'brew'],
    backgroundMode: 'solid',
    defaultDensity: 'standard',
    render: CoffeeLabel,
  },
  {
    id: 'brew_passport',
    name: 'Pasaporte',
    description: 'Ficha técnica de origen para trazabilidad.',
    supportedFormats: ['story', 'portrait'],
    supportedContentTypes: ['brew', 'coffee'],
    backgroundMode: 'solid',
    defaultDensity: 'detailed',
    render: BrewPassport,
  },
  {
    id: 'version_diff',
    name: 'Evolución',
    description: 'Destaca los cambios clave en nuevas versiones.',
    supportedFormats: ['story', 'portrait', 'square'],
    supportedContentTypes: ['recipe_version'],
    backgroundMode: 'solid',
    defaultDensity: 'standard',
    render: VersionDiff,
  },
  {
    id: 'user_photo_overlay',
    name: 'Tu Foto',
    description: 'Tu foto de café como protagonista con info encima.',
    supportedFormats: ['story', 'portrait', 'square'],
    supportedContentTypes: ['recipe', 'recipe_version', 'brew', 'coffee'],
    backgroundMode: 'photo_overlay',
    defaultDensity: 'standard',
    render: UserPhotoOverlay,
  },
  {
    id: 'cafe_location',
    name: 'Check-in',
    description: 'Ideal para preparaciones en cafeterías.',
    supportedFormats: ['story', 'square'],
    supportedContentTypes: ['brew'],
    backgroundMode: 'solid',
    defaultDensity: 'standard',
    render: CafeLocation,
  },
]

/** Pick a random template from the pool compatible with a given format and content type */
export function pickRandomTemplate(
  format: import('../types').ShareFormat,
  contentType: import('../types').ShareContentType,
  seed: string,
  hasUserPhoto: boolean,
): ShareTemplateDefinition {
  // If user provided a photo, always use the photo overlay
  if (hasUserPhoto) {
    return templates.find(t => t.id === 'user_photo_overlay')!
  }

  // Filter compatible templates (exclude user_photo_overlay from random pool)
  const pool = templates.filter(
    t =>
      t.id !== 'user_photo_overlay' &&
      t.supportedFormats.includes(format) &&
      t.supportedContentTypes.includes(contentType),
  )

  if (pool.length === 0) return templates[0]!

  // Deterministic random pick from seed — same seed always gives same template
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    const c = seed.charCodeAt(i)
    hash = (hash << 5) - hash + c
    hash |= 0
  }
  return pool[Math.abs(hash) % pool.length]!
}
