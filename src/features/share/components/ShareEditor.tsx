import React, { useState, useRef, useMemo, useCallback } from 'react'
import {
  X, Download, Share2, RefreshCw, Smartphone, Square, Image as ImageIcon,
  Camera, Sparkles, Shuffle,
} from 'lucide-react'
import type { ShareCardData, ShareFormat, ShareDensity, TemplateVariant } from '../types'
import { pickRandomTemplate } from '../templates'
import { ShareCardRenderer } from './ShareCardRenderer'
import { SharePreview } from './SharePreview'
import { exportToImageBlob } from '../services/exportService'
import { canShareNative, shareNative } from '../services/shareService'
import { downloadBlob } from '../services/downloadService'
import { generateCaption } from '../services/captionService'

export interface ShareEditorProps {
  data: ShareCardData
  onClose: () => void
}

const DENSITIES: Record<ShareDensity, { label: string; emoji: string; fields: string[] }> = {
  minimal: {
    label: 'Mínimo',
    emoji: '✦',
    fields: ['recipeName', 'coffee', 'method'],
  },
  standard: {
    label: 'Estándar',
    emoji: '✦✦',
    fields: ['recipeName', 'coffee', 'method', 'parameters', 'sensoryNotes'],
  },
  detailed: {
    label: 'Completo',
    emoji: '✦✦✦',
    fields: ['recipeName', 'coffee', 'method', 'parameters', 'equipment', 'sensoryNotes', 'location', 'attribution', 'versionChanges', 'score'],
  },
}

const FORMAT_OPTIONS: Array<{ value: ShareFormat; label: string; ratio: string; icon: React.ReactNode }> = [
  { value: 'story', label: 'Story', ratio: '9:16', icon: <Smartphone className="w-5 h-5" /> },
  { value: 'portrait', label: 'Post', ratio: '4:5', icon: <ImageIcon className="w-5 h-5" /> },
  { value: 'square', label: 'Cuadrado', ratio: '1:1', icon: <Square className="w-5 h-5" /> },
]

function buildSeed(data: ShareCardData, shapeVariant: number): string {
  return `${data.recipeId || data.brewId || data.coffeeId || 'default'}-${shapeVariant}`
}

export const ShareEditor: React.FC<ShareEditorProps> = ({ data, onClose }) => {
  const rendererRef = useRef<HTMLDivElement>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)

  const [format, setFormat] = useState<ShareFormat>('story')
  const [density, setDensity] = useState<ShareDensity>('standard')
  const [isGenerating, setIsGenerating] = useState(false)
  const [userPhoto, setUserPhoto] = useState<string | null>(null)
  const [shapeVariant, setShapeVariant] = useState(0)

  const [variant, setVariant] = useState<TemplateVariant>({
    seed: data.recipeId || data.brewId || data.coffeeId || 'default',
    layoutVariant: 0,
    accentVariant: 0,
    shapeVariant: 0,
  })

  const visibleFields = useMemo<Record<string, boolean>>(() => {
    const fields = DENSITIES[density].fields
    const obj: Record<string, boolean> = {}
    fields.forEach(f => { obj[f] = true })
    return obj
  }, [density])

  // The active template is selected randomly — user never picks it
  const activeTemplate = useMemo(
    () => pickRandomTemplate(format, data.contentType, buildSeed(data, shapeVariant), !!userPhoto),
    [format, data, shapeVariant, userPhoto],
  )

  // Enrich data with user photo if provided
  const enrichedData: ShareCardData = useMemo(() => ({
    ...data,
    userPhoto: userPhoto ?? undefined,
  }), [data, userPhoto])

  const shuffleTemplate = useCallback(() => {
    setShapeVariant(v => v + 1)
    setVariant(prev => ({
      ...prev,
      shapeVariant: prev.shapeVariant + 1,
      layoutVariant: prev.layoutVariant + 1,
      accentVariant: prev.accentVariant + 1,
    }))
  }, [])

  const handlePhotoSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const result = ev.target?.result
      if (typeof result === 'string') setUserPhoto(result)
    }
    reader.readAsDataURL(file)
  }, [])

  const removePhoto = useCallback(() => {
    setUserPhoto(null)
    if (photoInputRef.current) photoInputRef.current.value = ''
  }, [])

  const handleExport = async (action: 'share' | 'download') => {
    if (!rendererRef.current) return
    setIsGenerating(true)
    try {
      const blob = await exportToImageBlob({
        node: rendererRef.current,
        format: 'png',
        scale: 2,
      })
      const filename = `brew-it-again-${data.contentType}-${Date.now()}.png`

      if (action === 'share') {
        const file = new File([blob], filename, { type: 'image/png' })
        const caption = generateCaption(enrichedData)
        if (canShareNative([file])) {
          await shareNative({ files: [file], text: caption })
        } else {
          downloadBlob(blob, filename)
        }
      } else {
        downloadBlob(blob, filename)
      }
    } catch (err) {
      console.error('Error generating image', err)
      alert('Hubo un error generando la imagen. Por favor, intenta de nuevo.')
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[120] flex flex-col md:flex-row" style={{ background: '#0D0D0D' }}>
      {/* Hidden renderer (off-screen) for export */}
      <div className="fixed top-[-9999px] left-[-9999px] pointer-events-none opacity-0">
        <ShareCardRenderer
          ref={rendererRef}
          data={enrichedData}
          templateId={activeTemplate.id}
          format={format}
          density={density}
          variant={variant}
          visibleFields={visibleFields}
        />
      </div>

      {/* ── LEFT: Live preview ─────────────────────────────────────────── */}
      <div className="flex-1 relative flex flex-col items-center justify-center h-[55vh] md:h-full overflow-hidden"
        style={{ background: 'linear-gradient(145deg, #0D0D0D 0%, #1A1208 100%)' }}>

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-5 left-5 z-20 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Template name badge — subtle, top right */}
        <div className="absolute top-5 right-5 z-20">
          <span className="bg-white/10 backdrop-blur-md text-white/60 text-xs font-mono px-3 py-1.5 rounded-full border border-white/10">
            {activeTemplate.name}
          </span>
        </div>

        {/* Shuffle hint */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20">
          <button
            onClick={shuffleTemplate}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white/70 text-xs font-medium px-4 py-2 rounded-full border border-white/10 transition-all"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Nueva variación
          </button>
        </div>

        {/* Preview */}
        <div className="w-full h-full p-6 flex items-center justify-center">
          <SharePreview format={format}>
            <ShareCardRenderer
              data={enrichedData}
              templateId={activeTemplate.id}
              format={format}
              density={density}
              variant={variant}
              visibleFields={visibleFields}
            />
          </SharePreview>
        </div>
      </div>

      {/* ── RIGHT: Control Panel ───────────────────────────────────────── */}
      <div className="w-full md:w-[420px] bg-[#F7F5F0] border-l border-[#E7E4DC] flex flex-col h-[45vh] md:h-full overflow-y-auto">
        <div className="p-6 md:p-8 flex-1 space-y-7">

          {/* Header */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#C4622D] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-[#151515] text-base">Compartir tarjeta</h2>
              <p className="text-xs text-[#72736D]">La plantilla se elige automáticamente</p>
            </div>
          </div>

          {/* ── FORMAT ──────────────────────────────────────────────── */}
          <section>
            <h3 className="text-xs uppercase tracking-[.2em] text-[#72736D] font-bold mb-3">Formato</h3>
            <div className="flex gap-2">
              {FORMAT_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setFormat(opt.value)}
                  className={`flex-1 py-3 px-2 rounded-xl flex flex-col items-center gap-1.5 border-2 transition-all text-sm ${
                    format === opt.value
                      ? 'border-[#C4622D] bg-[#C4622D] text-white shadow-md'
                      : 'border-[#E7E4DC] bg-white text-[#72736D] hover:border-[#C4622D]/50'
                  }`}
                >
                  {opt.icon}
                  <span className="font-medium">{opt.label}</span>
                  <span className="text-[10px] opacity-70 font-mono">{opt.ratio}</span>
                </button>
              ))}
            </div>
          </section>

          {/* ── DETAIL LEVEL ────────────────────────────────────────── */}
          <section>
            <h3 className="text-xs uppercase tracking-[.2em] text-[#72736D] font-bold mb-3">Nivel de detalle</h3>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(DENSITIES) as ShareDensity[]).map(d => (
                <button
                  key={d}
                  onClick={() => setDensity(d)}
                  className={`py-3 px-3 rounded-xl border-2 text-center transition-all ${
                    density === d
                      ? 'border-[#C4622D] bg-[#C4622D]/10 text-[#C4622D]'
                      : 'border-[#E7E4DC] bg-white text-[#72736D] hover:border-[#C4622D]/40'
                  }`}
                >
                  <p className="text-base">{DENSITIES[d].emoji}</p>
                  <p className="text-xs font-bold mt-1">{DENSITIES[d].label}</p>
                </button>
              ))}
            </div>
          </section>

          {/* ── PHOTO MODE ──────────────────────────────────────────── */}
          <section>
            <h3 className="text-xs uppercase tracking-[.2em] text-[#72736D] font-bold mb-3">
              📷 Foto personalizada
            </h3>

            {userPhoto ? (
              <div className="relative rounded-2xl overflow-hidden border-2 border-[#C4622D]">
                <img src={userPhoto} alt="Tu foto" className="w-full h-32 object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-3">
                  <span className="text-white text-xs font-bold bg-[#C4622D] px-3 py-1 rounded-full">
                    Foto activa ✓
                  </span>
                </div>
                <button
                  onClick={removePhoto}
                  className="absolute top-2 right-2 w-7 h-7 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    if (photoInputRef.current) {
                      photoInputRef.current.setAttribute('capture', 'environment')
                      photoInputRef.current.click()
                    }
                  }}
                  className="py-4 rounded-xl border-2 border-dashed border-[#E7E4DC] bg-white hover:border-[#C4622D]/50 hover:bg-[#C4622D]/5 transition-all flex flex-col items-center gap-2 text-[#72736D] hover:text-[#C4622D]"
                >
                  <Camera className="w-6 h-6" />
                  <span className="text-xs font-bold">Tomar foto</span>
                </button>
                <button
                  onClick={() => {
                    if (photoInputRef.current) {
                      photoInputRef.current.removeAttribute('capture')
                      photoInputRef.current.click()
                    }
                  }}
                  className="py-4 rounded-xl border-2 border-dashed border-[#E7E4DC] bg-white hover:border-[#C4622D]/50 hover:bg-[#C4622D]/5 transition-all flex flex-col items-center gap-2 text-[#72736D] hover:text-[#C4622D]"
                >
                  <ImageIcon className="w-6 h-6" />
                  <span className="text-xs font-bold">Desde galería</span>
                </button>
              </div>
            )}

            {/* Hidden file input */}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoSelect}
            />

            <p className="text-[10px] text-[#72736D]/60 mt-2 text-center">
              Tu foto se usará como fondo. La info del café se superpone automáticamente.
            </p>
          </section>

        </div>

        {/* ── ACTION FOOTER ─────────────────────────────────────────── */}
        <div className="p-6 border-t border-[#E7E4DC] bg-white sticky bottom-0 flex gap-3">
          <button
            onClick={() => void handleExport('download')}
            disabled={isGenerating}
            className="flex-1 py-4 px-4 rounded-2xl border-2 border-[#E7E4DC] flex justify-center items-center gap-2 hover:bg-[#F7F5F0] hover:border-[#C4622D]/30 transition-all disabled:opacity-40 font-bold text-[#151515]"
          >
            <Download className="w-5 h-5" />
            Guardar
          </button>

          <button
            onClick={() => void handleExport('share')}
            disabled={isGenerating}
            className="flex-[2] py-4 px-6 rounded-2xl flex justify-center items-center gap-2 transition-all disabled:opacity-40 font-bold text-white shadow-lg"
            style={{ background: 'linear-gradient(135deg, #C4622D 0%, #8B3A0F 100%)' }}
          >
            {isGenerating ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <Share2 className="w-5 h-5" />
            )}
            {isGenerating ? 'Generando…' : 'Compartir'}
          </button>
        </div>
      </div>
    </div>
  )
}
