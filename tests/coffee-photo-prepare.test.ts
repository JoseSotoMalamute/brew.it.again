import { afterEach, describe, expect, it, vi } from 'vitest'
import { prepareCoffeePhoto, validateCoffeePhotoFile } from '@/features/coffee-photo-import/prepareCoffeePhoto'

describe('prepareCoffeePhoto', () => {
  afterEach(() => vi.restoreAllMocks())

  it('accepts and normalizes a valid coffee image', async () => {
    const close = vi.fn()
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 2400, height: 1200, close }))
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview')
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn(), drawImage: vi.fn(), fillStyle: '' } as never)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(new Blob(['jpeg'], { type: 'image/jpeg' })))
    const result = await prepareCoffeePhoto(new File(['image'], 'coffee.png', { type: 'image/png' }))
    expect(result).toMatchObject({ width: 1600, height: 800, mimeType: 'image/jpeg', previewUrl: 'blob:preview' })
    expect(result.analysisBlob.type).toBe('image/jpeg')
    expect(close).toHaveBeenCalledOnce()
  })

  it('rejects unsupported formats', () => {
    expect(() => validateCoffeePhotoFile(new File(['x'], 'coffee.gif', { type: 'image/gif' }))).toThrow('unsupported-image-type')
  })
})
