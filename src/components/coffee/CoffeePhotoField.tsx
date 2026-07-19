import { Camera, LoaderCircle, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { optimizeCoffeeImage } from '@/lib/coffee-image'

export function CoffeePhotoField({ value, onChange }: { value?: string | null; onChange: (value: string | null) => void }) {
  const id = useId(), [processing, setProcessing] = useState(false), [error, setError] = useState('')

  async function select(file?: File) {
    if (!file) return
    setProcessing(true)
    setError('')
    try { onChange(await optimizeCoffeeImage(file)) }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'No pudimos procesar la imagen.') }
    finally { setProcessing(false) }
  }

  return <div>
    <p className="text-sm font-bold text-espresso">Foto del café</p>
    <p className="mt-1 text-xs leading-5 text-soft">Se optimiza antes de guardarse. Usa una foto clara del empaque, de hasta 12 MB.</p>
    <div className="mt-3 overflow-hidden rounded-2xl border border-espresso/10 bg-mint/45">
      {value ? <img src={value} alt="Vista previa del café" width="960" height="640" decoding="async" className="h-56 w-full object-cover"/> : <div className="grid h-48 place-items-center text-center text-soft"><div><Camera className="mx-auto text-leaf"/><p className="mt-2 text-sm">Aún no has elegido una foto</p></div></div>}
      <div className="flex flex-wrap gap-2 border-t border-espresso/10 bg-warm p-3">
        <label htmlFor={id} className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-leaf px-4 text-xs font-bold text-white transition hover:bg-[#1f4c3f]">
          {processing ? <LoaderCircle className="animate-spin" size={16}/> : <Camera size={16}/>} {value ? 'Cambiar foto' : 'Elegir foto'}
        </label>
        <input id={id} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" disabled={processing} onChange={(event) => { void select(event.target.files?.[0]); event.currentTarget.value = '' }}/>
        {value && <Button type="button" size="sm" variant="ghost" className="text-fruit" onClick={() => onChange(null)}><Trash2 size={15}/> Quitar</Button>}
      </div>
    </div>
    {error && <p role="alert" className="mt-2 text-xs font-semibold text-fruit">{error}</p>}
  </div>
}
