export interface ShareOptions {
  title?: string
  text?: string
  url?: string
  files?: File[]
}

export function canShareNative(files?: File[]): boolean {
  if (typeof navigator === 'undefined' || !navigator.canShare) {
    return false
  }
  if (files && files.length > 0) {
    return navigator.canShare({ files })
  }
  return navigator.canShare({ title: 'Test' })
}

export async function shareNative(options: ShareOptions): Promise<boolean> {
  if (!canShareNative(options.files)) {
    return false
  }

  try {
    await navigator.share(options)
    return true
  } catch (error) {
    // If the user cancelled the share, it throws an AbortError. We usually just ignore it.
    if (error instanceof Error && error.name === 'AbortError') {
      console.log('Share was cancelled by the user')
      return false
    }
    throw error
  }
}
