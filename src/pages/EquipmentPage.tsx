import { Pencil, Plus, Settings2, Trash2, X, Search, RotateCcw } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input, Textarea } from '@/components/ui/field'
import { deleteUserEquipment, listUserEquipment, saveUserEquipment } from '@/features/recipes/repository'
import type { EquipmentType, UserEquipment } from '@/types'
import { useLanguage } from '@/lib/i18n'
import { ALL_GRINDERS, type GrinderCatalogItem } from '@/data/grinderCatalog'
import { matchGrinder } from '@/data/searchUtils'

const types: Record<EquipmentType, string> = {
  grinder: 'Molino',
  dripper: 'Dripper',
  espresso_machine: 'Máquina espresso',
  scale: 'Balanza',
  kettle: 'Hervidor',
  filter: 'Filtro',
  vessel: 'Recipiente',
  refractometer: 'Refractómetro',
  thermometer: 'Termómetro',
  aeropress: 'AeroPress',
  french_press: 'Prensa francesa',
  other: 'Otro',
}

const emptyForm = {
  type: 'grinder' as EquipmentType,
  brand: '',
  model: '',
  nickname: '',
  grindAdjustmentSystem: '',
  grindUnit: '',
  zeroReference: '',
  calibrationNotes: '',
  modifications: '',

  // Grinder catalog extensions
  catalogGrinderId: '',
  isCustom: false,
  isPrimary: false,
  defaultSetting: '',
  defaultForMethods: [] as string[],

  // Configurator inputs
  clicks: '',
  macro: '',
  micro: '',
  namedStep: '',
  dial: '',
  doseTime: '',
  doseWeight: '',
  rpm: '',
  gear: '',
  burrSet: '',
  redClix: false,
}

const BREW_METHODS = [
  { id: 'v60', label: 'V60' },
  { id: 'aeropress', label: 'AeroPress' },
  { id: 'espresso', label: 'Espresso' },
  { id: 'french_press', label: 'Prensa Francesa' },
  { id: 'chemex', label: 'Chemex' },
  { id: 'kalita_wave', label: 'Kalita Wave' },
  { id: 'origami', label: 'Origami' },
  { id: 'orea', label: 'Orea' },
  { id: 'hario_switch', label: 'Hario Switch' },
  { id: 'clever_dripper', label: 'Clever Dripper' },
]

export function EquipmentPage() {
  const { user } = useAuth()
  const client = useQueryClient()
  const { language, t } = useLanguage()
  const formRef = useRef<HTMLDivElement>(null)

  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [workingId, setWorkingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Catalog browser states
  const [catalogDriveType, setCatalogDriveType] = useState<'all' | 'manual' | 'electric'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBrand, setSelectedBrand] = useState('')
  const [selectedTier, setSelectedTier] = useState('')
  const [selectedUse, setSelectedUse] = useState('')
  const [isCustomGrinderSelection, setIsCustomGrinderSelection] = useState(false)
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<GrinderCatalogItem | null>(null)

  const { data: items = [] } = useQuery({
    queryKey: ['user-equipment', user?.uid],
    queryFn: () => listUserEquipment(user!.uid),
    enabled: !!user,
  })

  const formOpen = adding || editingId !== null

  // Extract unique brands for filters
  const uniqueBrands = useMemo(() => {
    const brandsSet = new Set<string>()
    ALL_GRINDERS.forEach(g => brandsSet.add(g.brand))
    return Array.from(brandsSet).sort()
  }, [])

  // Filtered catalog items
  const filteredCatalog = useMemo(() => {
    return ALL_GRINDERS.filter((item) => {
      // Filter by manual/electric
      if (catalogDriveType !== 'all' && item.driveType !== catalogDriveType) return false
      // Filter by search query
      if (searchQuery && !matchGrinder(searchQuery, item)) return false
      // Filter by brand
      if (selectedBrand && item.brand !== selectedBrand) return false
      // Filter by tier
      if (selectedTier && item.tier !== selectedTier) return false
      // Filter by primary use
      if (selectedUse && !item.supportedUses.includes(selectedUse)) return false
      return true
    })
  }, [catalogDriveType, searchQuery, selectedBrand, selectedTier, selectedUse])

  function showForm() {
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function add() {
    if (adding && editingId === null) {
      closeForm()
      return
    }
    setAdding(true)
    setEditingId(null)
    setForm(emptyForm)
    setSelectedCatalogItem(null)
    setIsCustomGrinderSelection(false)
    setError('')
    setMessage('')
    showForm()
  }

  function edit(item: UserEquipment) {
    setAdding(false)
    setEditingId(item.id)
    setWorkingId(null)
    setError('')
    setMessage('')

    let catalogItem: GrinderCatalogItem | null = null
    if (item.catalogGrinderId) {
      catalogItem = ALL_GRINDERS.find(g => g.id === item.catalogGrinderId) || null
    }

    setSelectedCatalogItem(catalogItem)
    setIsCustomGrinderSelection(item.isCustom ?? false)

    setForm({
      type: item.type ?? 'other',
      brand: item.brand ?? '',
      model: item.model ?? '',
      nickname: item.nickname ?? '',
      grindAdjustmentSystem: item.grindAdjustmentSystem ?? '',
      grindUnit: item.grindUnit ?? '',
      zeroReference: item.zeroReference ?? '',
      calibrationNotes: item.calibrationNotes ?? '',
      modifications: item.modifications ?? '',
      catalogGrinderId: item.catalogGrinderId ?? '',
      isCustom: item.isCustom ?? false,
      isPrimary: item.isPrimary ?? false,
      defaultSetting: item.defaultSetting ?? '',
      defaultForMethods: item.defaultForMethods ?? [],
      clicks: item.grinderMetadata?.redClix ? String(Number(item.defaultSetting?.match(/^(\d+)/)?.[1] || 0) / 2) : (item.defaultSetting?.match(/^(\d+)\s+clicks/)?.[1] || ''),
      macro: item.defaultSetting?.match(/^([A-Za-z0-9]+)(?=[A-Za-z])/)?.[1] || (item.defaultSetting?.match(/^(\d+)([A-Za-z]?)/)?.[1] || ''),
      micro: item.defaultSetting?.match(/[A-Za-z]$/)?.[0] || '',
      namedStep: item.defaultSetting?.split(' · ')[0] || '',
      dial: item.defaultSetting?.match(/Dial\s+([\d.]+)/)?.[1] || '',
      doseTime: item.defaultSetting?.match(/([\d.]+)\s+seconds/)?.[1] || '',
      doseWeight: item.defaultSetting?.match(/([\d.]+)\s+g/)?.[1] || '',
      rpm: String(item.grinderMetadata?.rpm || ''),
      gear: String(item.grinderMetadata?.gear || ''),
      burrSet: item.grinderMetadata?.burrSet || '',
      redClix: item.grinderMetadata?.redClix ?? false,
    })
    showForm()
  }

  function closeForm() {
    setAdding(false)
    setEditingId(null)
    setWorkingId(null)
    setForm(emptyForm)
    setSelectedCatalogItem(null)
    setIsCustomGrinderSelection(false)
    setError('')
  }

  function formatSetting(formData: typeof form, catalogItem: GrinderCatalogItem | null) {
    if (!catalogItem || formData.isCustom) {
      return formData.defaultSetting || '';
    }
    const parts: string[] = []
    const schema = catalogItem.settingSchema

    if (schema.grindInput === 'clicks') {
      if (formData.clicks) {
        const finalClicks = formData.redClix ? Number(formData.clicks) * 2 : Number(formData.clicks)
        parts.push(`${finalClicks} clicks`)
      }
    } else if (schema.grindInput === 'macro_micro') {
      if (formData.macro && formData.micro) {
        parts.push(`${formData.macro}${formData.micro}`)
      } else if (formData.macro) {
        parts.push(formData.macro)
      }
    } else if (schema.grindInput === 'named_steps') {
      if (formData.namedStep) {
        parts.push(formData.namedStep)
      }
    } else {
      // numeric_dial or stepless_dial
      if (formData.dial) {
        parts.push(`Dial ${formData.dial}`)
      }
    }

    if (schema.doseControl === 'timer_seconds' && formData.doseTime) {
      parts.push(`${formData.doseTime} seconds`)
    } else if (schema.doseControl === 'weight_grams' && formData.doseWeight) {
      parts.push(`${formData.doseWeight} g`)
    }

    if (schema.supportsRpm && formData.rpm) {
      parts.push(`${formData.rpm} RPM`)
    }

    if (schema.supportsGear && formData.gear) {
      parts.push(`Gear ${formData.gear}`)
    }

    if (formData.burrSet) {
      parts.push(formData.burrSet)
    }

    return parts.join(' · ')
  }

  async function save() {
    if (!user) return
    const isGrinder = form.type === 'grinder'
    const isCatalog = isGrinder && selectedCatalogItem && !isCustomGrinderSelection

    let finalBrand = form.brand.trim()
    let finalModel = form.model.trim()

    if (isCatalog && selectedCatalogItem) {
      finalBrand = selectedCatalogItem.brand
      finalModel = selectedCatalogItem.model
    }

    if (!finalBrand || !finalModel) {
      setError('Indica marca y modelo para guardar el equipo.')
      return
    }

    setWorkingId('save')
    setError('')

    const finalSetting = formatSetting(form, selectedCatalogItem)

    // Build metadata payload
    const grinderMetadata = isGrinder ? {
      ...(form.rpm ? { rpm: Number(form.rpm) } : {}),
      ...(form.gear ? { gear: Number(form.gear) } : {}),
      ...(form.burrSet ? { burrSet: form.burrSet } : {}),
      ...(form.redClix ? { redClix: form.redClix } : {}),
    } : undefined

    try {
      await saveUserEquipment({
        ...(editingId ? { id: editingId } : {}),
        userId: user.uid,
        type: form.type,
        brand: finalBrand,
        model: finalModel,
        nickname: form.nickname.trim(),
        grindAdjustmentSystem: isCatalog ? selectedCatalogItem.adjustmentType : form.grindAdjustmentSystem.trim(),
        grindUnit: isCatalog ? selectedCatalogItem.settingSchema.grindInput : form.grindUnit.trim(),
        zeroReference: form.zeroReference.trim(),
        calibrationNotes: form.calibrationNotes.trim(),
        modifications: form.modifications.trim(),
        isPublic: false,
        isDefault: form.isPrimary || items.every((item) => item.type !== form.type),
        schemaVersion: 1,

        // Extended attributes
        catalogGrinderId: isCatalog ? selectedCatalogItem.id : undefined,
        isCustom: !isCatalog,
        isPrimary: form.isPrimary,
        defaultSetting: finalSetting,
        defaultForMethods: form.defaultForMethods,
        grinderMetadata,
      })

      // If marked as primary, unmark others of the same type
      if (form.isPrimary) {
        const others = items.filter(item => item.id !== editingId && item.type === form.type && item.isPrimary)
        for (const other of others) {
          await saveUserEquipment({
            ...other,
            isPrimary: false,
            isDefault: false,
          })
        }
      }

      await client.invalidateQueries({ queryKey: ['user-equipment'] })
      setMessage(editingId ? 'Equipo actualizado.' : 'Equipo agregado.')
      closeForm()
    } catch {
      setError('No pudimos guardar el equipo. Inténtalo nuevamente.')
      setWorkingId(null)
    }
  }

  async function remove(item: UserEquipment) {
    if (!user) return
    const name = item.nickname || `${item.brand ?? ''} ${item.model ?? ''}`.trim() || 'este equipo'
    if (
      !window.confirm(
        `¿Eliminar “${name}”? También se quitará de tus configuraciones de preparación. Esta acción no se puede deshacer.`,
      )
    )
      return
    setWorkingId(`delete-${item.id}`)
    setError('')
    setMessage('')
    try {
      const result = await deleteUserEquipment(user.uid, item.id)
      await Promise.all([
        client.invalidateQueries({ queryKey: ['user-equipment'] }),
        client.invalidateQueries({ queryKey: ['brew-setups'] }),
      ])
      if (editingId === item.id) closeForm()
      setMessage(
        result.updatedSetupCount
          ? `Equipo eliminado y retirado de ${result.updatedSetupCount} configuración${result.updatedSetupCount === 1 ? '' : 'es'}.`
          : 'Equipo eliminado.',
      )
    } catch {
      setError('No pudimos eliminar el equipo. Inténtalo nuevamente.')
    } finally {
      setWorkingId(null)
    }
  }

  function handleMethodToggle(methodId: string) {
    const current = form.defaultForMethods
    const next = current.includes(methodId)
      ? current.filter(m => m !== methodId)
      : [...current, methodId]
    setForm({ ...form, defaultForMethods: next })
  }

  const catalogTranslation = (key: string) => {
    return t(`equipmentGrinder.${key}`) || key
  }

  return (
    <Page
      eyebrow="brew.it.again()"
      title="Mi equipo"
      description="Guarda el contexto real de cada preparación. Puedes editar o eliminar cualquier equipo propio."
      action={
        <div className="flex gap-2">
          <Link className={buttonVariants({ variant: 'outline' })} to="/mi-cafelog/configuraciones">
            <Settings2 size={16} /> Configuraciones
          </Link>
          <Button variant="accent" onClick={add}>
            {formOpen && editingId === null ? <X size={16} /> : <Plus size={16} />}
            {formOpen && editingId === null ? 'Cerrar' : 'Equipo'}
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

      {formOpen && (
        <div ref={formRef} className="scroll-mt-24">
          <Card className="mb-6 grid gap-4 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2 flex items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold">{editingId ? 'Editar equipo' : 'Agregar equipo'}</h2>
              <Button variant="ghost" size="sm" onClick={closeForm} aria-label="Cerrar formulario de equipo">
                <X size={16} /> Cerrar
              </Button>
            </div>

            <Field label="Tipo">
              <select
                className="min-h-11 w-full rounded-xl border border-espresso/15 bg-white px-4 dark:border-white/10 dark:bg-white/5 text-espresso dark:text-warm"
                value={form.type}
                onChange={(event) => {
                  const newType = event.target.value as EquipmentType
                  setForm({ ...form, type: newType, isCustom: newType !== 'grinder' })
                  setSelectedCatalogItem(null)
                  setIsCustomGrinderSelection(newType !== 'grinder')
                }}
              >
                {Object.entries(types).map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>

            {form.type === 'grinder' && !selectedCatalogItem && !isCustomGrinderSelection && (
              <div className="sm:col-span-2 bg-cream/30 dark:bg-white/5 p-4 rounded-2xl border border-espresso/10 dark:border-white/10">
                <p className="font-extrabold text-sm mb-3">
                  {language === 'es' ? 'Seleccionar origen del molino' : 'Select grinder source'}
                </p>
                <div className="grid grid-cols-3 gap-2 mb-4">
                  <Button
                    variant={catalogDriveType === 'manual' ? 'accent' : 'outline'}
                    onClick={() => { setCatalogDriveType('manual'); setIsCustomGrinderSelection(false); }}
                  >
                    {catalogTranslation('manual')}
                  </Button>
                  <Button
                    variant={catalogDriveType === 'electric' ? 'accent' : 'outline'}
                    onClick={() => { setCatalogDriveType('electric'); setIsCustomGrinderSelection(false); }}
                  >
                    {catalogTranslation('electric')}
                  </Button>
                  <Button
                    variant={isCustomGrinderSelection ? 'accent' : 'outline'}
                    onClick={() => { setIsCustomGrinderSelection(true); }}
                  >
                    {catalogTranslation('custom')}
                  </Button>
                </div>

                {!isCustomGrinderSelection && (
                  <div className="space-y-3">
                    {/* Search & Filters */}
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <span className="absolute inset-y-0 left-3 grid place-items-center text-soft">
                          <Search size={16} />
                        </span>
                        <Input
                          className="pl-9"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={catalogTranslation('searchPlaceholder')}
                          aria-label={catalogTranslation('searchPlaceholder')}
                        />
                      </div>
                      {(searchQuery || selectedBrand || selectedTier || selectedUse) && (
                        <Button
                          variant="ghost"
                          onClick={() => {
                            setSearchQuery('')
                            setSelectedBrand('')
                            setSelectedTier('')
                            setSelectedUse('')
                          }}
                          title={catalogTranslation('clearFilters')}
                        >
                          <RotateCcw size={16} />
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <select
                        className="min-h-9 rounded-xl border border-espresso/15 bg-white px-2 dark:border-white/10 dark:bg-white/5 text-espresso dark:text-warm"
                        value={selectedBrand}
                        onChange={(e) => setSelectedBrand(e.target.value)}
                      >
                        <option value="">{language === 'es' ? 'Marca (Todas)' : 'Brand (All)'}</option>
                        {uniqueBrands.map(b => <option key={b} value={b}>{b}</option>)}
                      </select>

                      <select
                        className="min-h-9 rounded-xl border border-espresso/15 bg-white px-2 dark:border-white/10 dark:bg-white/5 text-espresso dark:text-warm"
                        value={selectedTier}
                        onChange={(e) => setSelectedTier(e.target.value)}
                      >
                        <option value="">{language === 'es' ? 'Gama (Todas)' : 'Tier (All)'}</option>
                        <option value="entry">{catalogTranslation('tier_entry')}</option>
                        <option value="mid">{catalogTranslation('tier_mid')}</option>
                        <option value="upper_mid">{catalogTranslation('tier_upper_mid')}</option>
                        <option value="premium">{catalogTranslation('tier_premium')}</option>
                        <option value="endgame">{catalogTranslation('tier_endgame')}</option>
                      </select>

                      <select
                        className="min-h-9 rounded-xl border border-espresso/15 bg-white px-2 dark:border-white/10 dark:bg-white/5 text-espresso dark:text-warm"
                        value={selectedUse}
                        onChange={(e) => setSelectedUse(e.target.value)}
                      >
                        <option value="">{language === 'es' ? 'Uso (Todos)' : 'Use (All)'}</option>
                        <option value="filter">{language === 'es' ? 'Filtro' : 'Filter'}</option>
                        <option value="espresso">Espresso</option>
                        <option value="immersion">{language === 'es' ? 'Inmersión' : 'Immersion'}</option>
                        <option value="all_round">{language === 'es' ? 'Todo propósito' : 'All-purpose'}</option>
                      </select>
                    </div>

                    {/* Catalog Results Grid */}
                    <div className="grid gap-2 max-h-60 overflow-y-auto mt-2 pr-1 border border-espresso/10 dark:border-white/10 rounded-xl p-2 bg-white dark:bg-black/20">
                      {filteredCatalog.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="flex flex-col text-left p-3 rounded-xl border border-espresso/5 bg-cream/10 hover:bg-caramel/10 dark:bg-white/5 dark:hover:bg-white/10 transition-colors w-full focus:ring-2 focus:ring-accent"
                          onClick={() => {
                            setSelectedCatalogItem(item)
                            setForm({
                              ...form,
                              brand: item.brand,
                              model: item.model,
                              grindAdjustmentSystem: item.adjustmentType,
                              grindUnit: item.settingSchema.grindInput,
                              burrSet: item.id === 'manual-comandante-c40-mk4' ? '' : (item.burr.geometry === 'flat' ? 'Core' : ''),
                            })
                          }}
                        >
                          <div className="flex justify-between items-center w-full">
                            <span className="font-extrabold text-sm text-espresso dark:text-warm">{item.brand} {item.model}</span>
                            <span className="text-xxs px-2 py-0.5 rounded-full bg-espresso/10 dark:bg-white/10 font-bold uppercase tracking-wider">
                              {catalogTranslation(item.tier)}
                            </span>
                          </div>
                          <div className="text-xxs text-soft mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
                            <span>{item.driveType === 'manual' ? 'Manual' : 'Eléctrico'}</span>
                            <span>·</span>
                            <span>{item.adjustmentType}</span>
                            <span>·</span>
                            <span>{item.burr.geometry} {item.burr.sizeMm ? `${item.burr.sizeMm}mm` : ''}</span>
                          </div>
                        </button>
                      ))}
                      {filteredCatalog.length === 0 && (
                        <p className="text-center text-xs text-soft py-4">{catalogTranslation('noResults')}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Configurator Form for Grinder */}
            {form.type === 'grinder' && (selectedCatalogItem || isCustomGrinderSelection) && (
              <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2 bg-cream/10 dark:bg-white/5 p-4 rounded-2xl border border-espresso/10 dark:border-white/10">
                <div className="sm:col-span-2 flex justify-between items-center border-b border-espresso/10 dark:border-white/10 pb-2">
                  <div>
                    <span className="text-xs uppercase tracking-wider text-leaf font-bold">
                      {isCustomGrinderSelection ? catalogTranslation('custom') : `${selectedCatalogItem?.brand} · ${catalogTranslation(selectedCatalogItem?.tier || '')}`}
                    </span>
                    <h3 className="text-lg font-bold">
                      {isCustomGrinderSelection ? 'Molino personalizado' : selectedCatalogItem?.model}
                    </h3>
                  </div>
                  {!editingId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedCatalogItem(null)
                        setIsCustomGrinderSelection(false)
                      }}
                    >
                      {language === 'es' ? 'Cambiar molino' : 'Change grinder'}
                    </Button>
                  )}
                </div>

                {isCustomGrinderSelection && (
                  <>
                    <Field label="Marca">
                      <Input
                        value={form.brand}
                        onChange={(event) => setForm({ ...form, brand: event.target.value })}
                        placeholder="Ej. Comandante, Baratza..."
                      />
                    </Field>
                    <Field label="Modelo">
                      <Input
                        value={form.model}
                        onChange={(event) => setForm({ ...form, model: event.target.value })}
                        placeholder="Ej. C40, Encore..."
                      />
                    </Field>
                    <Field label="Sistema de ajuste">
                      <Input
                        value={form.grindAdjustmentSystem}
                        onChange={(event) => setForm({ ...form, grindAdjustmentSystem: event.target.value })}
                        placeholder="Clicks, pasos, micras…"
                      />
                    </Field>
                    <Field label="Unidad o valor de molienda habitual">
                      <Input
                        value={form.defaultSetting}
                        onChange={(event) => setForm({ ...form, defaultSetting: event.target.value })}
                        placeholder="Ej. 22 clics, Dial 6.5"
                      />
                    </Field>
                  </>
                )}

                {!isCustomGrinderSelection && selectedCatalogItem && (
                  <>
                    {/* Render input dynamic based on adjustment schema */}
                    {selectedCatalogItem.settingSchema.grindInput === 'clicks' && (
                      <Field
                        label={catalogTranslation('clicks')}
                        hint={selectedCatalogItem.settingSchema.example}
                      >
                        <div className="flex gap-2 items-center">
                          <Input
                            type="number"
                            value={form.clicks}
                            onChange={(e) => setForm({ ...form, clicks: e.target.value })}
                            placeholder="22"
                          />
                          {selectedCatalogItem.id === 'manual-comandante-c40-mk4' && (
                            <label className="flex items-center gap-1.5 text-xs font-bold shrink-0 cursor-pointer">
                              <input
                                type="checkbox"
                                className="rounded border-espresso/15 text-accent focus:ring-accent"
                                checked={form.redClix}
                                onChange={(e) => setForm({ ...form, redClix: e.target.checked })}
                              />
                              <span>Red Clix</span>
                            </label>
                          )}
                        </div>
                      </Field>
                    )}

                    {selectedCatalogItem.settingSchema.grindInput === 'macro_micro' && (
                      <div className="grid grid-cols-2 gap-2 sm:col-span-1">
                        <Field label={catalogTranslation('macro')}>
                          <Input
                            value={form.macro}
                            onChange={(e) => setForm({ ...form, macro: e.target.value })}
                            placeholder="13"
                          />
                        </Field>
                        <Field label={catalogTranslation('micro')}>
                          <Input
                            value={form.micro}
                            onChange={(e) => setForm({ ...form, micro: e.target.value })}
                            placeholder="E"
                          />
                        </Field>
                      </div>
                    )}

                    {selectedCatalogItem.settingSchema.grindInput === 'named_steps' && (
                      <Field
                        label={catalogTranslation('adjustmentType')}
                        hint={selectedCatalogItem.settingSchema.example}
                      >
                        <Input
                          value={form.namedStep}
                          onChange={(e) => setForm({ ...form, namedStep: e.target.value })}
                          placeholder="AeroPress"
                        />
                      </Field>
                    )}

                    {(selectedCatalogItem.settingSchema.grindInput === 'numeric_dial' ||
                      selectedCatalogItem.settingSchema.grindInput === 'stepless_dial') && (
                      <Field
                        label={catalogTranslation('dial')}
                        hint={selectedCatalogItem.settingSchema.example}
                      >
                        <Input
                          value={form.dial}
                          onChange={(e) => setForm({ ...form, dial: e.target.value })}
                          placeholder="1.5"
                        />
                      </Field>
                    )}

                    {/* Dose controls */}
                    {selectedCatalogItem.settingSchema.doseControl === 'timer_seconds' && (
                      <Field label={catalogTranslation('doseTime')}>
                        <Input
                          type="number"
                          step="0.1"
                          value={form.doseTime}
                          onChange={(e) => setForm({ ...form, doseTime: e.target.value })}
                          placeholder="8.4"
                        />
                      </Field>
                    )}

                    {selectedCatalogItem.settingSchema.doseControl === 'weight_grams' && (
                      <Field label={catalogTranslation('doseWeight')}>
                        <Input
                          type="number"
                          step="0.1"
                          value={form.doseWeight}
                          onChange={(e) => setForm({ ...form, doseWeight: e.target.value })}
                          placeholder="18.0"
                        />
                      </Field>
                    )}

                    {/* Supports RPM */}
                    {selectedCatalogItem.settingSchema.supportsRpm && (
                      <Field label={catalogTranslation('rpm')}>
                        <Input
                          type="number"
                          value={form.rpm}
                          onChange={(e) => setForm({ ...form, rpm: e.target.value })}
                          placeholder="900"
                        />
                      </Field>
                    )}

                    {/* Supports Gear */}
                    {selectedCatalogItem.settingSchema.supportsGear && (
                      <Field label={catalogTranslation('gear')}>
                        <select
                          className="min-h-11 w-full rounded-xl border border-espresso/15 bg-white px-4 dark:border-white/10 dark:bg-white/5 text-espresso dark:text-warm"
                          value={form.gear}
                          onChange={(e) => setForm({ ...form, gear: e.target.value })}
                        >
                          <option value="">--</option>
                          <option value="1">Gear 1</option>
                          <option value="2">Gear 2</option>
                        </select>
                      </Field>
                    )}

                    {/* Burr set variations note support */}
                    {selectedCatalogItem.notes.some(n => n.toLowerCase().includes('burr') || n.toLowerCase().includes('ssp') || n.toLowerCase().includes('modal')) && (
                      <Field label={catalogTranslation('burrSet')}>
                        <Input
                          value={form.burrSet}
                          onChange={(e) => setForm({ ...form, burrSet: e.target.value })}
                          placeholder="Ej. SSP Red Speed, Core, Ultra, I189D..."
                        />
                      </Field>
                    )}
                  </>
                )}

                {/* Shared grinder configuration fields */}
                <Field label={catalogTranslation('zeroPoint')}>
                  <Input
                    value={form.zeroReference}
                    onChange={(event) => setForm({ ...form, zeroReference: event.target.value })}
                    placeholder="Ej. Clic 0 o contacto de muelas"
                  />
                </Field>

                <Field label={catalogTranslation('nickname')}>
                  <Input
                    value={form.nickname}
                    onChange={(event) => setForm({ ...form, nickname: event.target.value })}
                    placeholder="Ej. Mi C40 de viajes"
                  />
                </Field>

                {/* Primary selection & methods */}
                <div className="sm:col-span-2 border-t border-espresso/10 dark:border-white/10 pt-3 mt-1">
                  <label className="flex items-center gap-2 font-bold cursor-pointer mb-3">
                    <input
                      type="checkbox"
                      className="rounded border-espresso/15 text-accent focus:ring-accent"
                      checked={form.isPrimary}
                      onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
                    />
                    <span>{catalogTranslation('primaryGrinder')}</span>
                  </label>

                  <Field label={catalogTranslation('defaultMethods')}>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {BREW_METHODS.map((m) => (
                        <label key={m.id} className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            className="rounded border-espresso/15 text-accent focus:ring-accent"
                            checked={form.defaultForMethods.includes(m.id)}
                            onChange={() => handleMethodToggle(m.id)}
                          />
                          <span>{m.label}</span>
                        </label>
                      ))}
                    </div>
                  </Field>
                </div>
              </div>
            )}

            {/* Standard non-grinder fields */}
            {form.type !== 'grinder' && (
              <>
                <Field label="Apodo">
                  <Input
                    value={form.nickname}
                    onChange={(event) => setForm({ ...form, nickname: event.target.value })}
                    placeholder="Tetera de casa"
                  />
                </Field>
                <Field label="Marca">
                  <Input
                    value={form.brand}
                    onChange={(event) => setForm({ ...form, brand: event.target.value })}
                  />
                </Field>
                <Field label="Modelo">
                  <Input
                    value={form.model}
                    onChange={(event) => setForm({ ...form, model: event.target.value })}
                  />
                </Field>
              </>
            )}

            <Field className="sm:col-span-2" label={catalogTranslation('calibration')}>
              <Textarea
                value={form.calibrationNotes}
                onChange={(event) => setForm({ ...form, calibrationNotes: event.target.value })}
              />
            </Field>

            <Field className="sm:col-span-2" label="Modificaciones">
              <Textarea
                value={form.modifications}
                onChange={(event) => setForm({ ...form, modifications: event.target.value })}
              />
            </Field>

            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <Button onClick={() => void save()} disabled={workingId === 'save'}>
                {workingId === 'save' ? 'Guardando…' : editingId ? 'Guardar cambios' : 'Guardar equipo'}
              </Button>
              <Button variant="outline" onClick={closeForm} disabled={workingId === 'save'}>
                Cancelar
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Equipment Inventory Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const name =
            item.nickname || `${item.brand ?? ''} ${item.model ?? ''}`.trim() || 'Equipo sin nombre'
          const deleting = workingId === `delete-${item.id}`
          const isItemGrinder = item.type === 'grinder'

          return (
            <Card className="p-5 relative" key={item.id}>
              {isItemGrinder && item.isPrimary && (
                <span className="absolute top-4 right-4 text-xxs px-2 py-0.5 rounded-full bg-leaf/20 text-leaf font-extrabold uppercase tracking-wide">
                  {language === 'es' ? 'Principal' : 'Primary'}
                </span>
              )}

              <p className="text-xs font-extrabold uppercase tracking-[.15em] text-leaf">
                {types[item.type || 'other']}
              </p>
              <h2 className="mt-2 text-lg font-extrabold">{name}</h2>
              <p className="mt-1 text-sm text-soft">
                {item.brand} {item.model}
              </p>

              {isItemGrinder && (
                <div className="mt-3 space-y-2">
                  <div className="rounded-xl bg-cream/50 dark:bg-white/5 p-3 text-xs text-soft">
                    <p className="font-bold mb-1">{language === 'es' ? 'Configuración habitual:' : 'Default setting:'}</p>
                    <p className="font-mono text-espresso dark:text-warm text-sm">{item.defaultSetting || 'Sin ajuste'}</p>
                  </div>

                  {item.zeroReference && (
                    <p className="text-xs text-soft">
                      <strong>Cero:</strong> {item.zeroReference}
                    </p>
                  )}

                  {item.defaultForMethods && item.defaultForMethods.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {item.defaultForMethods.map(m => (
                        <span key={m} className="text-xxs px-1.5 py-0.5 rounded bg-espresso/5 text-soft uppercase font-semibold">
                          {m}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}


              <div className="mt-5 flex flex-wrap gap-2 border-t border-espresso/10 pt-4 dark:border-white/10">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => edit(item)}
                  disabled={deleting}
                  aria-label={`Editar ${name}`}
                >
                  <Pencil size={15} /> Editar
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => void remove(item)}
                  disabled={deleting}
                  aria-label={`Eliminar ${name}`}
                >
                  <Trash2 size={15} /> {deleting ? 'Eliminando…' : 'Eliminar'}
                </Button>
              </div>
            </Card>
          )
        })}
      </div>
      {!items.length && !formOpen && (
        <Card className="p-10 text-center text-soft">
          Añade tu equipo para comparar compatibilidad antes de preparar.
        </Card>
      )}
    </Page>
  )
}
