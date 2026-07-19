export const MAX_COFFEE_IMAGE_CHARS = 100_000
const MAX_SOURCE_BYTES = 12 * 1024 * 1024

export function isCoffeeImageDataUrl(value: unknown): value is string {
  return typeof value === 'string'
    && value.length <= MAX_COFFEE_IMAGE_CHARS
    && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(value)
}

export async function optimizeCoffeeImage(file: File) {
  if (!file.type.startsWith('image/')) throw new Error('Selecciona un archivo de imagen.')
  if (file.size > MAX_SOURCE_BYTES) throw new Error('La imagen original no puede superar 12 MB.')

  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('No pudimos leer esta imagen. Prueba con JPG, PNG o WebP.'))
      element.src = objectUrl
    })

    for (let attempt = 0; attempt < 9; attempt += 1) {
      const maxEdge = Math.round(900 * Math.pow(.84, attempt))
      const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight))
      const width = Math.max(1, Math.round(image.naturalWidth * scale))
      const height = Math.max(1, Math.round(image.naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Tu navegador no permite procesar la imagen.')
      context.fillStyle = '#F3EFE8'
      context.fillRect(0, 0, width, height)
      context.drawImage(image, 0, 0, width, height)
      const quality = Math.max(.5, .82 - attempt * .045)
      let result = canvas.toDataURL('image/webp', quality)
      if (!result.startsWith('data:image/webp')) result = canvas.toDataURL('image/jpeg', quality)
      if (isCoffeeImageDataUrl(result)) return result
    }
    throw new Error('No pudimos reducir la foto lo suficiente. Prueba con otra imagen.')
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export async function coffeeImageDataUrlFromBlob(blob: Blob, preserveTransparency = false) {
  if (!blob.type.startsWith('image/')) throw new Error('Selecciona un archivo de imagen.')
  const objectUrl = URL.createObjectURL(blob)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('No pudimos preparar la miniatura.'))
      element.src = objectUrl
    })
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const maxEdge = Math.round(900 * Math.pow(.82, attempt))
      const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight))
      const width = Math.max(1, Math.round(image.naturalWidth * scale))
      const height = Math.max(1, Math.round(image.naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Tu navegador no permite procesar la imagen.')
      if (!preserveTransparency) {
        context.fillStyle = '#F3EFE8'
        context.fillRect(0, 0, width, height)
      }
      context.drawImage(image, 0, 0, width, height)
      const quality = Math.max(.45, .82 - attempt * .045)
      const result = canvas.toDataURL(preserveTransparency ? 'image/webp' : 'image/jpeg', quality)
      if (isCoffeeImageDataUrl(result)) return result
    }
    throw new Error('No pudimos reducir la miniatura lo suficiente.')
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
