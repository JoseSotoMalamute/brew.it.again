import { Check, Save } from 'lucide-react'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { db } from '@/firebase/client'
import { getUserPreferences } from '@/services/data'
import type { SensoryFamily, SensoryVector, UserPreferences } from '@/types'

const methods = ['V60', 'AeroPress', 'Chemex', 'Prensa francesa', 'Espresso', 'Moka', 'Kalita', 'Clever', 'Cold brew', 'Otro']
const families: SensoryFamily[] = ['Frutal', 'Cítrico', 'Floral', 'Chocolate', 'Caramelo', 'Frutos secos', 'Especias', 'Tropical', 'Vinoso', 'Fermentado', 'Tradicional']
const dimensions: Array<{ key: keyof SensoryVector; label: string; min: number }> = [
  { key: 'sweetness', label: 'Dulzor', min: 1 }, { key: 'acidity', label: 'Acidez', min: 1 }, { key: 'body', label: 'Cuerpo', min: 1 }, { key: 'intensity', label: 'Intensidad', min: 1 }, { key: 'fermentation', label: 'Fermentación', min: 0 },
]

export function EditPreferencesPage() {
  const { user } = useAuth(), navigate = useNavigate(), client = useQueryClient()
  const { data: preferences, isLoading, isError, refetch } = useQuery({ queryKey: ['preferences', user?.uid], queryFn: () => getUserPreferences(user!.uid), enabled: !!user })
  return <Page narrow eyebrow="Tu paladar" title="Edita tus preferencias" description="Este es tu punto de partida declarado. brew.it.again() lo mantendrá separado de lo que observe en tus registros reales.">
    <Card className="p-6 md:p-8">{isLoading ? <div role="status" aria-live="polite" className="grid h-96 place-items-center rounded-2xl bg-espresso/[.06] text-sm font-semibold text-soft">Cargando tus preferencias…</div> : isError ? <div role="alert" className="py-12 text-center"><p className="font-bold text-espresso">No pudimos cargar tus preferencias.</p><p className="mt-2 text-sm text-soft">No hicimos ningún cambio para evitar sobrescribirlas.</p><Button className="mt-5" variant="outline" onClick={() => void refetch()}>Intentar nuevamente</Button></div> : <PreferencesForm initial={preferences} userId={user!.uid} onSaved={() => navigate('/mi-perfil')} onCancel={() => navigate('/mi-perfil')} client={client}/>}</Card>
  </Page>
}

function PreferencesForm({ initial, userId, onSaved, onCancel, client }: { initial?: UserPreferences | null; userId: string; onSaved: () => void; onCancel: () => void; client: ReturnType<typeof useQueryClient> }) {
  const [sensory, setSensory] = useState<SensoryVector>(() => initial ? { sweetness: initial.sweetness, acidity: initial.acidity, body: initial.body, intensity: initial.intensity, fermentation: initial.fermentation } : { sweetness: 3, acidity: 3, body: 3, intensity: 3, fermentation: 2 })
  const [selectedMethods, setSelectedMethods] = useState<string[]>(() => initial?.methods ?? [])
  const [selectedFamilies, setSelectedFamilies] = useState<SensoryFamily[]>(() => initial?.favoriteFamilies ?? [])
  const [pending, setPending] = useState(false), [error, setError] = useState('')
  function toggleMethod(method: string) { setSelectedMethods((current) => current.includes(method) ? current.filter((item) => item !== method) : [...current, method]) }
  function toggleFamily(family: SensoryFamily) { setSelectedFamilies((current) => current.includes(family) ? current.filter((item) => item !== family) : [...current, family]) }
  async function save() { if (selectedMethods.length === 0) return; setPending(true); setError(''); try { await setDoc(doc(db, 'userPreferences', userId), { ...sensory, methods: selectedMethods, favoriteFamilies: selectedFamilies, updatedAt: serverTimestamp() }, { merge: true }); await client.invalidateQueries({ queryKey: ['preferences', userId] }); onSaved() } catch { setError('No pudimos guardar tus preferencias. Revisa tu conexión e inténtalo nuevamente.') } finally { setPending(false) } }
  return <div className="grid gap-9">
      <section><h2 className="text-lg font-extrabold text-espresso">Intensidades preferidas</h2><p className="mt-1 text-sm text-soft">No hay respuestas correctas. Ajusta cada dimensión de 0,5 en 0,5 según lo que hoy disfrutas.</p><div className="mt-6 grid gap-5">{dimensions.map(({key,label,min}) => <label className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm" key={key}><span className="font-semibold text-soft">{label}</span><input aria-label={label} type="range" min={min} max="5" step="0.5" value={sensory[key]} onChange={(event) => setSensory({...sensory,[key]:Number(event.target.value)})}/><strong className="text-espresso">{sensory[key].toFixed(1)}</strong></label>)}</div></section>
      <section className="border-t border-espresso/[.08] pt-7"><h2 className="text-lg font-extrabold text-espresso">Familias favoritas</h2><p className="mt-1 text-sm text-soft">Elige todas las que quieras explorar.</p><div className="mt-5 flex flex-wrap gap-2">{families.map((family) => { const active=selectedFamilies.includes(family); return <button type="button" key={family} aria-pressed={active} onClick={() => toggleFamily(family)} className={`min-h-10 rounded-full px-3.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf ${active?'bg-leaf text-white':'bg-mint/70 text-leaf hover:bg-sage/60'}`}>{active && <Check className="mr-1 inline" size={14}/>} {family}</button> })}</div></section>
      <section role="group" aria-labelledby="methods-title" aria-describedby="methods-help" className="border-t border-espresso/[.08] pt-7"><h2 id="methods-title" className="text-lg font-extrabold text-espresso">Métodos que utilizas</h2><p id="methods-help" className="mt-1 text-sm text-soft">Selecciona al menos uno.</p><div className="mt-5 flex flex-wrap gap-2">{methods.map((method) => { const active=selectedMethods.includes(method); return <button type="button" key={method} aria-pressed={active} onClick={() => toggleMethod(method)} className={`min-h-10 rounded-xl border px-3.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf ${active?'border-leaf bg-mint text-leaf':'border-espresso/10 bg-white text-soft hover:border-leaf/30'}`}>{active && <Check className="mr-1 inline" size={14}/>} {method}</button> })}</div>{selectedMethods.length === 0 && <p aria-live="polite" className="mt-3 text-xs font-semibold text-fruit">Selecciona al menos un método para guardar.</p>}</section>
      {error && <p role="alert" className="rounded-xl bg-fruit/10 p-3 text-sm font-semibold text-fruit">{error}</p>}
      <div className="flex flex-col-reverse gap-2 border-t border-espresso/[.08] pt-6 sm:flex-row sm:justify-end"><Button variant="ghost" onClick={onCancel}>Cancelar</Button><Button onClick={() => void save()} disabled={pending || selectedMethods.length === 0}><Save size={16}/>{pending?'Guardando…':'Guardar preferencias'}</Button></div>
    </div>
}
