import { Plus, Pencil, Trash2, X } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/field'
import { listBrewSetups, listUserEquipment, saveBrewSetup, deleteBrewSetup } from '@/features/recipes/repository'
import { useLanguage } from '@/lib/i18n'
import type { BrewSetup } from '@/types'

const emptyForm = {
  name: '',
  method: 'V60',
  brewerEquipmentId: '',
  grinderEquipmentId: '',
  scaleEquipmentId: '',
  kettleEquipmentId: '',
  filterEquipmentId: '',
  defaultGrindSettingRaw: '',
  defaultWaterSource: '',
  isDefaultForMethod: true,
}

export function BrewSetupsPage() {
  const { user } = useAuth()
  const client = useQueryClient()
  const { language } = useLanguage()

  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [workingId, setWorkingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const { data: equipment = [] } = useQuery({
    queryKey: ['user-equipment', user?.uid],
    queryFn: () => listUserEquipment(user!.uid),
    enabled: !!user,
  })

  const { data: setups = [] } = useQuery({
    queryKey: ['brew-setups', user?.uid],
    queryFn: () => listBrewSetups(user!.uid),
    enabled: !!user,
  })

  const options = (type: string) => equipment.filter((item) => item.type === type)

  function openAdd() {
    setAdding(true)
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setMessage('')
  }

  function openEdit(item: BrewSetup) {
    setAdding(true)
    setEditingId(item.id)
    setForm({
      name: item.name ?? '',
      method: item.method ?? '',
      brewerEquipmentId: item.brewerEquipmentId ?? '',
      grinderEquipmentId: item.grinderEquipmentId ?? '',
      scaleEquipmentId: item.scaleEquipmentId ?? '',
      kettleEquipmentId: item.kettleEquipmentId ?? '',
      filterEquipmentId: item.filterEquipmentId ?? '',
      defaultGrindSettingRaw: item.defaultGrindSettingRaw ?? '',
      defaultWaterSource: item.defaultWaterSource ?? '',
      isDefaultForMethod: item.isDefaultForMethod ?? false,
    })
    setError('')
    setMessage('')
  }

  function closeForm() {
    setAdding(false)
    setEditingId(null)
    setForm(emptyForm)
    setError('')
  }

  async function save() {
    if (!user) return
    if (!form.name.trim()) {
      setError(language === 'es' ? 'Ingresa un nombre para la configuración.' : 'Enter a name for the setup.')
      return
    }

    setWorkingId('save')
    setError('')

    try {
      await saveBrewSetup({
        ...(editingId ? { id: editingId } : {}),
        userId: user.uid,
        name: form.name.trim(),
        method: form.method.trim(),
        brewerEquipmentId: form.brewerEquipmentId || undefined,
        grinderEquipmentId: form.grinderEquipmentId || undefined,
        scaleEquipmentId: form.scaleEquipmentId || undefined,
        kettleEquipmentId: form.kettleEquipmentId || undefined,
        filterEquipmentId: form.filterEquipmentId || undefined,
        defaultGrindSettingRaw: form.defaultGrindSettingRaw.trim(),
        defaultWaterSource: form.defaultWaterSource.trim(),
        isDefaultForMethod: form.isDefaultForMethod,
        additionalEquipmentIds: [],
        schemaVersion: 1,
      })

      // If marked as default for method, unmark others of same method
      if (form.isDefaultForMethod) {
        const others = setups.filter((item) => item.id !== editingId && item.method === form.method && item.isDefaultForMethod)
        for (const other of others) {
          await saveBrewSetup({
            ...other,
            isDefaultForMethod: false,
          })
        }
      }

      await client.invalidateQueries({ queryKey: ['brew-setups'] })
      setMessage(editingId ? 'Configuración actualizada.' : 'Configuración agregada.')
      closeForm()
    } catch {
      setError(language === 'es' ? 'No pudimos guardar la configuración.' : 'Could not save brew setup.')
    } finally {
      setWorkingId(null)
    }
  }

  async function remove(item: BrewSetup) {
    if (!user) return
    const setupName = item.name || 'esta configuración'
    if (
      !window.confirm(
        language === 'es'
          ? `¿Eliminar “${setupName}”? Esta acción no se puede deshacer.`
          : `Delete "${setupName}"? This action cannot be undone.`,
      )
    )
      return

    setWorkingId(`delete-${item.id}`)
    setError('')
    setMessage('')

    try {
      await deleteBrewSetup(user.uid, item.id)
      await client.invalidateQueries({ queryKey: ['brew-setups'] })
      if (editingId === item.id) closeForm()
      setMessage(language === 'es' ? 'Configuración eliminada.' : 'Brew setup deleted.')
    } catch {
      setError(language === 'es' ? 'No pudimos eliminar la configuración.' : 'Could not delete brew setup.')
    } finally {
      setWorkingId(null)
    }
  }

  function getEquipmentName(id?: string) {
    if (!id) return ''
    const match = equipment.find((item) => item.id === id)
    return match ? match.nickname || `${match.brand} ${match.model}` : ''
  }

  return (
    <Page
      eyebrow="brew.it.again()"
      title={language === 'es' ? 'Mis configuraciones' : 'My setups'}
      description={
        language === 'es'
          ? 'Agrupa el equipo que usas normalmente. El sistema propondrá la configuración predeterminada para cada método.'
          : 'Group the gear you normally use. The system will suggest the default setup for each method.'
      }
      action={
        <div className="flex gap-2">
          <Button variant="accent" onClick={openAdd}>
            {adding && editingId === null ? <X size={16} /> : <Plus size={16} />}
            {adding && editingId === null
              ? language === 'es'
                ? 'Cerrar'
                : 'Close'
              : language === 'es'
                ? 'Configuración'
                : 'Setup'}
          </Button>
        </div>
      }
    >
      <div aria-live="polite">
        {message && (
          <p className="mb-4 rounded-xl bg-mint px-4 py-3 text-sm font-bold text-leaf">{message}</p>
        )}
        {error && (
          <p className="mb-4 rounded-xl bg-fruit/10 px-4 py-3 text-sm font-bold text-fruit">{error}</p>
        )}
      </div>

      {adding && (
        <Card className="mb-6 grid gap-4 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2 flex items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold">
              {editingId
                ? language === 'es'
                  ? 'Editar configuración'
                  : 'Edit setup'
                : language === 'es'
                  ? 'Agregar configuración'
                  : 'Add setup'}
            </h2>
            <Button variant="ghost" size="sm" onClick={closeForm}>
              <X size={16} /> {language === 'es' ? 'Cerrar' : 'Close'}
            </Button>
          </div>

          <Field label={language === 'es' ? 'Nombre' : 'Name'}>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ej. V60 en casa"
            />
          </Field>

          <Field label={language === 'es' ? 'Método' : 'Method'}>
            <Input
              value={form.method}
              onChange={(e) => setForm({ ...form, method: e.target.value })}
              placeholder="Ej. V60, AeroPress"
            />
          </Field>

          {([
            ['brewerEquipmentId', language === 'es' ? 'Dripper / Cafetera' : 'Brewer', 'dripper'],
            ['grinderEquipmentId', language === 'es' ? 'Molino' : 'Grinder', 'grinder'],
            ['scaleEquipmentId', language === 'es' ? 'Balanza' : 'Scale', 'scale'],
            ['kettleEquipmentId', language === 'es' ? 'Hervidor' : 'Kettle', 'kettle'],
            ['filterEquipmentId', language === 'es' ? 'Filtro' : 'Filter', 'filter'],
          ] as const).map(([key, label, type]) => (
            <Field label={label} key={key}>
              <select
                className="min-h-11 w-full rounded-xl border border-espresso/15 bg-white px-4 dark:border-white/10 dark:bg-white/5 text-espresso dark:text-warm"
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              >
                <option value="">{language === 'es' ? 'Sin seleccionar' : 'Not selected'}</option>
                {options(type).map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.nickname || `${item.brand} ${item.model}`}
                  </option>
                ))}
              </select>
            </Field>
          ))}

          <Field label={language === 'es' ? 'Ajuste habitual' : 'Default setting'}>
            <Input
              value={form.defaultGrindSettingRaw}
              onChange={(e) => setForm({ ...form, defaultGrindSettingRaw: e.target.value })}
              placeholder="Ej. 22 clicks"
            />
          </Field>

          <Field label={language === 'es' ? 'Agua habitual' : 'Default water source'}>
            <Input
              value={form.defaultWaterSource}
              onChange={(e) => setForm({ ...form, defaultWaterSource: e.target.value })}
              placeholder="Ej. Filtrada, Bezoya"
            />
          </Field>

          <label className="flex items-center gap-2 text-sm font-bold sm:col-span-2 cursor-pointer">
            <input
              type="checkbox"
              className="rounded border-espresso/15 text-accent focus:ring-accent"
              checked={form.isDefaultForMethod}
              onChange={(e) => setForm({ ...form, isDefaultForMethod: e.target.checked })}
            />
            <span>
              {language === 'es'
                ? 'Predeterminada para este método'
                : 'Default for this method'}
            </span>
          </label>

          <div className="flex gap-3 sm:col-span-2">
            <Button onClick={() => void save()} disabled={workingId === 'save'}>
              {workingId === 'save'
                ? language === 'es'
                  ? 'Guardando…'
                  : 'Saving…'
                : language === 'es'
                  ? 'Guardar configuración'
                  : 'Save setup'}
            </Button>
            <Button variant="outline" onClick={closeForm} disabled={workingId === 'save'}>
              {language === 'es' ? 'Cancelar' : 'Cancel'}
            </Button>
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {setups.map((item) => {
          const linkedCount = [
            item.brewerEquipmentId,
            item.grinderEquipmentId,
            item.scaleEquipmentId,
            item.kettleEquipmentId,
            item.filterEquipmentId,
          ].filter(Boolean).length
          const deleting = workingId === `delete-${item.id}`

          return (
            <Card className="p-5 relative" key={item.id}>
              {item.isDefaultForMethod && (
                <span className="absolute top-4 right-4 text-xxs px-2 py-0.5 rounded-full bg-leaf/20 text-leaf font-extrabold uppercase tracking-wide">
                  {language === 'es' ? 'Predeterminada' : 'Default'}
                </span>
              )}

              <p className="text-xs font-extrabold uppercase tracking-[.15em] text-leaf">
                {item.method}
              </p>
              <h2 className="mt-2 text-xl font-extrabold">{item.name}</h2>

              <div className="mt-3 space-y-1 text-xs text-soft">
                <p className="font-semibold">
                  {language === 'es'
                    ? `${linkedCount} equipos vinculados:`
                    : `${linkedCount} gears linked:`}
                </p>
                <ul className="list-disc pl-4 mt-1 space-y-0.5">
                  {item.brewerEquipmentId && <li>{getEquipmentName(item.brewerEquipmentId)}</li>}
                  {item.grinderEquipmentId && <li>{getEquipmentName(item.grinderEquipmentId)}</li>}
                  {item.scaleEquipmentId && <li>{getEquipmentName(item.scaleEquipmentId)}</li>}
                  {item.kettleEquipmentId && <li>{getEquipmentName(item.kettleEquipmentId)}</li>}
                  {item.filterEquipmentId && <li>{getEquipmentName(item.filterEquipmentId)}</li>}
                </ul>

                {item.defaultGrindSettingRaw && (
                  <p className="mt-2 pt-2 border-t border-espresso/5">
                    <strong>{language === 'es' ? 'Molienda:' : 'Grind:'}</strong> {item.defaultGrindSettingRaw}
                  </p>
                )}
                {item.defaultWaterSource && (
                  <p>
                    <strong>{language === 'es' ? 'Agua:' : 'Water:'}</strong> {item.defaultWaterSource}
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-espresso/10 pt-4 dark:border-white/10">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(item)}
                  disabled={deleting}
                  aria-label={language === 'es' ? `Editar ${item.name}` : `Edit ${item.name}`}
                >
                  <Pencil size={15} /> {language === 'es' ? 'Editar' : 'Edit'}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => void remove(item)}
                  disabled={deleting}
                  aria-label={language === 'es' ? `Eliminar ${item.name}` : `Delete ${item.name}`}
                >
                  <Trash2 size={15} />{' '}
                  {deleting
                    ? language === 'es'
                      ? 'Eliminando…'
                      : 'Deleting…'
                    : language === 'es'
                      ? 'Eliminar'
                      : 'Delete'}
                </Button>
              </div>
            </Card>
          )
        })}
      </div>

      {!setups.length && !adding && (
        <Card className="p-10 text-center text-soft">
          {language === 'es'
            ? 'Crea “V60 en casa”, “AeroPress de viaje” u otra configuración real.'
            : 'Create "V60 at home", "AeroPress travel" or another setup.'}
        </Card>
      )}
    </Page>
  )
}
