import { ArrowRight, Check, Coffee, Pencil, Plus, Search, X } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '@/firebase/client'
import type { CafeLog } from '@/types'
import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { CoffeePhotoField } from '@/components/coffee/CoffeePhotoField'
import { CoffeePhotoImport, type CoffeePhotoImportState } from '@/features/coffee-photo-import/CoffeePhotoImport'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/field'
import { coffeeEditionLabel, formatRoastMonth, normalizeText } from '@/lib/utils'
import { coffeeImageDataUrlFromBlob } from '@/lib/coffee-image'
import { safePurchaseUrl } from '@/lib/validation'
import {
  createActiveBag,
  createCommunityCoffee,
  getCoffee,
  listActiveBags,
  listCoffees,
  newCommunityCoffeeId,
  type CommunityCoffeeInput,
} from '@/services/data'
import { useLanguage } from '@/lib/i18n'

const emptyCoffee: CommunityCoffeeInput = {
  name: '',
  roasterName: '',
  country: '',
  roastedInCountry: '',
  roastMonth: '',
  process: '',
  imageDataUrl: null,
  purchaseUrl: '',
  originRegion: '',
  farm: '',
  producer: '',
  lotCode: '',
  varieties: [],
  altitudeMin: null,
  altitudeMax: null,
  roasterFlavorNotes: [],
  packageWeight: null,
}

export function MyCoffeesPage() {
  const { user } = useAuth()
  const client = useQueryClient()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { language, t } = useLanguage()

  const [adding, setAdding] = useState(() => params.has('new') || params.has('coffee'))
  const [creatingNew, setCreatingNew] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedCoffeeId, setSelectedCoffeeId] = useState(params.get('coffee') || '')
  const [newCoffee, setNewCoffee] = useState(emptyCoffee)
  const [createMethod, setCreateMethod] = useState<'manual' | 'photo'>('manual')
  const [photoImport, setPhotoImport] = useState<CoffeePhotoImportState | null>(null)
  const [purchase, setPurchase] = useState({ openedAt: '', roastDate: '', initialWeightGrams: '250' })

  const { data: coffees = [], isPending: coffeesLoading } = useQuery({
    queryKey: ['coffees'],
    queryFn: listCoffees,
  })

  const { data: bags = [], isPending: bagsLoading } = useQuery({
    queryKey: ['active-bags', user?.uid, 'all'],
    queryFn: () => listActiveBags(user!.uid, true),
    enabled: !!user,
  })

  const { data: userLogs = [] } = useQuery({
    queryKey: ['user-logs', user?.uid],
    queryFn: async () => {
      if (!user) return []
      const q = query(
        collection(db, 'cafeLogs'),
        where('userId', '==', user.uid)
      )
      const snap = await getDocs(q)
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as CafeLog))
    },
    enabled: !!user,
  })

  const statusLabels = {
    unopened: language === 'es' ? 'Sin abrir' : 'Unopened',
    dialing_in: language === 'es' ? 'En uso' : 'Dialing in',
    recipe_candidate: language === 'es' ? 'Receta candidata' : 'Recipe candidate',
    recipe_found: language === 'es' ? 'Receta encontrada' : 'Recipe found',
    finished: language === 'es' ? 'Finalizado' : 'Finished',
  }

  const createMode = creatingNew || (!coffeesLoading && coffees.length === 0)
  const selectedCoffee = coffees.find((coffee) => coffee.id === selectedCoffeeId)

  const results = useMemo(() => {
    const query = normalizeText(search)
    return coffees
      .filter(
        (coffee) =>
          !query ||
          normalizeText(
            [
              coffee.name,
              coffee.roasterName,
              coffee.country,
              coffee.roastedInCountry,
              coffee.process,
              coffee.roastMonth,
              formatRoastMonth(coffee.roastMonth),
            ]
              .filter(Boolean)
              .join(' ')
          ).includes(query)
      )
      .slice(0, 8)
  }, [coffees, search])

  const newCoffeeReady = [
    newCoffee.name,
    newCoffee.roasterName,
    newCoffee.country,
    newCoffee.roastedInCountry,
    newCoffee.roastMonth,
  ].every((value) => value.trim())
  const purchaseUrlValid = !newCoffee.purchaseUrl.trim() || !!safePurchaseUrl(newCoffee.purchaseUrl)
  const photoReady = createMethod === 'manual' || !!photoImport?.extraction
  const uncertain = (field: string) => photoImport?.extraction?.uncertainFields.includes(field as never)
    ? t('coffeePhotoImport.uncertainField')
    : undefined

  const applyPhotoDraft = useCallback((draft: CommunityCoffeeInput, roastDate: string) => {
    setNewCoffee((current) => ({ ...current, ...draft, purchaseUrl: current.purchaseUrl }))
    setPurchase((current) => ({
      ...current,
      roastDate: roastDate || current.roastDate,
      initialWeightGrams: draft.packageWeight ? String(draft.packageWeight) : current.initialWeightGrams,
    }))
  }, [])

  function closeForm() {
    setAdding(false)
    setCreatingNew(false)
    setPhotoImport(null)
    setError('')
    setParams({}, { replace: true })
  }

  async function savePurchase() {
    if (!user || (createMode ? !newCoffeeReady : !selectedCoffee)) return
    setSaving(true)
    setError('')
    try {
      let coffee = selectedCoffee
      if (createMode) {
        let coffeeInput = newCoffee
        let reservedId: string | undefined
        if (createMethod === 'photo' && photoImport) {
          reservedId = newCommunityCoffeeId()
          const selectedBlob = photoImport.imageChoice === 'source'
            ? photoImport.prepared.sourceBlob
            : null
          coffeeInput = {
            ...newCoffee,
            imageDataUrl: selectedBlob ? await coffeeImageDataUrlFromBlob(selectedBlob) : null,
            sourceImagePath: null,
            productImagePath: null,
            imageVariant: photoImport.imageChoice,
          }
        }
        const coffeeId = await createCommunityCoffee(user.uid, coffeeInput, reservedId)
        coffee = (await getCoffee(coffeeId)) || undefined
        if (!coffee) throw new Error('coffee-not-found')
        await client.invalidateQueries({ queryKey: ['coffees'] })
      }
      if (!coffee) return
      const bagId = await createActiveBag(user.uid, coffee, {
        openedAt: purchase.openedAt,
        roastDate: purchase.roastDate,
        initialWeightGrams: purchase.initialWeightGrams ? Number(purchase.initialWeightGrams) : null,
      })
      await client.invalidateQueries({ queryKey: ['active-bags'] })
      if (params.get('next') === 'registrar') {
        navigate(`/registrar?bag=${bagId}${params.get('blind') === '1' ? '&blind=1' : ''}`)
        return
      }
      if (params.get('next') === 'preparar') {
        navigate(`/preparar?bag=${bagId}`)
        return
      }
      setNewCoffee(emptyCoffee)
      setPurchase({ openedAt: '', roastDate: '', initialWeightGrams: '250' })
      setSelectedCoffeeId('')
      setPhotoImport(null)
      setCreateMethod('manual')
      closeForm()
    } catch {
      setError(
        language === 'es'
          ? 'No pudimos añadir este café. Revisa los datos e inténtalo nuevamente.'
          : 'Could not add this coffee. Check details and try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Page
      eyebrow={language === 'es' ? 'Tu inventario' : 'Your inventory'}
      title={t('myCoffees.title')}
      description={t('myCoffees.desc')}
      action={
        <Button
          variant="accent"
          onClick={() => {
            setAdding(true)
            setError('')
          }}
        >
          <Plus size={16} /> {language === 'es' ? 'Añadir café' : 'Add coffee'}
        </Button>
      }
    >
      {adding && (
        <Card className="mb-8 p-5 md:p-7">
          <div className="flex items-start gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">
                {language === 'es' ? '1 · Identifica la edición' : '1 · Identify the edition'}
              </p>
              <h2 className="mt-2 font-display text-3xl text-espresso dark:text-warm">
                {language === 'es' ? '¿Qué café compraste?' : 'Which coffee did you buy?'}
              </h2>
              <p className="mt-2 text-sm leading-6 text-soft">
                {language === 'es'
                  ? 'Busca primero: si otra persona ya creó esta edición, podrás usarla de inmediato.'
                  : 'Search first: if someone already created this edition, you can use it immediately.'}
              </p>
            </div>
            <Button className="ml-auto" size="icon" variant="ghost" aria-label={language === 'es' ? 'Cerrar' : 'Close'} onClick={closeForm}>
              <X size={18} />
            </Button>
          </div>
          {!createMode ? (
            <div className="mt-6">
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-3.5 text-soft" size={18} />
                <Input
                  className="pl-11"
                  type="search"
                  aria-label={language === 'es' ? 'Buscar en el catálogo abierto' : 'Search open catalogue'}
                  placeholder={t('myCoffees.searchPlaceholder')}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <div className="mt-4 grid gap-2">
                {results.map((coffee) => (
                  <button
                    type="button"
                    aria-pressed={selectedCoffeeId === coffee.id}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                      selectedCoffeeId === coffee.id
                        ? 'border-leaf bg-leaf/10 dark:bg-leaf/20'
                        : 'border-espresso/10 dark:border-white/10 hover:border-caramel/35'
                    }`}
                    onClick={() => setSelectedCoffeeId(coffee.id)}
                    key={coffee.id}
                  >
                    <span className="min-w-0 flex-1">
                      <strong className="block text-espresso dark:text-warm">{coffeeEditionLabel(coffee)}</strong>
                      <span className="mt-1 block text-xs text-soft">
                        {language === 'es' ? 'Origen' : 'Origin'} {coffee.country} ·{' '}
                        {coffee.roastedInCountry
                          ? language === 'es'
                            ? `Tostado en ${coffee.roastedInCountry}`
                            : `Roasted in ${coffee.roastedInCountry}`
                          : language === 'es'
                          ? 'País de tostado no informado'
                          : 'Roast country not informed'}{' '}
                        · {coffee.process}
                      </span>
                    </span>
                    {selectedCoffeeId === coffee.id && <Check className="shrink-0 text-leaf" size={19} />}
                  </button>
                ))}
                {!results.length && (
                  <p className="rounded-xl border border-dashed p-5 text-sm text-soft">
                    {language === 'es'
                      ? 'No encontramos coincidencias. Puedes crear esta edición en pocos datos.'
                      : 'No matches found. You can create this edition with a few details.'}
                  </p>
                )}
              </div>
              {selectedCoffee && (!selectedCoffee.roastedInCountry || !selectedCoffee.roastMonth) && (
                <div className="mt-3 rounded-xl bg-caramel/10 p-4 text-sm text-soft">
                  <strong className="text-espresso dark:text-warm">
                    {language === 'es'
                      ? 'Esta ficha antigua no distingue país o mes de tueste.'
                      : 'This old entry does not distinguish country or roast month.'}
                  </strong>
                  <p className="mt-1">
                    {language === 'es'
                      ? 'Crea la edición mensual para que otras personas encuentren exactamente el mismo café.'
                      : 'Create the monthly edition so others can find the exact same coffee.'}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    className="mt-2 px-0 text-caramel dark:text-[#E2A677]"
                    onClick={() => {
                      setNewCoffee({
                        name: selectedCoffee.name,
                        roasterName: selectedCoffee.roasterName,
                        country: selectedCoffee.country,
                        roastedInCountry: selectedCoffee.roastedInCountry || '',
                        roastMonth: selectedCoffee.roastMonth || '',
                        process: selectedCoffee.process === 'No informado' ? '' : selectedCoffee.process,
                        purchaseUrl: selectedCoffee.purchaseUrl || '',
                        imageDataUrl: selectedCoffee.imageDataUrl || null,
                        originRegion: selectedCoffee.originRegion || '',
                        farm: selectedCoffee.farm || '',
                        producer: selectedCoffee.producer || '',
                        lotCode: selectedCoffee.lotCode || '',
                        varieties: selectedCoffee.varieties || [],
                        altitudeMin: selectedCoffee.altitudeMin || null,
                        altitudeMax: selectedCoffee.altitudeMax || null,
                        roasterFlavorNotes: selectedCoffee.roasterFlavorNotes || [],
                        packageWeight: selectedCoffee.packageWeight || null,
                      })
                      setCreatingNew(true)
                    }}
                  >
                    {language === 'es' ? 'Completar como edición mensual' : 'Complete as monthly edition'}
                  </Button>
                </div>
              )}
              <Button
                type="button"
                variant="ghost"
                className="mt-3 px-0 text-caramel dark:text-[#E2A677]"
                onClick={() => {
                  setCreatingNew(true)
                  setError('')
                }}
              >
                {language === 'es' ? 'No aparece: crear ficha nueva' : 'Not here: create new card'}
              </Button>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 rounded-2xl border border-caramel/20 bg-caramel/5 p-5 sm:grid-cols-2">
              {coffees.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  className="justify-self-start px-0 text-caramel dark:text-[#E2A677] sm:col-span-2"
                  onClick={() => setCreatingNew(false)}
                >
                  {language === 'es' ? 'Volver a buscar' : 'Search again'}
                </Button>
              )}
              <p className="text-sm leading-6 text-soft sm:col-span-2">
                {language === 'es'
                  ? 'Esta ficha quedará disponible para la comunidad. El origen y el país donde se tostó se guardan por separado.'
                  : 'This card will be shared with the community. Origin and roast country are stored separately.'}
              </p>
              <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2" role="group" aria-label={language === 'en' ? 'Coffee entry method' : 'Método para añadir café'}>
                <Button type="button" variant={createMethod === 'manual' ? 'accent' : 'outline'} onClick={() => { setCreateMethod('manual'); setPhotoImport(null) }}>
                  {language === 'en' ? 'Add manually' : language === 'brewpp' ? 'addCoffeeManually();' : 'Añadir manualmente'}
                </Button>
                <Button type="button" variant={createMethod === 'photo' ? 'accent' : 'outline'} onClick={() => { setCreateMethod('photo'); setNewCoffee(emptyCoffee) }}>
                  {t('coffeePhotoImport.addFromPhoto')}
                </Button>
              </div>
              {createMethod === 'manual' ? (
                <div className="sm:col-span-2">
                  <CoffeePhotoField
                    value={newCoffee.imageDataUrl}
                    onChange={(imageDataUrl) => setNewCoffee({ ...newCoffee, imageDataUrl })}
                  />
                </div>
              ) : user ? (
                <CoffeePhotoImport onDraft={applyPhotoDraft} onStateChange={setPhotoImport} />
              ) : null}
              <Field label={language === 'es' ? 'Nombre del café' : 'Coffee name'} hint={uncertain('coffeeName')}>
                <Input
                  autoFocus
                  value={newCoffee.name}
                  placeholder="Ej. 27"
                  onChange={(event) => setNewCoffee({ ...newCoffee, name: event.target.value })}
                />
              </Field>
              <Field label={language === 'es' ? 'Tostador' : 'Roaster'} hint={uncertain('roaster')}>
                <Input
                  value={newCoffee.roasterName}
                  placeholder="Ej. We Are Four"
                  onChange={(event) => setNewCoffee({ ...newCoffee, roasterName: event.target.value })}
                />
              </Field>
              <Field label={language === 'es' ? 'País de origen' : 'Country of origin'} hint={uncertain('country') || (language === 'es' ? 'Donde se cultivó el café' : 'Where the coffee was grown')}>
                <Input
                  value={newCoffee.country}
                  placeholder="Ej. Colombia"
                  onChange={(event) => setNewCoffee({ ...newCoffee, country: event.target.value })}
                />
              </Field>
              <Field label={language === 'es' ? 'País de tostado' : 'Roast country'} hint={language === 'es' ? 'Donde fue tostado' : 'Where it was roasted'}>
                <Input
                  value={newCoffee.roastedInCountry}
                  placeholder="Ej. Chile"
                  onChange={(event) => setNewCoffee({ ...newCoffee, roastedInCountry: event.target.value })}
                />
              </Field>
              <Field label={language === 'es' ? 'Mes de tueste' : 'Roast month'}>
                <Input
                  type="month"
                  value={newCoffee.roastMonth}
                  onChange={(event) => setNewCoffee({ ...newCoffee, roastMonth: event.target.value })}
                />
              </Field>
              <Field label={language === 'es' ? 'Proceso (opcional)' : 'Process (optional)'} hint={uncertain('process')}>
                <Input
                  value={newCoffee.process}
                  placeholder={language === 'es' ? 'Lavado, natural…' : 'Washed, natural…'}
                  onChange={(event) => setNewCoffee({ ...newCoffee, process: event.target.value })}
                />
              </Field>
              <Field label={language === 'es' ? 'Región (opcional)' : 'Region (optional)'} hint={uncertain('region')}>
                <Input value={newCoffee.originRegion} onChange={(event) => setNewCoffee({ ...newCoffee, originRegion: event.target.value })} />
              </Field>
              <Field label={language === 'es' ? 'Finca (opcional)' : 'Farm (optional)'} hint={uncertain('farm')}>
                <Input value={newCoffee.farm} onChange={(event) => setNewCoffee({ ...newCoffee, farm: event.target.value })} />
              </Field>
              <Field label={language === 'es' ? 'Productor (opcional)' : 'Producer (optional)'} hint={uncertain('producer')}>
                <Input value={newCoffee.producer} onChange={(event) => setNewCoffee({ ...newCoffee, producer: event.target.value })} />
              </Field>
              <Field label={language === 'es' ? 'Lote (opcional)' : 'Lot (optional)'} hint={uncertain('lot')}>
                <Input value={newCoffee.lotCode} onChange={(event) => setNewCoffee({ ...newCoffee, lotCode: event.target.value })} />
              </Field>
              <Field className="sm:col-span-2" label={language === 'es' ? 'Variedades, separadas por coma' : 'Varieties, separated by commas'} hint={uncertain('variety')}>
                <Input value={newCoffee.varieties.join(', ')} onChange={(event) => setNewCoffee({ ...newCoffee, varieties: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) })} />
              </Field>
              <Field label={language === 'es' ? 'Altitud mínima (m)' : 'Minimum altitude (m)'} hint={uncertain('altitudeMinM')}>
                <Input type="number" min="0" max="10000" value={newCoffee.altitudeMin ?? ''} onChange={(event) => setNewCoffee({ ...newCoffee, altitudeMin: event.target.value ? Number(event.target.value) : null })} />
              </Field>
              <Field label={language === 'es' ? 'Altitud máxima (m)' : 'Maximum altitude (m)'} hint={uncertain('altitudeMaxM')}>
                <Input type="number" min="0" max="10000" value={newCoffee.altitudeMax ?? ''} onChange={(event) => setNewCoffee({ ...newCoffee, altitudeMax: event.target.value ? Number(event.target.value) : null })} />
              </Field>
              <Field className="sm:col-span-2" label={language === 'es' ? 'Notas del tostador, separadas por coma' : 'Roaster notes, separated by commas'} hint={uncertain('tastingNotes')}>
                <Input value={newCoffee.roasterFlavorNotes.join(', ')} onChange={(event) => setNewCoffee({ ...newCoffee, roasterFlavorNotes: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) })} />
              </Field>
              <Field
                className="sm:col-span-2"
                label={language === 'es' ? 'Link donde lo compraste (opcional)' : 'Where you bought it (optional)'}
                hint={language === 'es' ? 'Será público para que otras personas también puedan encontrarlo.' : 'It will be public so other people can find it too.'}
                error={purchaseUrlValid ? undefined : language === 'es' ? 'Usa un link válido que comience con https://' : 'Use a valid link beginning with https://'}
              >
                <Input
                  type="url"
                  inputMode="url"
                  maxLength={1000}
                  placeholder="https://tienda.cl/cafe"
                  value={newCoffee.purchaseUrl}
                  onChange={(event) => setNewCoffee({ ...newCoffee, purchaseUrl: event.target.value })}
                />
              </Field>
              {newCoffeeReady && (
                <p className="rounded-xl bg-white dark:bg-[#1C1C19] p-3 text-sm font-bold text-espresso dark:text-warm sm:col-span-2 border border-espresso/5 dark:border-white/5">
                  {language === 'es' ? 'Se verá como:' : 'Will look like:'} {coffeeEditionLabel(newCoffee)}
                </p>
              )}
            </div>
          )}
          <div className="mt-7 border-t border-espresso/10 dark:border-white/10 pt-6">
            <p className="text-xs font-extrabold uppercase tracking-[.18em] text-leaf">
              {language === 'es' ? '2 · Tu compra' : '2 · Your purchase'}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Field label={language === 'es' ? 'Cantidad inicial (g)' : 'Initial amount (g)'}>
                <Input
                  type="number"
                  min="1"
                  value={purchase.initialWeightGrams}
                  onChange={(event) => setPurchase({ ...purchase, initialWeightGrams: event.target.value })}
                />
              </Field>
              <Field label={language === 'es' ? 'Fecha exacta de tueste (opcional)' : 'Roast date (optional)'}>
                <Input
                  type="date"
                  value={purchase.roastDate}
                  onChange={(event) => setPurchase({ ...purchase, roastDate: event.target.value })}
                />
              </Field>
              <Field label={language === 'es' ? 'Fecha de apertura (opcional)' : 'Opening date (optional)'}>
                <Input
                  type="date"
                  value={purchase.openedAt}
                  onChange={(event) => setPurchase({ ...purchase, openedAt: event.target.value })}
                />
              </Field>
            </div>
          </div>
          {error && (
            <p role="alert" className="mt-5 rounded-xl bg-fruit/10 p-4 text-sm text-fruit">
              {error}
            </p>
          )}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
            <Button className="sm:w-auto" variant="ghost" onClick={closeForm}>{t('common.cancel')}</Button>
            <Button
              className="w-full sm:flex-1"
              variant="accent"
              onClick={() => void savePurchase()}
              disabled={saving || (createMode ? !newCoffeeReady || !purchaseUrlValid || !photoReady : !selectedCoffee)}
            >
              {saving
                ? language === 'es'
                  ? 'Añadiendo…'
                  : 'Adding...'
                : language === 'es'
                ? createMethod === 'photo' ? t('coffeePhotoImport.saveCoffee') : 'Añadir a Mis cafés'
                : createMethod === 'photo' ? t('coffeePhotoImport.saveCoffee') : 'Add to My coffees'}
            </Button>
          </div>
        </Card>
      )}

      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-leaf">
            {language === 'es' ? 'Disponibles' : 'In stock'}
          </p>
          <h2 className="mt-1 font-display text-3xl text-espresso dark:text-warm">
            {language === 'es' ? 'Elige uno al preparar' : 'Choose one when brewing'}
          </h2>
        </div>
        <span className="text-sm text-soft">
          {bags.length} {bags.length === 1 ? (language === 'es' ? 'café' : 'coffee') : (language === 'es' ? 'cafés' : 'coffees')}
        </span>
      </div>
      {bagsLoading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-espresso/5 dark:bg-white/5" />
      ) : bags.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {bags.map((bag) => {
            const coffee = coffees.find((item) => item.id === bag.coffeeId)
            return (
              <Card className="p-5" key={bag.id}>
                <div className="flex items-start gap-3">
                  {coffee?.imageDataUrl ? (
                    <img src={coffee.imageDataUrl} alt="" loading="lazy" decoding="async" width="56" height="56" className={`h-14 w-14 shrink-0 rounded-xl bg-mint/45 ${coffee.imageVariant === 'processed' ? 'object-contain p-1' : 'object-cover'}`} />
                  ) : (
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-caramel/10 text-caramel">
                      <Coffee size={20} />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-caramel">
                      {statusLabels[bag.status] || bag.status}
                    </p>
                    <h3 className="mt-1 text-lg font-extrabold text-espresso dark:text-warm">
                      {coffeeEditionLabel({
                        name: bag.coffeeName,
                        roasterName: bag.roasterName,
                        roastMonth: bag.roastMonth,
                      })}
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-soft">
                      {language === 'es' ? 'Origen' : 'Origin'} {bag.country}
                      {bag.roastedInCountry
                        ? language === 'es'
                          ? ` · Tostado en ${bag.roastedInCountry}`
                          : ` · Roasted in ${bag.roastedInCountry}`
                        : ''}{' '}
                      · {bag.process}
                    </p>
                    {(() => {
                      const bagLogs = userLogs.filter((log) => log.activeBagId === bag.id)
                      if (bagLogs.length === 0) return null

                      const ratedCoffeeLogs = bagLogs.filter((log) => typeof log.coffeeRating === 'number' && log.coffeeRating !== null)
                      const coffeeRating = ratedCoffeeLogs.length
                        ? Number((ratedCoffeeLogs.reduce((acc, curr) => acc + (curr.coffeeRating ?? 0), 0) / ratedCoffeeLogs.length).toFixed(1))
                        : null

                      const bestCupLog = bagLogs.reduce<CafeLog | null>((best, curr) => {
                        if (!best) return curr
                        return curr.overallRating > best.overallRating ? curr : best
                      }, null)

                      const ratedRecipeLogs = bagLogs.filter((log) => typeof log.recipeRating === 'number' && log.recipeRating !== null)
                      const recipeRating = ratedRecipeLogs.length
                        ? Number((ratedRecipeLogs.reduce((acc, curr) => acc + (curr.recipeRating ?? 0), 0) / ratedRecipeLogs.length).toFixed(1))
                        : null

                      return (
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 rounded-xl bg-espresso/5 dark:bg-warm/5 p-3 text-[11px] animate-fade-in">
                          <div>
                            <span className="text-soft mr-1">{language === 'es' ? 'Café:' : 'Coffee:'}</span>
                            <strong className="text-espresso dark:text-warm">
                              {coffeeRating !== null ? `${coffeeRating} ★` : '—'}
                            </strong>
                          </div>
                          <div>
                            <span className="text-soft mr-1">{language === 'es' ? 'Receta:' : 'Recipe:'}</span>
                            <strong className="text-espresso dark:text-warm">
                              {recipeRating !== null ? `${recipeRating} ★` : '—'}
                            </strong>
                          </div>
                          <div>
                            <span className="text-soft mr-1">{language === 'es' ? 'Mejor taza:' : 'Best cup:'}</span>
                            <strong className="text-espresso dark:text-warm">
                              {bestCupLog ? `${bestCupLog.overallRating.toFixed(1)} ★` : '—'}
                            </strong>
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                  <strong className="ml-auto shrink-0 text-sm text-espresso dark:text-warm">{bag.remainingWeightGrams ?? '—'} g</strong>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {bag.status !== 'finished' && (
                    <Link className={buttonVariants({ variant: 'accent', size: 'sm' })} to={`/preparar?bag=${bag.id}`}>
                      {language === 'es' ? 'Preparar una taza' : 'Brew a cup'} <ArrowRight size={15} />
                    </Link>
                  )}
                  <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} to={`/bolsas/${bag.id}`}>
                    {language === 'es' ? 'Ver evolución' : 'View progression'}
                  </Link>
                  {coffee && coffee.createdByUid === user?.uid && (
                    <Link
                      className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                      to={`/cafes/${coffee.id}/editar`}
                    >
                      <Pencil size={14} /> {language === 'es' ? 'Editar ficha' : 'Edit entry'}
                    </Link>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card className="border-dashed p-10 text-center">
          <Coffee className="mx-auto text-caramel" />
          <h2 className="mt-4 font-display text-3xl text-espresso dark:text-warm">{t('myCoffees.emptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-soft">
            {t('myCoffees.emptyDesc')}
          </p>
          <Button className="mt-5" onClick={() => setAdding(true)}>
            {t('myCoffees.addFirstBtn')}
          </Button>
        </Card>
      )}
    </Page>
  )
}
