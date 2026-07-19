import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider } from '@/lib/i18n'
import { CoffeePhotoImport } from '@/features/coffee-photo-import/CoffeePhotoImport'
import { analyzePreparedCoffeePhoto } from '@/features/coffee-photo-import/service'
import { prepareCoffeePhoto } from '@/features/coffee-photo-import/prepareCoffeePhoto'

vi.mock('@/features/coffee-photo-import/service', () => ({ analyzePreparedCoffeePhoto: vi.fn() }))
vi.mock('@/features/coffee-photo-import/prepareCoffeePhoto', () => ({ prepareCoffeePhoto: vi.fn(), releasePreparedCoffeePhoto: vi.fn() }))

const prepared = { analysisBlob: new Blob(['a'], { type: 'image/jpeg' }), sourceBlob: new Blob(['s'], { type: 'image/jpeg' }), width: 100, height: 120, mimeType: 'image/jpeg' as const, previewUrl: 'blob:source' }
const extraction = { imageUsable: true, imageIssue: null, roaster: 'Roaster', coffeeName: 'Coffee', country: 'Chile', region: null, farm: null, producer: null, lot: null, variety: [], process: null, altitudeMinM: null, altitudeMaxM: null, roastDateIso: null, roastDateRaw: null, tastingNotes: [], bagWeightG: null, uncertainFields: [], missingFields: ['region'], warnings: [] }

describe('CoffeePhotoImport review flow', () => {
  beforeEach(() => {
    localStorage.setItem('brewitagain-lang', 'es')
    vi.mocked(prepareCoffeePhoto).mockResolvedValue(prepared)
    vi.mocked(analyzePreparedCoffeePhoto).mockResolvedValue(extraction as never)
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
  })
  afterEach(() => { cleanup(); vi.clearAllMocks(); vi.restoreAllMocks() })

  it('analyzes only after the explicit button and returns an editable draft without saving', async () => {
    const onDraft = vi.fn(), onStateChange = vi.fn()
    render(<LanguageProvider><CoffeePhotoImport uid="user-a" onDraft={onDraft} onStateChange={onStateChange} /></LanguageProvider>)
    const input = screen.getByText('Seleccionar fotografía').closest('label')!.querySelector('input')!
    fireEvent.change(input, { target: { files: [new File(['x'], 'bag.jpg', { type: 'image/jpeg' })] } })
    await screen.findByRole('button', { name: /Analizar con GPT-5.6/ })
    expect(analyzePreparedCoffeePhoto).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: /Analizar con GPT-5.6/ }))
    await waitFor(() => expect(onDraft).toHaveBeenCalledOnce())
    expect(screen.queryByRole('button', { name: /guardar café/i })).not.toBeInTheDocument()
    expect(screen.getByText('Revisa tu café')).toBeVisible()
  })

  it('allows the optimized source image or saving without a main image', async () => {
    const onStateChange = vi.fn()
    render(<LanguageProvider><CoffeePhotoImport uid="user-a" onDraft={vi.fn()} onStateChange={onStateChange} /></LanguageProvider>)
    const input = screen.getByText('Seleccionar fotografía').closest('label')!.querySelector('input')!
    fireEvent.change(input, { target: { files: [new File(['x'], 'bag.jpg', { type: 'image/jpeg' })] } })
    await userEvent.click(await screen.findByRole('button', { name: /Analizar con GPT-5.6/ }))
    expect(await screen.findByText('Revisa tu café')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar sin imagen' }))
    await waitFor(() => expect(onStateChange.mock.calls.at(-1)?.[0]).toMatchObject({ imageChoice: 'none' }))
    expect(screen.getByRole('button', { name: 'Usar imagen fuente' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Usar imagen procesada' })).not.toBeInTheDocument()
  })
})
