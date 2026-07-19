import { Save } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { CoffeePhotoField } from '@/components/coffee/CoffeePhotoField'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input, Textarea } from '@/components/ui/field'
import { getCoffee, updateCommunityCoffee, type EditableCoffeeInput } from '@/services/data'
import type { Coffee } from '@/types'
import { safePurchaseUrl } from '@/lib/validation'

export function EditCoffeePage() {
  const { coffeeId = '' } = useParams(), { user } = useAuth(), client = useQueryClient(), navigate = useNavigate()
  const { data: coffee, isLoading } = useQuery({ queryKey: ['coffee', coffeeId], queryFn: () => getCoffee(coffeeId) })
  if (isLoading) return <Page narrow><div className="h-96 animate-pulse rounded-2xl bg-espresso/10"/></Page>
  if (!coffee) return <Page narrow><Card className="p-10 text-center"><h1 className="font-display text-3xl">Café no encontrado</h1></Card></Page>
  if (!user || coffee.createdByUid !== user.uid) return <Page narrow eyebrow="Ficha compartida" title="No puedes editar esta ficha" description="Solo la persona que creó este café puede modificar su información y su foto."><Link to={`/cafes/${coffee.id}`} className={buttonVariants({ variant: 'outline' })}>Volver a la ficha</Link></Page>
  return <CoffeeEditForm key={coffee.id} coffee={coffee} onSaved={async () => { await Promise.all([client.invalidateQueries({ queryKey: ['coffee', coffee.id] }), client.invalidateQueries({ queryKey: ['coffees'] })]); navigate(`/cafes/${coffee.id}`) }}/>
}

function CoffeeEditForm({ coffee, onSaved }: { coffee: Coffee; onSaved: () => Promise<void> }) {
  const { user } = useAuth(), [pending, setPending] = useState(false), [error, setError] = useState('')
  const [form, setForm] = useState(() => ({
    name: coffee.name, roasterName: coffee.roasterName, country: coffee.country, roastedInCountry: coffee.roastedInCountry || '', roastMonth: coffee.roastMonth || '', process: coffee.process === 'No informado' ? '' : coffee.process,
    originRegion: coffee.originRegion || '', farm: coffee.farm || '', producer: coffee.producer || '', varieties: coffee.varieties.join(', '), roastLevel: coffee.roastLevel || 'No informado', roasterFlavorNotes: coffee.roasterFlavorNotes.join(', '), description: coffee.description || '', imageDataUrl: coffee.imageDataUrl || null, purchaseUrl: coffee.purchaseUrl || '',
  }))
  const purchaseUrlValid = !form.purchaseUrl.trim() || !!safePurchaseUrl(form.purchaseUrl)
  const ready = [form.name, form.roasterName, form.country, form.roastedInCountry, form.roastMonth].every((value) => value.trim()) && purchaseUrlValid
  const set = (key: keyof typeof form, value: string | null) => setForm((current) => ({ ...current, [key]: value }))
  async function save() {
    if (!user || !ready) return
    setPending(true); setError('')
    const payload: EditableCoffeeInput = { ...form, process: form.process.trim() || 'No informado', varieties: form.varieties.split(',').map((item) => item.trim()).filter(Boolean), roasterFlavorNotes: form.roasterFlavorNotes.split(',').map((item) => item.trim()).filter(Boolean) }
    try { await updateCommunityCoffee(user.uid, coffee.id, payload); await onSaved() }
    catch { setError('No pudimos guardar la ficha. Comprueba los datos e inténtalo nuevamente.') }
    finally { setPending(false) }
  }
  return <Page narrow eyebrow="Ficha compartida" title="Editar café" description="Tus cambios y la foto serán visibles para toda la comunidad.">
    <Card className="grid gap-7 p-6 md:p-8">
      <CoffeePhotoField value={form.imageDataUrl} onChange={(value) => set('imageDataUrl', value)}/>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre del café"><Input value={form.name} onChange={(event) => set('name', event.target.value)}/></Field>
        <Field label="Tostador"><Input value={form.roasterName} onChange={(event) => set('roasterName', event.target.value)}/></Field>
        <Field label="País de origen"><Input value={form.country} onChange={(event) => set('country', event.target.value)}/></Field>
        <Field label="País de tostado"><Input value={form.roastedInCountry} onChange={(event) => set('roastedInCountry', event.target.value)}/></Field>
        <Field label="Mes de tueste"><Input type="month" value={form.roastMonth} onChange={(event) => set('roastMonth', event.target.value)}/></Field>
        <Field label="Proceso"><Input value={form.process} placeholder="Lavado, natural…" onChange={(event) => set('process', event.target.value)}/></Field>
        <Field label="Región de origen"><Input value={form.originRegion} onChange={(event) => set('originRegion', event.target.value)}/></Field>
        <Field label="Tueste"><Input value={form.roastLevel} placeholder="Claro, medio…" onChange={(event) => set('roastLevel', event.target.value)}/></Field>
        <Field label="Finca"><Input value={form.farm} onChange={(event) => set('farm', event.target.value)}/></Field>
        <Field label="Productor"><Input value={form.producer} onChange={(event) => set('producer', event.target.value)}/></Field>
        <Field label="Variedades" hint="Separadas por comas"><Input value={form.varieties} onChange={(event) => set('varieties', event.target.value)}/></Field>
        <Field label="Notas del tostador" hint="Separadas por comas"><Input value={form.roasterFlavorNotes} onChange={(event) => set('roasterFlavorNotes', event.target.value)}/></Field>
        <Field className="sm:col-span-2" label="Link donde lo compraste (opcional)" hint="Será visible para toda la comunidad." error={purchaseUrlValid ? undefined : 'Usa un link válido que comience con https://'}><Input type="url" inputMode="url" maxLength={1000} placeholder="https://tienda.cl/cafe" value={form.purchaseUrl} onChange={(event) => set('purchaseUrl', event.target.value)}/></Field>
        <Field label="Descripción" className="sm:col-span-2"><Textarea maxLength={600} rows={5} value={form.description} onChange={(event) => set('description', event.target.value)}/></Field>
      </div>
      {error && <p role="alert" className="rounded-xl bg-fruit/10 p-4 text-sm text-fruit">{error}</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Link to={`/cafes/${coffee.id}`} className={buttonVariants({ variant: 'ghost' })}>Cancelar</Link><Button onClick={() => void save()} disabled={!ready || pending}><Save size={16}/>{pending ? 'Guardando…' : 'Guardar ficha'}</Button></div>
    </Card>
  </Page>
}
