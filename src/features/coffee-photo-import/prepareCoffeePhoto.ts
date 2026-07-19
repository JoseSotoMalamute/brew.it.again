import type { PreparedCoffeePhoto } from './types'

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_SOURCE_BYTES = 12 * 1024 * 1024
const MAX_EDGE = 1600

export function validateCoffeePhotoFile(file: File) {
  if (!ACCEPTED_TYPES.has(file.type)) throw new Error('unsupported-image-type')
  if (file.size < 1 || file.size > MAX_SOURCE_BYTES) throw new Error('image-too-large')
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('image-encode-failed')), 'image/jpeg', quality)
  })
}

async function decodeImage(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close?: () => void }> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() }
  }
  const url = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('image-decode-failed'))
      element.src = url
    })
    return { source: image, width: image.naturalWidth, height: image.naturalHeight }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function prepareCoffeePhoto(file: File): Promise<PreparedCoffeePhoto> {
  validateCoffeePhotoFile(file)
  const decoded = await decodeImage(file)
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(decoded.width, decoded.height))
    const width = Math.max(1, Math.round(decoded.width * scale))
    const height = Math.max(1, Math.round(decoded.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('image-canvas-unavailable')
    context.fillStyle = '#FFFFFF'
    context.fillRect(0, 0, width, height)
    context.drawImage(decoded.source, 0, 0, width, height)
    const sourceBlob = await canvasToBlob(canvas, .86)
    const analysisBlob = await canvasToBlob(canvas, .84)
    return {
      analysisBlob,
      sourceBlob,
      width,
      height,
      mimeType: 'image/jpeg',
      previewUrl: URL.createObjectURL(sourceBlob),
    }
  } finally {
    decoded.close?.()
  }
}

export function releasePreparedCoffeePhoto(photo: PreparedCoffeePhoto | null) {
  if (photo) URL.revokeObjectURL(photo.previewUrl)
}
