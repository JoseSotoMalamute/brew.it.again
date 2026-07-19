import { toBlob } from 'html-to-image'

export interface ExportOptions {
  node: HTMLElement
  format: 'png' | 'jpeg'
  quality?: number
  scale?: number
}

export async function exportToImageBlob({
  node,

  quality = 1,
  scale = 2,
}: ExportOptions): Promise<Blob> {
  const options = {
    quality,
    pixelRatio: scale,
    style: {
      transform: 'scale(1)',
      transformOrigin: 'top left',
    },
  }

  // Use toBlob from html-to-image to generate the image
  const blob = await toBlob(node, options)

  if (!blob) {
    throw new Error('Failed to generate image blob.')
  }
  return blob
}
