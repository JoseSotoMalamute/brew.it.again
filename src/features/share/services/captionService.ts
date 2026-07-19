import type { ShareCardData } from '../types'

export function generateCaption(data: ShareCardData): string {
  let caption = ''

  if (data.contentType === 'brew') {
    const coffeeName = data.coffee?.name || 'un café'
    caption += `Hoy preparé ${coffeeName} en ${data.method || 'mi método favorito'}.\n\n`
  } else if (data.contentType === 'recipe' || data.contentType === 'recipe_version') {
    caption += `Esta es mi receta de ${data.method || 'preparación'}${data.title ? ` para ${data.title}` : ''}.\n\n`
  } else if (data.contentType === 'coffee') {
    caption += `Probando este increíble café: ${data.coffee?.name || 'Desconocido'}${data.coffee?.roaster ? ` de ${data.coffee.roaster}` : ''}.\n\n`
  }

  if (data.parameters) {
    const p = data.parameters
    const parts = []
    if (p.doseG) parts.push(`${p.doseG}g`)
    if (p.waterG) parts.push(`${p.waterG}g`)
    if (p.temperatureC) parts.push(`${p.temperatureC}°C`)
    if (p.brewTime) parts.push(`${p.brewTime}`)

    if (parts.length > 0) {
      caption += parts.join(' · ') + '\n'
    }

    const equipmentParts = []
    if (data.equipment?.grinder) equipmentParts.push(data.equipment.grinder)
    if (p.grind) equipmentParts.push(`Molienda: ${p.grind}`)

    if (equipmentParts.length > 0) {
      caption += equipmentParts.join(' · ') + '\n'
    }

    caption += '\n'
  }

  if (data.sensoryNotes && data.sensoryNotes.length > 0) {
    caption += `Notas: ${data.sensoryNotes.join(', ')}.\n\n`
  }

  caption += `Receta en brew.it.again()\n`

  if (data.publicUrl) {
    caption += `${data.publicUrl}\n`
  }

  caption += `\n#SpecialtyCoffee #BrewItAgain`

  return caption
}
