import { zodResolver } from '@hookform/resolvers/zod'
import {
  ChevronLeft,
  ChevronRight,
  Coffee as CoffeeIcon,
  EyeOff,
  FlaskConical,
  Save,
  Sparkles,
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, useMemo } from 'react'
import { useForm, useWatch, type Resolver } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input, Textarea } from '@/components/ui/field'
import { calculateRatio, coffeeEditionLabel } from '@/lib/utils'
import { cafeLogSchema } from '@/lib/validation'
import { registerDraftKey } from '@/lib/register-draft'
import { createCafeLog, getCafeLog, listActiveBags, listCoffees } from '@/services/data'
import { getBrewSession, linkBrewSessionResult } from '@/features/brewprint/services/brewSessionRepository'
import {
  createRecipeBrewResult,
  getBrewPlan,
  getBrewSetup,
  listUserEquipment,
} from '@/features/recipes/repository'
import type { CafeLog, SensoryFamily, UserEquipment } from '@/types'
import { useLanguage } from '@/lib/i18n'

type Values = z.infer<typeof cafeLogSchema>

const methods = [
  'V60',
  'AeroPress',
  'Chemex',
  'Prensa francesa',
  'Espresso',
  'Moka',
  'Kalita',
  'Clever',
  'Cold brew',
  'Otro',
]
const families: SensoryFamily[] = [
  'Frutal',
  'Cítrico',
  'Floral',
  'Chocolate',
  'Caramelo',
  'Frutos secos',
  'Especias',
  'Tropical',
  'Vinoso',
  'Fermentado',
  'Tradicional',
]
const defaults: Values = {
  coffeeId: '',
  activeBagId: null,
  blindTasting: false,
  method: 'V60',
  brewedAt: new Date().toISOString().slice(0, 10),
  coffeeDose: 0,
  waterAmount: 0,
  temperature: 0,
  brewTimeSeconds: 0,
  overallRating: 4,
  sweetness: 3,
  acidity: 3,
  body: 3,
  intensity: 3,
  fermentation: 1,
  repurchase: false,
  recipeText: '',
  personalNotes: '',
  descriptors: [],
  flavorFamilies: [],
  visibility: 'public',
  grinder: '',
  grindSetting: '',
  filterType: '',
  waterDescription: '',
  pours: '',
  agitation: '',
  aroma: 0,
  balance: 0,
  cleanliness: 0,
  texture: 0,
  aftertaste: 0,
  complexity: 0,
  uniformity: 0,
  defects: [],
  score100: null,
}

export function RegisterPage() {
  const { user, profile } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const { language } = useLanguage()

  const [step, setStep] = useState(() => (params.get('brewSession') ? 2 : 1))
  const [entryModeOverride, setEntryModeOverride] = useState<'simple' | 'advanced' | null>(null)
  const [defaultEntryMode] = useState<'simple' | 'advanced'>(() =>
    localStorage.getItem('cafelog-default-entry') === 'advanced' ? 'advanced' : 'simple',
  )
  const [serverError, setServerError] = useState('')
  const [rateRecipe, setRateRecipe] = useState(false)
  const [rateCoffee, setRateCoffee] = useState(false)
  const [recipeRating, setRecipeRating] = useState(4)
  const [coffeeRating, setCoffeeRating] = useState(4)
  const [showAdditionalDetails, setShowAdditionalDetails] = useState(false)
  const [recipeOutcome, setRecipeOutcome] = useState({
    achievedObjective: true,
    executionEase: 4,
    wouldRepeat: true,
  })

  const { data: coffees = [] } = useQuery({
    queryKey: ['coffees'],
    queryFn: listCoffees,
    staleTime: 5 * 60_000,
  })
  const { data: bags = [], isPending: bagsLoading } = useQuery({
    queryKey: ['active-bags', user?.uid],
    queryFn: () => listActiveBags(user!.uid),
    enabled: !!user,
    staleTime: 30_000,
  })

  const parentId = params.get('parent')
  const brewSessionId = params.get('brewSession')
  const experimentId = params.get('experiment')
  const experimentOption = params.get('option') === 'B' ? 'B' : params.get('option') === 'A' ? 'A' : null
  const draftKey = registerDraftKey(brewSessionId, parentId)

  const { data: parent } = useQuery({
    queryKey: ['cafe-log', parentId],
    queryFn: () => getCafeLog(parentId!),
    enabled: !!parentId,
  })
  const { data: brewSession } = useQuery({
    queryKey: ['brew-session-register', brewSessionId],
    queryFn: () => getBrewSession(brewSessionId!),
    enabled: !!brewSessionId,
  })
  const { data: brewPlan } = useQuery({
    queryKey: ['brew-plan', brewSession?.brewPlanId],
    queryFn: () => getBrewPlan(brewSession!.brewPlanId!),
    enabled: !!brewSession?.brewPlanId,
  })
  const brewSetupId = brewSession?.brewSetupId || brewPlan?.setupId
  const { data: brewSetup } = useQuery({
    queryKey: ['brew-setup', brewSetupId],
    queryFn: () => getBrewSetup(brewSetupId!),
    enabled: !!brewSetupId,
  })
  const { data: equipment = [] } = useQuery({
    queryKey: ['user-equipment', user?.uid],
    queryFn: () => listUserEquipment(user!.uid),
    enabled: !!user,
  })

  const entryMode = entryModeOverride ?? (brewSession ? 'simple' : parent ? 'advanced' : defaultEntryMode)
  const [saved] = useState<Partial<Values>>(() => {
    try {
      return JSON.parse(localStorage.getItem(draftKey) || '{}') as Partial<Values>
    } catch {
      return {}
    }
  })

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(cafeLogSchema) as Resolver<Values>,
    defaultValues: {
      ...defaults,
      ...saved,
      coffeeId: params.get('coffee') || saved.coffeeId || '',
      activeBagId: params.get('bag') || saved.activeBagId || null,
      blindTasting: params.get('blind') === '1' || saved.blindTasting || false,
    },
  })

  const values = useWatch({ control }) as Values
  const userGrinders = useMemo(() => equipment.filter((e: UserEquipment) => e.type === 'grinder'), [equipment])

  const selectedGrinderId = useMemo(() => {
    if (!values.grinder) return ''
    const match = userGrinders.find((g: UserEquipment) => `${g.brand} ${g.model}`.trim().toLowerCase() === values.grinder.toLowerCase())
    return match ? match.id : 'custom'
  }, [values.grinder, userGrinders])

  const coffee = coffees.find((item) => item.id === values.coffeeId)
  const ratio = calculateRatio(Number(values.coffeeDose), Number(values.waterAmount))

  const familyTranslations: Record<SensoryFamily, string> = {
    Frutal: language === 'es' ? 'Frutal' : 'Fruity',
    Cítrico: language === 'es' ? 'Cítrico' : 'Citrus',
    Floral: language === 'es' ? 'Floral' : 'Floral',
    Chocolate: language === 'es' ? 'Chocolate' : 'Chocolate',
    Caramelo: language === 'es' ? 'Caramelo' : 'Caramel',
    'Frutos secos': language === 'es' ? 'Frutos secos' : 'Nuts',
    Especias: language === 'es' ? 'Especias' : 'Spices',
    Tropical: language === 'es' ? 'Tropical' : 'Tropical',
    Vinoso: language === 'es' ? 'Vinoso' : 'Winey',
    Fermentado: language === 'es' ? 'Fermentado' : 'Fermented',
    Tradicional: language === 'es' ? 'Tradicional' : 'Traditional',
  }

  useEffect(() => {
    const timer = window.setTimeout(() => localStorage.setItem(draftKey, JSON.stringify(values)), 350)
    return () => window.clearTimeout(timer)
  }, [draftKey, values])

  useEffect(() => {
    const selectedBag = bags.find((bag) => bag.id === params.get('bag'))
    if (selectedBag && values.coffeeId !== selectedBag.coffeeId)
      setValue('coffeeId', selectedBag.coffeeId, { shouldValidate: true })
  }, [bags, params, setValue, values.coffeeId])

  useEffect(() => {
    if (!parent || brewSession) return
    reset({
      ...defaults,
      ...parent,
      brewedAt: new Date().toISOString().slice(0, 10),
      activeBagId: params.get('bag') || null,
      blindTasting: false,
      visibility: 'public',
      brewTimeSeconds: params.get('elapsed') ? Number(params.get('elapsed')) : parent.brewTimeSeconds,
    })
  }, [brewSession, parent, params, reset])

  useEffect(() => {
    if (!brewSession) return
    setValue('coffeeId', brewSession.coffeeId, { shouldValidate: true })
    setValue('activeBagId', brewSession.activeBagId ?? null, { shouldValidate: true })
    setValue('method', brewSession.protocolSnapshot.method)
    setValue('coffeeDose', brewSession.protocolSnapshot.coffeeDoseGrams)
    if (brewSession.protocolSnapshot.waterTemperatureC !== undefined)
      setValue('temperature', brewSession.protocolSnapshot.waterTemperatureC)
    setValue(
      'waterAmount',
      brewSession.confirmedFinalMassGrams ?? brewSession.protocolSnapshot.totalWaterGrams,
    )
    setValue(
      'brewTimeSeconds',
      Math.round(brewSession.actualDurationSeconds ?? brewSession.accumulatedElapsedMs / 1000),
    )
    setValue(
      'pours',
      brewSession.events
        .filter((event) =>
          [
            'pour_started',
            'pour_completed',
            'mass_checkpoint',
            'drawdown_started',
            'drawdown_completed',
          ].includes(event.type),
        )
        .map(
          (event) =>
            `${Math.floor(event.elapsedMs / 60000)}:${String(
              Math.floor(event.elapsedMs / 1000) % 60,
            ).padStart(
              2,
              '0',
            )} ${event.type}${event.actualMassGrams !== undefined ? ` ${event.actualMassGrams} g` : ''}`,
        )
        .join('; '),
    )
  }, [brewSession, setValue])

  useEffect(() => {
    if (!brewSetup) return
    const grinder = equipment.find((item) => item.id === brewSetup.grinderEquipmentId)
    const filter = equipment.find((item) => item.id === brewSetup.filterEquipmentId)
    if (grinder) {
      setValue('grinder', [grinder.brand, grinder.model].filter(Boolean).join(' '))
    }
    if (brewSetup.defaultGrindSettingRaw) setValue('grindSetting', brewSetup.defaultGrindSettingRaw)
    if (filter) setValue('filterType', [filter.brand, filter.model].filter(Boolean).join(' '))
    if (brewSetup.defaultWaterSource) setValue('waterDescription', brewSetup.defaultWaterSource)
  }, [brewSetup, equipment, setValue])

  function setMode(mode: 'simple' | 'advanced') {
    setEntryModeOverride(mode)
    localStorage.setItem('cafelog-default-entry', mode)
  }

  function toggleArray(key: 'flavorFamilies' | 'defects', value: string) {
    const current = values[key] || []
    setValue(
      key,
      current.includes(value as never)
        ? current.filter((item) => item !== value)
        : ([...current, value] as never),
    )
  }

  function selectBag(id: string) {
    setValue('activeBagId', id || null)
    const bag = bags.find((item) => item.id === id)
    if (bag) setValue('coffeeId', bag.coffeeId, { shouldValidate: true })
  }

  async function submit(form: Values, status: 'published' | 'draft' = 'published') {
    if (!user || !profile) return
    if (!coffee) {
      setServerError(
        language === 'es'
          ? 'Aún estamos cargando el café de esta taza. Espera un momento y reintenta.'
          : 'We are still loading this cup coffee. Wait a moment and retry.',
      )
      return
    }
    if (
      entryMode === 'advanced' &&
      (!form.coffeeDose || !form.waterAmount || !form.temperature || !form.brewTimeSeconds)
    ) {
      setServerError(
        language === 'es'
          ? 'El registro completo necesita dosis, agua, temperatura y tiempo.'
          : 'Full logging requires dose, water, temperature and time.',
      )
      setStep(3)
      return
    }
    setServerError('')
    const replicationType = parent
      ? parent.method === form.method &&
        parent.coffeeDose === form.coffeeDose &&
        parent.waterAmount === form.waterAmount &&
        parent.temperature === form.temperature &&
        parent.grindSetting === form.grindSetting
        ? 'exact'
        : 'adapted'
      : null
    const payload: Omit<CafeLog, 'id' | 'createdAt' | 'updatedAt'> = {
      userId: user.uid,
      username: profile.username,
      userDisplayName: profile.displayName,
      userAvatarUrl: profile.avatarUrl,
      coffeeId: coffee.id,
      coffeeName: coffee.name,
      roasterId: coffee.roasterId,
      roasterName: coffee.roasterName,
      method: form.method,
      brewedAt: form.brewedAt,
      activeBagId: form.activeBagId,
      blindTasting: form.blindTasting,
      coffeeDose: form.coffeeDose,
      waterAmount: form.waterAmount,
      ratio,
      temperature: form.temperature,
      brewTimeSeconds: form.brewTimeSeconds,
      grinder: form.grinder,
      grindSetting: form.grindSetting,
      filterType: form.filterType,
      waterDescription: form.waterDescription,
      pours: form.pours,
      agitation: form.agitation,
      recipeText: form.recipeText,
      tastingMode: entryMode,
      overallRating: form.overallRating,
      recipeRating: rateRecipe ? recipeRating : null,
      coffeeRating: rateCoffee ? coffeeRating : null,
      recipeId: brewSession?.recipeId || null,
      recipeVersionId: brewSession?.recipeVersionId || null,
      repurchase: form.repurchase,
      sweetness: form.sweetness,
      acidity: form.acidity,
      body: form.body,
      intensity: form.intensity,
      fermentation: form.fermentation,
      aroma: form.aroma,
      balance: form.balance,
      cleanliness: form.cleanliness,
      texture: form.texture,
      aftertaste: form.aftertaste,
      complexity: form.complexity,
      uniformity: form.uniformity,
      score100: form.score100,
      defects: form.defects,
      flavorFamilies: form.flavorFamilies as SensoryFamily[],
      descriptors: form.descriptors,
      personalNotes: form.personalNotes,
      parentCafeLogId: parent?.id ?? null,
      rootCafeLogId: parent ? parent.rootCafeLogId || parent.id : null,
      replicationType,
      isPreferredRecipe: false,
      experimentId,
      experimentOption,
      visibility: status === 'draft' ? 'private' : form.visibility,
      status,
    }
    try {
      const id = await createCafeLog(payload, brewSessionId || undefined)
      let brewAttemptId: string | undefined
      if (brewSession && !brewSession.recipeVersionId.startsWith('legacy-cafelog-')) {
        const replicationType =
          brewPlan?.adaptationType && brewPlan.adaptationType !== 'exact' ? 'adapted' : 'exact'
        brewAttemptId = await createRecipeBrewResult({
          userId: user.uid,
          coffeeId: coffee.id,
          coffeeLotId: brewSession.coffeeLotId,
          activeBagId: form.activeBagId || undefined,
          recipeId: brewSession.recipeId,
          recipeVersionId: brewSession.recipeVersionId,
          brewSessionId: brewSession.id,
          cafeLogId: id,
          method: form.method,
          coffeeDoseGrams: form.coffeeDose || undefined,
          waterInputGrams: form.waterAmount || undefined,
          waterTemperatureC: form.temperature || undefined,
          brewTimeSeconds: form.brewTimeSeconds || undefined,
          overallPreference: form.overallRating,
          recipeRating: rateRecipe ? recipeRating : null,
          coffeeRating: rateCoffee ? coffeeRating : null,
          achievedObjective: recipeOutcome.achievedObjective,
          executionEase: recipeOutcome.executionEase,
          wouldRepeat: recipeOutcome.wouldRepeat,
          replicationType,
          changedFields: brewPlan?.parameterOverrides.map((item) => item.field) || [],
          descriptors: form.descriptors,
          flavorFamilies: form.flavorFamilies,
          personalNotes: form.personalNotes,
          visibility: form.visibility,
          grinderBrand: form.grinder ? form.grinder.split(' ')[0] : undefined,
          grinderModel: form.grinder ? form.grinder.split(' ').slice(1).join(' ') : undefined,
          grindSettingRaw: form.grindSetting || undefined,
        })
      }
      if (brewSessionId) await linkBrewSessionResult(brewSessionId, id, brewAttemptId)
      localStorage.removeItem(draftKey)
      await Promise.all([
        client.invalidateQueries({ queryKey: ['logs'] }),
        client.invalidateQueries({ queryKey: ['active-bags'] }),
      ])
      navigate(
        status === 'published'
          ? `/resultados/${id}${
              brewSession && !brewSession.recipeVersionId.startsWith('legacy-cafelog-')
                ? `?recipe=${brewSession.recipeId}&version=${brewSession.recipeVersionId}`
                : ''
            }`
          : '/mi-perfil',
      )
    } catch (caught) {
      setServerError(
        caught instanceof Error
          ? caught.message
          : language === 'es'
            ? 'No pudimos guardar la taza. Reintenta sin volver a crearla.'
            : 'We could not save the cup. Retry without creating it again.',
      )
    }
  }

  const stepLabels =
    language === 'es'
      ? { 1: 'Café', 2: 'Evaluar', 3: 'Detalles', 4: 'Confirmar' }
      : { 1: 'Coffee', 2: 'Rate', 3: 'Details', 4: 'Confirm' }
  const visibleSteps = brewSession ? (entryMode === 'advanced' ? [2, 3, 4] : [2, 4]) : [1, 2, 3, 4]
  const stepPosition = Math.max(0, visibleSteps.indexOf(step))

  return (
    <Page
      narrow
      eyebrow={language === 'es' ? 'Registra → Revela → Ajusta' : 'Log → Reveal → Adjust'}
      title={language === 'es' ? '¿Cómo resultó esta taza?' : 'How did this cup turn out?'}
      description={
        language === 'es'
          ? 'El modo rápido captura lo esencial en menos de un minuto. Puedes abrir los detalles cuando te aporten valor.'
          : 'Quick mode captures the essentials in under a minute. You can open details when they add value.'
      }
    >
      {brewSession && (
        <Card className="mb-5 border-caramel/20 bg-caramel/5 p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-caramel">
            <FlaskConical size={17} />{' '}
            {language === 'es'
              ? 'Preparación lista: evalúa el café y la receta'
              : 'Brew ready: rate the coffee and recipe'}
          </p>
          <p className="mt-1 text-sm text-soft">
            {language === 'es'
              ? `${brewSession.activeBagId ? 'La dosis ya se descontó de la bolsa. ' : ''}Conservamos receta, tiempos y equipo; ahora solo registra cómo resultó la taza.`
              : `${brewSession.activeBagId ? 'The dose was already deducted from the bag. ' : ''}We kept the recipe, timing and gear; now just log how the cup turned out.`}
          </p>
          {brewSetup && (
            <p className="mt-2 text-xs font-bold text-espresso dark:text-warm">Equipo: {brewSetup.name}</p>
          )}
        </Card>
      )}
      {parent && (
        <Card className="mb-5 border-leaf/20 bg-leaf/5 p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-leaf">
            <FlaskConical size={17} />{' '}
            {language === 'es'
              ? `Basada en la receta de @${parent.username}`
              : `Based on @${parent.username}'s recipe`}
          </p>
          <p className="mt-1 text-sm text-soft">
            {language === 'es'
              ? 'Conservamos sus parámetros para que puedas adaptarlos y ver qué cambió.'
              : 'We preserved their parameters so you can adapt them and see what changed.'}
          </p>
        </Card>
      )}
      <form onSubmit={handleSubmit((data) => submit(data))}>
        <div className="mb-6 flex gap-2">
          {visibleSteps.map((visibleStep, index) => (
            <div key={visibleStep} className="flex-1">
              <span
                className={`block h-1 rounded-full ${stepPosition >= index ? 'bg-caramel' : 'bg-espresso/10 dark:bg-white/10'}`}
              />
              <span className="mt-2 hidden text-xs text-soft sm:block">
                {index + 1}. {stepLabels[visibleStep as keyof typeof stepLabels]}
              </span>
            </div>
          ))}
        </div>
        <Card className="p-6 md:p-8">
          {step === 1 && (
            <div>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div>
                  <h2 className="font-display text-3xl text-espresso dark:text-warm">
                    {language === 'es' ? 'Elige uno de tus cafés' : 'Choose one of your coffees'}
                  </h2>
                  <p className="mt-2 text-sm text-soft">
                    {language === 'es'
                      ? 'Primero selecciona tu compra. Después registrarás método, receta y cata.'
                      : 'First select your bag. Then you will log method, recipe and tasting.'}
                  </p>
                </div>
                <div className="flex rounded-xl bg-cream dark:bg-white/5 p-1 sm:ml-auto">
                  <button
                    type="button"
                    className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                      entryMode === 'simple'
                        ? 'bg-white dark:bg-[#1C1C19] text-espresso dark:text-warm shadow'
                        : 'text-soft'
                    }`}
                    onClick={() => setMode('simple')}
                  >
                    {language === 'es' ? 'Rápido' : 'Quick'}
                  </button>
                  <button
                    type="button"
                    className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                      entryMode === 'advanced'
                        ? 'bg-white dark:bg-[#1C1C19] text-espresso dark:text-warm shadow'
                        : 'text-soft'
                    }`}
                    onClick={() => setMode('advanced')}
                  >
                    {language === 'es' ? 'Completo' : 'Full'}
                  </button>
                </div>
              </div>
              {bagsLoading ? (
                <p className="mt-5 text-sm text-soft">
                  {language === 'es' ? 'Cargando Mis cafés…' : 'Loading My coffees...'}
                </p>
              ) : bags.length > 0 ? (
                <Field label={language === 'es' ? 'Mi café' : 'My coffee'} error={errors.coffeeId?.message}>
                  <select
                    className="min-h-12 w-full rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-4 text-espresso dark:text-warm"
                    value={values.activeBagId ?? ''}
                    onChange={(event) => selectBag(event.target.value)}
                  >
                    <option value="">
                      {language === 'es' ? 'Selecciona uno de Mis cafés' : 'Select one of My coffees'}
                    </option>
                    {bags.map((bag) => (
                      <option key={bag.id} value={bag.id}>
                        {coffeeEditionLabel({
                          name: bag.coffeeName,
                          roasterName: bag.roasterName,
                          roastMonth: bag.roastMonth,
                        })}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : (
                <Card className="mt-6 border-dashed p-6 text-center">
                  <CoffeeIcon className="mx-auto text-caramel" />
                  <h3 className="mt-3 text-xl font-extrabold text-espresso dark:text-warm">
                    {language === 'es'
                      ? 'Primero añade el café que compraste'
                      : 'First add the coffee you bought'}
                  </h3>
                  <p className="mt-2 text-sm text-soft">
                    {language === 'es'
                      ? 'Quedará en Mis cafés y podrás seleccionarlo en cada preparación.'
                      : 'It will be saved in My coffees and you can select it for each brew.'}
                  </p>
                  <Link className={`${buttonVariants({ variant: 'accent' })} mt-5`} to="/mis-cafes?new=1">
                    {language === 'es' ? 'Ir a Mis cafés' : 'Go to My coffees'}
                  </Link>
                </Card>
              )}
              {coffee && (
                <div className="mt-5 rounded-xl bg-cream dark:bg-white/5 p-4">
                  <strong className="text-espresso dark:text-warm">{coffeeEditionLabel(coffee)}</strong>
                  <p className="text-sm text-soft">
                    {language === 'es' ? 'Origen ' : 'Origin '}
                    {coffee.country}
                    {coffee.roastedInCountry
                      ? language === 'es'
                        ? ` · Tostado en ${coffee.roastedInCountry}`
                        : ` · Roasted in ${coffee.roastedInCountry}`
                      : ''}{' '}
                    · {coffee.process}
                    {!values.blindTasting && coffee.roasterFlavorNotes.length
                      ? ` · ${coffee.roasterFlavorNotes.join(', ')}`
                      : ''}
                  </p>
                </div>
              )}
              <label
                className={`mt-5 flex cursor-pointer gap-3 rounded-2xl border p-4 transition ${
                  values.blindTasting
                    ? 'border-fruit/30 bg-fruit/5'
                    : 'border-espresso/10 dark:border-white/10 bg-transparent'
                }`}
              >
                <input type="checkbox" className="mt-1" {...register('blindTasting')} />
                <span>
                  <strong className="flex items-center gap-2 text-espresso dark:text-warm">
                    <EyeOff size={17} /> {language === 'es' ? 'Probar sin pistas' : 'Blind tasting'}
                  </strong>
                  <span className="mt-1 block text-sm leading-6 text-soft">
                    {language === 'es'
                      ? 'Ocultaremos notas y consenso hasta que registres tu percepción. Después verás una revelación sin sesgos.'
                      : 'We will hide notes and consensus until you log your perception. Then you will see a bias-free reveal.'}
                  </span>
                </span>
              </label>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="font-display text-3xl font-bold text-espresso dark:text-warm">
                {language === 'es' ? 'Lo que percibiste' : 'What you perceived'}
              </h2>
              <p className="mt-2 text-sm text-soft">
                {language === 'es'
                  ? 'Tu experiencia no necesita coincidir con ninguna nota declarada. Puedes ajustar cada valor de 0,5 en 0,5.'
                  : 'Your experience does not need to match any declared notes. You can adjust values by 0.5.'}
              </p>
              <div className="mt-7 grid gap-4">
                {(
                  [
                    ['overallRating', language === 'es' ? '¿Cuánto te gustó?' : 'How much did you like it?'],
                    ['sweetness', language === 'es' ? 'Dulzor' : 'Sweetness'],
                    ['acidity', language === 'es' ? 'Acidez' : 'Acidity'],
                    ['body', language === 'es' ? 'Cuerpo' : 'Body'],
                    ['intensity', language === 'es' ? 'Intensidad' : 'Intensity'],
                    ['fermentation', language === 'es' ? 'Fermentación' : 'Fermentation'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="grid grid-cols-[1fr_7rem_2rem] items-center gap-3 text-sm sm:grid-cols-[1fr_8rem_2rem]"
                  >
                    <span>{label}</span>
                    <input
                      type="range"
                      min={key === 'fermentation' ? 0 : 1}
                      max="5"
                      step="0.5"
                      {...register(key, { valueAsNumber: true })}
                    />
                    <strong>{Number(values[key]).toFixed(1)}</strong>
                  </label>
                ))}
              </div>

              {/* Collapsible details for recipe and coffee ratings */}
              <div className="mt-6 border-t border-caramel/10 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAdditionalDetails(!showAdditionalDetails)}
                  className="flex items-center gap-2 text-sm font-semibold text-caramel hover:underline"
                >
                  <span className="text-xs transition-transform duration-200">{showAdditionalDetails ? '▼' : '▶'}</span>
                  <span>{language === 'es' ? 'Añadir más detalle' : 'Add more details'}</span>
                </button>

                {showAdditionalDetails && (
                  <div className="mt-4 grid gap-4 bg-espresso/5 dark:bg-warm/5 p-4 rounded-lg">
                    {/* Toggle & Slider for Recipe Rating */}
                    <div className="grid gap-2">
                      <label className="flex items-center gap-2 text-sm font-semibold text-espresso dark:text-warm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rateRecipe}
                          onChange={(e) => setRateRecipe(e.target.checked)}
                          className="rounded border-caramel/30 text-caramel focus:ring-caramel"
                        />
                        <span>{language === 'es' ? 'Valorar receta' : 'Rate recipe'}</span>
                      </label>
                      {rateRecipe && (
                        <div className="pl-6 grid grid-cols-[1fr_7rem_2rem] items-center gap-3 text-sm sm:grid-cols-[1fr_8rem_2rem] animate-fade-in">
                          <span className="text-xs text-soft">
                            {language === 'es' ? 'Valoración de la receta' : 'Recipe rating'}
                          </span>
                          <input
                            type="range"
                            min="1"
                            max="5"
                            step="0.5"
                            value={recipeRating}
                            onChange={(e) => setRecipeRating(Number(e.target.value))}
                          />
                          <strong className="text-espresso dark:text-warm">{recipeRating.toFixed(1)}</strong>
                        </div>
                      )}
                    </div>

                    {/* Toggle & Slider for Coffee Rating */}
                    <div className="grid gap-2">
                      <label className="flex items-center gap-2 text-sm font-semibold text-espresso dark:text-warm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rateCoffee}
                          onChange={(e) => setRateCoffee(e.target.checked)}
                          className="rounded border-caramel/30 text-caramel focus:ring-caramel"
                        />
                        <span>{language === 'es' ? 'Valorar café' : 'Rate coffee'}</span>
                      </label>
                      {rateCoffee && (
                        <div className="pl-6 grid grid-cols-[1fr_7rem_2rem] items-center gap-3 text-sm sm:grid-cols-[1fr_8rem_2rem] animate-fade-in">
                          <span className="text-xs text-soft">
                            {language === 'es' ? 'Valoración del café' : 'Coffee rating'}
                          </span>
                          <input
                            type="range"
                            min="1"
                            max="5"
                            step="0.5"
                            value={coffeeRating}
                            onChange={(e) => setCoffeeRating(Number(e.target.value))}
                          />
                          <strong className="text-espresso dark:text-warm">{coffeeRating.toFixed(1)}</strong>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {brewSession && !brewSession.recipeVersionId.startsWith('legacy-cafelog-') && (
                <Card className="mt-7 border-caramel/20 bg-caramel/5 p-5">
                  <h3 className="font-extrabold text-espresso dark:text-warm">
                    {language === 'es' ? 'Evaluación de la receta' : 'Recipe evaluation'}
                  </h3>
                  <p className="mt-1 text-xs text-soft">
                    {language === 'es'
                      ? 'Separada de cuánto te gustó el café.'
                      : 'Separate from how much you liked the coffee.'}
                  </p>
                  <div className="mt-4 grid gap-4">
                    <label className="flex items-center gap-3 text-sm font-bold">
                      <input
                        type="checkbox"
                        checked={recipeOutcome.achievedObjective}
                        onChange={(e) =>
                          setRecipeOutcome({ ...recipeOutcome, achievedObjective: e.target.checked })
                        }
                      />{' '}
                      {language === 'es' ? 'Alcanzó el objetivo declarado' : 'Achieved declared objective'}
                    </label>
                    <label className="grid grid-cols-[1fr_8rem_2rem] items-center gap-3 text-sm">
                      <span>{language === 'es' ? 'Facilidad de ejecución' : 'Ease of execution'}</span>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        step="1"
                        value={recipeOutcome.executionEase}
                        onChange={(e) =>
                          setRecipeOutcome({ ...recipeOutcome, executionEase: Number(e.target.value) })
                        }
                      />
                      <strong>{recipeOutcome.executionEase}</strong>
                    </label>
                    <label className="flex items-center gap-3 text-sm font-bold">
                      <input
                        type="checkbox"
                        checked={recipeOutcome.wouldRepeat}
                        onChange={(e) =>
                          setRecipeOutcome({ ...recipeOutcome, wouldRepeat: e.target.checked })
                        }
                      />{' '}
                      {language === 'es' ? 'Repetiría esta receta' : 'Would repeat this recipe'}
                    </label>
                  </div>
                </Card>
              )}
              <fieldset className="mt-7">
                <legend className="text-sm font-bold text-espresso dark:text-warm">
                  {language === 'es' ? '¿Lo volverías a comprar?' : 'Would you buy it again?'}
                </legend>
                <div className="mt-3 flex gap-2">
                  <label
                    className={`cursor-pointer rounded-xl border px-4 py-3 text-sm font-bold transition ${
                      values.repurchase
                        ? 'border-leaf bg-leaf/10 text-leaf'
                        : 'border-espresso/10 dark:border-white/10 text-soft'
                    }`}
                  >
                    <input
                      className="sr-only"
                      type="radio"
                      checked={values.repurchase}
                      onChange={() => setValue('repurchase', true)}
                    />{' '}
                    {language === 'es' ? 'Sí' : 'Yes'}
                  </label>
                  <label
                    className={`cursor-pointer rounded-xl border px-4 py-3 text-sm font-bold transition ${
                      !values.repurchase
                        ? 'border-espresso dark:border-white/20 bg-espresso/5 dark:bg-white/5 text-espresso dark:text-warm'
                        : 'border-espresso/10 dark:border-white/10 text-soft'
                    }`}
                  >
                    <input
                      className="sr-only"
                      type="radio"
                      checked={!values.repurchase}
                      onChange={() => setValue('repurchase', false)}
                    />{' '}
                    {language === 'es' ? 'No' : 'No'}
                  </label>
                </div>
              </fieldset>
              <p className="mt-7 text-sm font-semibold">
                {language === 'es' ? 'Familias sensoriales' : 'Sensory families'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {families.map((item) => {
                  const isSelected = (values.flavorFamilies || []).includes(item)
                  return (
                    <button
                      type="button"
                      onClick={() => toggleArray('flavorFamilies', item)}
                      className={`rounded-full px-3 py-2 text-xs transition ${
                        isSelected
                          ? 'bg-fruit text-white'
                          : 'bg-cream dark:bg-white/10 text-soft dark:text-warm/80'
                      }`}
                      key={item}
                    >
                      {familyTranslations[item] || item}
                    </button>
                  )
                })}
              </div>
              <Field
                label={language === 'es' ? '¿A qué te recordó?' : 'What did it remind you of?'}
                className="mt-5"
              >
                <Input
                  value={values.descriptors.join(', ')}
                  placeholder={language === 'es' ? 'Durazno, cacao, jazmín…' : 'Peach, cocoa, jasmine…'}
                  onChange={(e) =>
                    setValue(
                      'descriptors',
                      e.target.value
                        .split(',')
                        .map((v) => v.trim())
                        .filter(Boolean)
                        .slice(0, 12),
                    )
                  }
                />
              </Field>
              <Field label={language === 'es' ? 'Comentario personal' : 'Personal comment'} className="mt-5">
                <Textarea
                  {...register('personalNotes')}
                  placeholder={language === 'es' ? 'Mi experiencia fue…' : 'My experience was…'}
                />
              </Field>
              {entryMode === 'simple' && (
                <Button type="button" variant="outline" className="mt-6" onClick={() => setMode('advanced')}>
                  <Sparkles size={16} />{' '}
                  {language === 'es' ? 'Añadir detalles de preparación' : 'Add brewing details'}
                </Button>
              )}
              {entryMode === 'advanced' && (
                <div className="mt-7 border-t border-espresso/10 dark:border-white/10 pt-6">
                  <h3 className="font-bold text-espresso dark:text-warm">
                    {language === 'es' ? 'Cata avanzada' : 'Advanced tasting'}
                  </h3>
                  <div className="mt-4 grid gap-4">
                    {(
                      [
                        ['aroma', language === 'es' ? 'Aroma' : 'Aroma'],
                        ['balance', language === 'es' ? 'Balance' : 'Balance'],
                        ['cleanliness', language === 'es' ? 'Limpieza' : 'Cleanliness'],
                        ['texture', language === 'es' ? 'Textura' : 'Texture'],
                        ['aftertaste', language === 'es' ? 'Retrogusto' : 'Aftertaste'],
                        ['complexity', language === 'es' ? 'Complejidad' : 'Complexity'],
                        ['uniformity', language === 'es' ? 'Uniformidad' : 'Uniformity'],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="grid grid-cols-[1fr_8rem_2rem] items-center gap-3 text-sm">
                        <span>{label}</span>
                        <input
                          type="range"
                          min="0"
                          max="5"
                          step="0.5"
                          {...register(key, { valueAsNumber: true })}
                        />
                        <strong>{Number(values[key]).toFixed(1)}</strong>
                      </label>
                    ))}
                  </div>
                  <Field
                    label={language === 'es' ? 'Puntuación 0–100 (opcional)' : '0–100 Score (optional)'}
                    className="mt-5"
                  >
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      {...register('score100', {
                        setValueAs: (value) => (value === '' ? null : Number(value)),
                      })}
                    />
                  </Field>
                  <Field
                    label={
                      language === 'es' ? 'Defectos percibidos (opcional)' : 'Perceived defects (optional)'
                    }
                    className="mt-5"
                  >
                    <Input
                      placeholder={language === 'es' ? 'Astringente, vegetal…' : 'Astringent, vegetal…'}
                      onChange={(event) =>
                        setValue(
                          'defects',
                          event.target.value
                            .split(',')
                            .map((v) => v.trim())
                            .filter(Boolean)
                            .slice(0, 8),
                        )
                      }
                    />
                  </Field>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="font-display text-3xl text-espresso dark:text-warm">
                {entryMode === 'advanced'
                  ? language === 'es'
                    ? 'Receta reproducible'
                    : 'Reproducible recipe'
                  : language === 'es'
                    ? 'Preparación rápida'
                    : 'Quick brew'}
              </h2>
              <p className="mt-2 text-sm text-soft">
                {entryMode === 'advanced'
                  ? language === 'es'
                    ? 'Registra el contexto para entender qué cambió entre intentos.'
                    : 'Record context to understand what changed between attempts.'
                  : language === 'es'
                    ? 'En modo rápido solo necesitamos método y fecha.'
                    : 'In quick mode, we only need method and date.'}
              </p>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <Field label={language === 'es' ? 'Método' : 'Method'}>
                  <select
                    className="min-h-11 rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-4 text-espresso dark:text-warm"
                    {...register('method')}
                  >
                    {methods.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={language === 'es' ? 'Fecha' : 'Date'}>
                  <Input type="date" {...register('brewedAt')} />
                </Field>
                {entryMode === 'advanced' && (
                  <>
                    <Field label={language === 'es' ? 'Dosis de café (g)' : 'Coffee dose (g)'}>
                      <Input type="number" step="0.1" {...register('coffeeDose', { valueAsNumber: true })} />
                    </Field>
                    <Field label={language === 'es' ? 'Agua (g)' : 'Water (g)'}>
                      <Input type="number" {...register('waterAmount', { valueAsNumber: true })} />
                    </Field>
                    <Field label={language === 'es' ? 'Ratio calculado' : 'Calculated ratio'}>
                      <Input value={`1:${ratio || '—'}`} readOnly />
                    </Field>
                    <Field label={language === 'es' ? 'Temperatura (°C)' : 'Temperature (°C)'}>
                      <Input type="number" {...register('temperature', { valueAsNumber: true })} />
                    </Field>
                    <Field label={language === 'es' ? 'Tiempo total (segundos)' : 'Total time (seconds)'}>
                      <Input type="number" {...register('brewTimeSeconds', { valueAsNumber: true })} />
                    </Field>
                    <Field label={language === 'es' ? 'Molino' : 'Grinder'}>
                      <select
                        className="min-h-11 w-full rounded-xl border border-espresso/15 bg-white px-4 dark:border-white/10 dark:bg-white/5 text-espresso dark:text-warm"
                        value={selectedGrinderId}
                        onChange={(e) => {
                          const gid = e.target.value
                          if (gid === 'custom' || gid === '') {
                            setValue('grinder', '')
                            setValue('grindSetting', '')
                          } else {
                            const selected = userGrinders.find((g: UserEquipment) => g.id === gid)
                            if (selected) {
                              setValue('grinder', `${selected.brand} ${selected.model}`.trim())
                              setValue('grindSetting', selected.defaultSetting || '')
                            }
                          }
                        }}
                      >
                        <option value="">{language === 'es' ? 'Ninguno' : 'None'}</option>
                        <option value="custom">{language === 'es' ? 'Molino personalizado' : 'Custom grinder'}</option>
                        {userGrinders.map((g: UserEquipment) => {
                          const name = g.nickname || `${g.brand} ${g.model}`.trim()
                          return (
                            <option key={g.id} value={g.id}>
                              {name} {g.defaultSetting ? `(${g.defaultSetting})` : ''}
                            </option>
                          )
                        })}
                      </select>
                    </Field>
                    {(!selectedGrinderId || selectedGrinderId === 'custom') && (
                      <Field label={language === 'es' ? 'Marca y modelo de molino' : 'Grinder brand & model'}>
                        <Input {...register('grinder')} placeholder="Ej. Comandante C40" />
                      </Field>
                    )}
                    <Field label={language === 'es' ? 'Ajuste de molienda' : 'Grind setting'}>
                      <Input {...register('grindSetting')} />
                    </Field>
                    <Field label={language === 'es' ? 'Filtro' : 'Filter'}>
                      <Input {...register('filterType')} />
                    </Field>
                    <Field label={language === 'es' ? 'Agua utilizada' : 'Water used'}>
                      <Input {...register('waterDescription')} />
                    </Field>
                    <Field label={language === 'es' ? 'Agitación' : 'Agitation'}>
                      <Input {...register('agitation')} />
                    </Field>
                  </>
                )}
              </div>
              {entryMode === 'advanced' && (
                <>
                  <Field label={language === 'es' ? 'Patrón de vertidos' : 'Pour pattern'} className="mt-5">
                    <Textarea
                      {...register('pours')}
                      placeholder={
                        language === 'es'
                          ? '00:00 hasta 50 g; 00:45 hasta 150 g…'
                          : '00:00 to 50 g; 00:45 to 150 g…'
                      }
                    />
                  </Field>
                  <Field label={language === 'es' ? 'Instrucciones' : 'Instructions'} className="mt-5">
                    <Textarea
                      {...register('recipeText')}
                      placeholder={
                        language === 'es' ? 'Bloom, vertidos, agitación…' : 'Bloom, pours, agitation…'
                      }
                    />
                  </Field>
                </>
              )}
              {serverError && (
                <p role="alert" className="mt-5 rounded-xl bg-fruit/10 p-4 text-sm text-fruit">
                  {serverError}
                </p>
              )}
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="font-display text-3xl text-espresso dark:text-warm">
                {language === 'es' ? 'Tu taza, en contexto' : 'Your cup, in context'}
              </h2>
              <div className="mt-6 rounded-2xl bg-cream dark:bg-white/5 p-6">
                <p className="text-xs font-bold uppercase tracking-widest text-caramel">
                  {values.method}
                  {ratio ? ` · 1:${ratio}` : language === 'es' ? ' · registro rápido' : ' · quick log'}
                </p>
                <h3 className="mt-2 font-display text-3xl text-espresso dark:text-warm">{coffee?.name}</h3>
                <p className="text-sm text-soft">{coffee?.roasterName}</p>
                <p className="mt-5 leading-7 text-espresso dark:text-warm">
                  {values.personalNotes ||
                    (language === 'es' ? 'Sin comentario personal.' : 'No personal comment.')}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {values.descriptors.map((item) => (
                    <span
                      className="rounded-full bg-white dark:bg-[#1C1C19] px-3 py-1 text-xs border border-espresso/10 dark:border-white/10 text-espresso dark:text-warm"
                      key={item}
                    >
                      {item}
                    </span>
                  ))}
                </div>
                <p className="mt-5 text-lg font-extrabold text-espresso dark:text-warm">
                  {Number(values.overallRating).toFixed(1)}/5 <span className="text-caramel">★</span>
                </p>
              </div>
              {values.blindTasting && (
                <p className="mt-5 rounded-xl bg-fruit/10 p-4 text-sm text-soft">
                  <strong className="text-fruit">
                    {language === 'es' ? 'Revelación lista.' : 'Reveal ready.'}
                  </strong>{' '}
                  {language === 'es'
                    ? 'Las notas del tostador y la comunidad aparecerán solo después de guardar.'
                    : 'Roaster and community notes will show up only after saving.'}
                </p>
              )}
              <Field label={language === 'es' ? 'Visibilidad' : 'Visibility'} className="mt-5">
                <select
                  className="min-h-11 rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-4 text-espresso dark:text-warm"
                  {...register('visibility')}
                >
                  <option value="public">{language === 'es' ? 'Pública' : 'Public'}</option>
                  <option value="followers">{language === 'es' ? 'Solo seguidores' : 'Followers only'}</option>
                  <option value="friends">{language === 'es' ? 'Solo amigos' : 'Friends only'}</option>
                  <option value="private">{language === 'es' ? 'Privada' : 'Private'}</option>
                </select>
              </Field>
            </div>
          )}

          <div className="mt-8 flex items-center border-t border-espresso/10 dark:border-white/10 pt-6">
            {stepPosition > 0 && (
              <Button type="button" variant="ghost" onClick={() => setStep(visibleSteps[stepPosition - 1]!)}>
                <ChevronLeft size={16} /> {language === 'es' ? 'Atrás' : 'Back'}
              </Button>
            )}
            {stepPosition < visibleSteps.length - 1 ? (
              <Button
                className="ml-auto"
                type="button"
                onClick={() => setStep(visibleSteps[stepPosition + 1]!)}
                disabled={step === 1 && !coffee}
              >
                {language === 'es' ? 'Continuar' : 'Continue'} <ChevronRight size={16} />
              </Button>
            ) : (
              <div className="ml-auto flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => void handleSubmit((data) => submit(data, 'draft'))()}
                >
                  <Save size={16} /> {language === 'es' ? 'Borrador' : 'Draft'}
                </Button>
                <Button type="submit" variant="accent" disabled={isSubmitting || !coffee}>
                  {isSubmitting ? (
                    language === 'es' ? (
                      'Guardando…'
                    ) : (
                      'Saving...'
                    )
                  ) : (
                    <>
                      <CoffeeIcon size={16} /> {language === 'es' ? 'Ver resultado' : 'View result'}
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </Card>
      </form>
    </Page>
  )
}
