import { Camera, Check, LoaderCircle, RefreshCw, Sparkles, TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/lib/i18n'
import type { CommunityCoffeeInput } from '@/services/data'
import { mapCoffeePhotoExtractionToCoffeeDraft } from './mapping'
import { prepareCoffeePhoto, releasePreparedCoffeePhoto } from './prepareCoffeePhoto'
import { analyzePreparedCoffeePhoto } from './service'
import type { CoffeeImageChoice, CoffeePhotoExtraction, PreparedCoffeePhoto } from './types'

export interface CoffeePhotoImportState {
  prepared: PreparedCoffeePhoto
  imageChoice: CoffeeImageChoice
  extraction: CoffeePhotoExtraction | null
}

interface Props {
  uid?: string
  onDraft: (draft: CommunityCoffeeInput, roastDate: string) => void
  onStateChange: (state: CoffeePhotoImportState | null) => void
}

function fieldLabel(field: string) {
  return field.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())
}

export function CoffeePhotoImport({ onDraft, onStateChange }: Props) {
  const { t, language } = useLanguage()
  const inputId = useId()
  const [prepared, setPrepared] = useState<PreparedCoffeePhoto | null>(null)
  const [extraction, setExtraction] = useState<CoffeePhotoExtraction | null>(null)
  const [imageChoice, setImageChoice] = useState<CoffeeImageChoice>('source')
  const [preparing, setPreparing] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysisError, setAnalysisError] = useState('')
  const runRef = useRef(0)

  useEffect(() => () => {
    runRef.current += 1
  }, [])

  useEffect(() => () => releasePreparedCoffeePhoto(prepared), [prepared])

  useEffect(() => {
    onStateChange(prepared ? { prepared, imageChoice, extraction } : null)
  }, [extraction, imageChoice, onStateChange, prepared])

  function clearCurrent() {
    runRef.current += 1
    releasePreparedCoffeePhoto(prepared)
    setPrepared(null)
    setExtraction(null)
    setAnalysisError('')
    setImageChoice('source')
    onStateChange(null)
  }

  async function choose(file?: File) {
    if (!file) return
    setPreparing(true)
    setAnalysisError('')
    try {
      const next = await prepareCoffeePhoto(file)
      clearCurrent()
      setPrepared(next)
    } catch (error) {
      const code = error instanceof Error ? error.message : ''
      setAnalysisError(code === 'unsupported-image-type'
        ? (language === 'en' ? 'Choose a JPEG, PNG, or WebP image.' : 'Selecciona una imagen JPEG, PNG o WebP.')
        : (language === 'en' ? 'We could not prepare this image.' : 'No pudimos preparar esta imagen.'))
    } finally {
      setPreparing(false)
    }
  }

  async function analyze() {
    if (!prepared || analyzing) return
    const run = ++runRef.current
    setAnalyzing(true)
    setAnalysisError('')

    await analyzePreparedCoffeePhoto(prepared, language)
      .then((result) => {
        if (run !== runRef.current) return
        setExtraction(result)
        const mapped = mapCoffeePhotoExtractionToCoffeeDraft(result)
        onDraft(mapped.coffee, mapped.roastDate)
      })
      .catch((error: unknown) => {
        if (run !== runRef.current) return
        const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
        setAnalysisError(code.includes('rate_limited') || code.includes('resource-exhausted')
          ? (language === 'en' ? 'The analyzer is busy. Retry manually in a moment.' : 'El analizador está ocupado. Reintenta manualmente en un momento.')
          : t('coffeePhotoImport.labelReadFailed'))
      })
      .finally(() => { if (run === runRef.current) setAnalyzing(false) })
  }

  return (
    <section className="min-w-0 sm:col-span-2" aria-labelledby={`${inputId}-title`} data-testid="coffee-photo-import">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">{t('coffeePhotoImport.addFromPhoto')}</p>
          <h3 id={`${inputId}-title`} className="mt-1 font-display text-2xl text-espresso dark:text-warm">
            {extraction ? t('coffeePhotoImport.reviewCoffee') : t('coffeePhotoImport.choosePhoto')}
          </h3>
        </div>
        {extraction && <span className="rounded-full bg-espresso px-3 py-1.5 text-xs font-bold text-white">{t('coffeePhotoImport.poweredBy')}</span>}
      </div>

      {!prepared ? (
        <div className="mt-4 rounded-2xl border-2 border-dashed border-caramel/30 bg-white/60 p-6 text-center dark:bg-white/5">
          {preparing ? <LoaderCircle className="mx-auto animate-spin text-caramel" /> : <Camera className="mx-auto text-leaf" />}
          <p className="mt-2 text-xs text-soft">JPEG, PNG o WebP · máx. 12 MB</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <label htmlFor={`${inputId}-camera`} className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-leaf px-4 text-sm font-bold text-white outline-none focus-within:ring-2 focus-within:ring-caramel">
              <Camera size={16} /> {t('coffeePhotoImport.takePhoto')}
              <input id={`${inputId}-camera`} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={preparing} onChange={(event) => { void choose(event.target.files?.[0]); event.currentTarget.value = '' }} />
            </label>
            <label htmlFor={`${inputId}-file`} className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-espresso/15 bg-white px-4 text-sm font-bold outline-none focus-within:ring-2 focus-within:ring-caramel dark:bg-white/5">
              {t('coffeePhotoImport.selectPhoto')}
              <input id={`${inputId}-file`} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={preparing} onChange={(event) => { void choose(event.target.files?.[0]); event.currentTarget.value = '' }} />
            </label>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-4">
            <figure className={`overflow-hidden rounded-2xl border-2 ${imageChoice === 'source' ? 'border-leaf' : 'border-transparent'} bg-mint/40 p-3`}>
              <img src={prepared.previewUrl} width={prepared.width} height={prepared.height} decoding="async" alt={language === 'en' ? 'Normalized source coffee bag' : 'Fotografía fuente normalizada de la bolsa'} className="mx-auto h-64 w-full rounded-xl object-contain" />
              <figcaption className="mt-2 text-center text-xs font-bold">{t('coffeePhotoImport.useSource')}</figcaption>
            </figure>
          </div>

          {!extraction && !analyzing && (
            <p className="mt-4 rounded-xl bg-caramel/10 p-4 text-sm leading-6 text-soft">{t('coffeePhotoImport.warning')}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {!extraction && <Button type="button" variant="accent" disabled={analyzing} onClick={() => void analyze()}><Sparkles size={16} /> {t('coffeePhotoImport.analyze')}</Button>}
            {extraction && <Button type="button" variant="outline" disabled={analyzing} onClick={() => void analyze()}><RefreshCw size={16} /> {t('coffeePhotoImport.retry')}</Button>}
            <Button type="button" variant="ghost" disabled={analyzing} onClick={clearCurrent}><Camera size={16} /> {t('coffeePhotoImport.retake')}</Button>
          </div>
          <div className="mt-3 space-y-1 text-sm" aria-live="polite">
            {analyzing && <p><LoaderCircle className="mr-2 inline animate-spin" size={15} />{t('coffeePhotoImport.analyzingLabel')}</p>}
            {analysisError && <p role="alert" className="font-semibold text-fruit"><TriangleAlert className="mr-2 inline" size={15} />{analysisError}</p>}
          </div>

          {extraction && (
            <div className="mt-5 space-y-4">
              <p className="rounded-xl bg-caramel/10 p-4 text-sm leading-6 text-soft">{t('coffeePhotoImport.warning')}</p>
              {(extraction.imageIssue || extraction.warnings.length > 0) && <div className="rounded-xl border border-caramel/25 p-4 text-sm"><strong>{t('coffeePhotoImport.warnings')}</strong><ul className="mt-2 list-disc space-y-1 pl-5">{[extraction.imageIssue, ...extraction.warnings].filter(Boolean).map((warning) => <li key={warning}>{warning}</li>)}</ul></div>}
              <div className="grid gap-3 md:grid-cols-2">
                <div><strong className="text-sm">{t('coffeePhotoImport.detectedInfo')}</strong><p className="mt-1 text-xs leading-5 text-soft">{Object.entries(extraction).filter(([key, value]) => !['uncertainFields', 'missingFields', 'warnings', 'imageUsable', 'imageIssue'].includes(key) && value !== null && (!Array.isArray(value) || value.length)).map(([key]) => fieldLabel(key)).join(' · ') || '—'}</p></div>
                <div><strong className="text-sm">{t('coffeePhotoImport.missingInfo')}</strong><p className="mt-1 text-xs leading-5 text-soft">{extraction.missingFields.map(fieldLabel).join(' · ') || '—'}</p></div>
              </div>
              <fieldset>
                <legend className="text-sm font-bold">{language === 'en' ? 'Main image' : 'Imagen principal'}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Choice active={imageChoice === 'source'} onClick={() => setImageChoice('source')} label={t('coffeePhotoImport.useSource')} />
                  <Choice active={imageChoice === 'none'} onClick={() => setImageChoice('none')} label={t('coffeePhotoImport.saveWithoutImage')} />
                </div>
              </fieldset>
            </div>
          )}
        </>
      )}
      {analysisError && !prepared && <p role="alert" className="mt-2 text-sm font-semibold text-fruit">{analysisError}</p>}
    </section>
  )
}

function Choice({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-bold transition focus-visible:ring-2 focus-visible:ring-caramel ${active ? 'border-leaf bg-leaf/10 text-leaf' : 'border-espresso/15 bg-white dark:bg-white/5'}`}>{active && <Check size={15} />}{label}</button>
}
