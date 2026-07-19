import {
  ArrowRight,
  Check,
  Eye,
  FlaskConical,
  Pencil,
  RefreshCw,
  Save,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { SensoryBars } from '@/components/coffee/SensoryBars'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input, Textarea } from '@/components/ui/field'
import { aggregateCommunity } from '@/lib/sensory'
import { nextAdjustment, normalizeDescriptor } from '@/lib/lab'
import { compareBrewAttempts, dataQualityScore, interpretBrewDiff } from '@/analytics'
import { legacyCafeLogToBrewAttempt } from '@/adapters/legacyCafeLogToBrewAttempt'
import {
  getCafeLog,
  getCoffee,
  listBagLogs,
  listLogs,
  setPreferredRecipe,
  setPreferredRecipeVersion,
  updateCafeLogReview,
  type CafeLogReviewChanges,
} from '@/services/data'
import { ShareButton } from '@/features/share/components/ShareButton'
import { cafeLogToShareCardData } from '@/features/share/adapters/brewAdapter'
import { useLanguage, Language } from '@/lib/i18n'
import { TranslateText } from '@/components/ui/TranslateText'
import type { CafeLog, SensoryFamily } from '@/types'

const sensoryFamilies: SensoryFamily[] = [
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

type ReviewScoreKey = 'overallRating' | 'sweetness' | 'acidity' | 'body' | 'intensity' | 'fermentation'

function CafeLogReviewEditor({
  log,
  userId,
  language,
  onSaved,
  onCancel,
}: {
  log: CafeLog
  userId: string
  language: Language | 'brewpp'
  onSaved: () => Promise<void>
  onCancel: () => void
}) {
  const [values, setValues] = useState<CafeLogReviewChanges>(() => ({
    overallRating: log.overallRating,
    recipeRating: log.recipeRating ?? null,
    coffeeRating: log.coffeeRating ?? null,
    repurchase: log.repurchase,
    sweetness: log.sweetness,
    acidity: log.acidity,
    body: log.body,
    intensity: log.intensity,
    fermentation: log.fermentation,
    flavorFamilies: [...log.flavorFamilies],
    descriptors: [...log.descriptors],
    personalNotes: log.personalNotes || '',
  }))
  const [rateRecipe, setRateRecipe] = useState(() => log.recipeRating !== null && log.recipeRating !== undefined)
  const [rateCoffee, setRateCoffee] = useState(() => log.coffeeRating !== null && log.coffeeRating !== undefined)
  const [recipeRating, setRecipeRating] = useState(() => log.recipeRating ?? 4)
  const [coffeeRating, setCoffeeRating] = useState(() => log.coffeeRating ?? 4)
  const [showAdditionalDetails, setShowAdditionalDetails] = useState(false)
  const [descriptorsText, setDescriptorsText] = useState(log.descriptors.join(', '))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const dimensions: Array<[ReviewScoreKey, string, number]> = [
    ['overallRating', language === 'es' ? '¿Cuánto te gustó?' : 'How much did you like it?', 1],
    ['sweetness', language === 'es' ? 'Dulzor' : 'Sweetness', 1],
    ['acidity', language === 'es' ? 'Acidez' : 'Acidity', 1],
    ['body', language === 'es' ? 'Cuerpo' : 'Body', 1],
    ['intensity', language === 'es' ? 'Intensidad' : 'Intensity', 1],
    ['fermentation', language === 'es' ? 'Fermentación' : 'Fermentation', 0],
  ]
  const familyLabels: Record<SensoryFamily, string> = {
    Frutal: language === 'es' ? 'Frutal' : 'Fruity',
    Cítrico: language === 'es' ? 'Cítrico' : 'Citrus',
    Floral: 'Floral',
    Chocolate: 'Chocolate',
    Caramelo: language === 'es' ? 'Caramelo' : 'Caramel',
    'Frutos secos': language === 'es' ? 'Frutos secos' : 'Nuts',
    Especias: language === 'es' ? 'Especias' : 'Spices',
    Tropical: 'Tropical',
    Vinoso: language === 'es' ? 'Vinoso' : 'Winey',
    Fermentado: language === 'es' ? 'Fermentado' : 'Fermented',
    Tradicional: language === 'es' ? 'Tradicional' : 'Traditional',
  }

  function setScore(key: ReviewScoreKey, value: number) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function toggleFamily(family: SensoryFamily) {
    setValues((current) => {
      const selected = current.flavorFamilies.includes(family)
      if (!selected && current.flavorFamilies.length >= 8) return current
      return {
        ...current,
        flavorFamilies: selected
          ? current.flavorFamilies.filter((item) => item !== family)
          : [...current.flavorFamilies, family],
      }
    })
  }

  async function saveReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await updateCafeLogReview(userId, log.id, {
        ...values,
        recipeRating: rateRecipe ? recipeRating : null,
        coffeeRating: rateCoffee ? coffeeRating : null,
        descriptors: descriptorsText
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 12),
      })
      await onSaved()
    } catch {
      setError(
        language === 'es'
          ? 'No pudimos guardar los cambios. Revisa tu conexión e inténtalo nuevamente.'
          : 'We could not save your changes. Check your connection and try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="mt-6 rounded-2xl border border-caramel/20 bg-caramel/5 p-5" onSubmit={saveReview}>
      <div>
        <h3 className="font-extrabold text-espresso dark:text-warm">
          {language === 'es' ? 'Edita cómo evolucionó esta taza' : 'Edit how this cup evolved'}
        </h3>
        <p className="mt-1 text-sm leading-6 text-soft">
          {language === 'es'
            ? 'Actualiza tu percepción sin crear otra preparación ni volver a descontar café.'
            : 'Update your perception without creating another brew or deducting coffee again.'}
        </p>
      </div>

      <div className="mt-6 grid gap-4">
        {dimensions.map(([key, label, min]) => (
          <label
            className="grid grid-cols-[1fr_7rem_2rem] items-center gap-3 text-sm sm:grid-cols-[1fr_8rem_2rem]"
            key={key}
          >
            <span>{label}</span>
            <input
              aria-label={label}
              type="range"
              min={min}
              max="5"
              step="0.5"
              value={values[key]}
              onChange={(event) => setScore(key, Number(event.target.value))}
            />
            <strong>{values[key].toFixed(1)}</strong>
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
                    aria-label="recipe rating"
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
                    aria-label="coffee rating"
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

      <label className="mt-6 flex items-center gap-3 text-sm font-bold text-espresso dark:text-warm">
        <input
          type="checkbox"
          checked={values.repurchase}
          onChange={(event) => setValues((current) => ({ ...current, repurchase: event.target.checked }))}
        />
        {language === 'es' ? 'Lo volvería a comprar' : 'I would buy it again'}
      </label>

      <fieldset className="mt-6">
        <legend className="text-sm font-bold text-espresso dark:text-warm">
          {language === 'es' ? 'Familias sensoriales' : 'Sensory families'}
        </legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {sensoryFamilies.map((family) => {
            const selected = values.flavorFamilies.includes(family)
            return (
              <button
                aria-pressed={selected}
                className={`rounded-full px-3 py-2 text-xs transition ${
                  selected ? 'bg-fruit text-white' : 'bg-cream dark:bg-white/10 text-soft dark:text-warm/80'
                }`}
                key={family}
                type="button"
                onClick={() => toggleFamily(family)}
              >
                {familyLabels[family]}
              </button>
            )
          })}
        </div>
      </fieldset>

      <Field label={language === 'es' ? '¿A qué te recordó?' : 'What did it remind you of?'} className="mt-6">
        <Input
          value={descriptorsText}
          maxLength={400}
          placeholder={language === 'es' ? 'Durazno, cacao, jazmín…' : 'Peach, cocoa, jasmine…'}
          onChange={(event) => setDescriptorsText(event.target.value)}
        />
      </Field>
      <Field label={language === 'es' ? 'Comentario personal' : 'Personal comment'} className="mt-5">
        <Textarea
          value={values.personalNotes}
          maxLength={1000}
          placeholder={language === 'es' ? 'Con el reposo percibí…' : 'As it cooled, I noticed…'}
          onChange={(event) => setValues((current) => ({ ...current, personalNotes: event.target.value }))}
        />
      </Field>

      {error && (
        <p className="mt-4 text-sm font-semibold text-fruit" role="alert">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" disabled={saving} onClick={onCancel}>
          <X size={16} /> {language === 'es' ? 'Cancelar' : 'Cancel'}
        </Button>
        <Button type="submit" disabled={saving}>
          <Save size={16} />{' '}
          {saving
            ? language === 'es'
              ? 'Guardando…'
              : 'Saving…'
            : language === 'es'
              ? 'Guardar cambios'
              : 'Save changes'}
        </Button>
      </div>
    </form>
  )
}

export function ResultPage() {
  const { logId = '' } = useParams()
  const [params] = useSearchParams()
  const { user } = useAuth()
  const client = useQueryClient()
  const { language, t } = useLanguage()
  const [editingReview, setEditingReview] = useState(false)

  const { data: log, isLoading, isError } = useQuery({
    queryKey: ['cafe-log', logId],
    queryFn: () => getCafeLog(logId),
  })
  const { data: coffee } = useQuery({
    queryKey: ['coffee', log?.coffeeId],
    queryFn: () => getCoffee(log!.coffeeId),
    enabled: !!log,
  })
  const { data: community = [] } = useQuery({
    queryKey: ['logs', 'coffee', log?.coffeeId],
    queryFn: () => listLogs(log!.coffeeId),
    enabled: !!log,
  })
  const { data: bagLogs = [] } = useQuery({
    queryKey: ['bag-logs', log?.activeBagId],
    queryFn: () => listBagLogs(log!.activeBagId!, user!.uid),
    enabled: !!log?.activeBagId && !!user,
  })

  if (isLoading)
    return (
      <Page narrow>
        <div className="h-96 animate-pulse rounded-2xl bg-espresso/10 dark:bg-white/10" />
      </Page>
    )

  if (isError)
    return (
      <Page narrow>
        <Card className="p-10 text-center">
          <Eye className="mx-auto text-soft" />
          <h1 className="mt-4 font-display text-3xl text-espresso dark:text-warm">
            {language === 'es' ? 'Esta preparación no está disponible' : 'This brew is not available'}
          </h1>
          <p className="mt-2 text-sm leading-6 text-soft">
            {language === 'es'
              ? 'Puede ser privada, estar limitada a amigos o no existir.'
              : 'It may be private, limited to friends, or no longer exist.'}
          </p>
          {!user && (
            <Link className={`${buttonVariants({ variant: 'outline' })} mt-5`} to="/login">
              {language === 'es' ? 'Iniciar sesión' : 'Sign in'}
            </Link>
          )}
        </Card>
      </Page>
    )

  if (!log)
    return (
      <Page narrow>
        <Card className="p-10 text-center">
          <h1 className="font-display text-3xl text-espresso dark:text-warm">
            {language === 'es' ? 'Resultado no encontrado' : 'Result not found'}
          </h1>
        </Card>
      </Page>
    )

  const currentLogId = log.id
  const currentBagId = log.activeBagId
  const recipeId = params.get('recipe')
  const recipeVersionId = params.get('version')

  const stats = aggregateCommunity(community)
  const adjustment = nextAdjustment(
    bagLogs.length ? bagLogs : community.filter((item) => item.userId === log.userId),
    log,
  )
  const quality = dataQualityScore(legacyCafeLogToBrewAttempt(log))
  const prior = bagLogs.filter((item) => item.id !== log.id).at(-1)
  const comparison = prior
    ? compareBrewAttempts(legacyCafeLogToBrewAttempt(prior), legacyCafeLogToBrewAttempt(log))
    : null

  const declared = coffee?.roasterFlavorNotes ?? []
  const communityDescriptors = stats.descriptors.map((item) => item.value)
  const normalizedDeclared = new Set(declared.map(normalizeDescriptor))
  const normalizedCommunity = new Set(communityDescriptors.map(normalizeDescriptor))

  const matches = log.descriptors.filter(
    (item) =>
      normalizedDeclared.has(normalizeDescriptor(item)) || normalizedCommunity.has(normalizeDescriptor(item)),
  )
  const personal = log.descriptors.filter((item) => !matches.includes(item))

  const position = community.length
    ? Math.round(
        (community.filter((item) => item.overallRating <= log.overallRating).length / community.length) * 100,
      )
    : 0

  async function preferred() {
    if (!user || !currentBagId) return
    await setPreferredRecipe(user.uid, currentBagId, currentLogId)
    if (recipeId && recipeVersionId)
      await setPreferredRecipeVersion(user.uid, currentBagId, recipeId, recipeVersionId)
    await Promise.all([
      client.invalidateQueries({ queryKey: ['active-bags'] }),
      client.invalidateQueries({ queryKey: ['bag-logs', currentBagId] }),
    ])
  }



  const qualityLevelTranslations: Record<string, string> = {
    baja: language === 'es' ? 'baja' : 'low',
    media: language === 'es' ? 'media' : 'medium',
    alta: language === 'es' ? 'alta' : 'high',
    excelente: language === 'es' ? 'excelente' : 'excellent',
  }

  return (
    <Page
      eyebrow={
        log.blindTasting
          ? language === 'es'
            ? 'Revelación'
            : 'Reveal'
          : language === 'es'
            ? 'Resultado inmediato'
            : 'Immediate result'
      }
      title={
        log.blindTasting
          ? language === 'es'
            ? 'Tres miradas sobre una misma taza'
            : 'Three perspectives on a single cup'
          : language === 'es'
            ? 'Esto te contó tu preparación'
            : 'What your brew told you'
      }
      description={
        language === 'es'
          ? 'Una lectura útil para decidir qué conservar y qué probar después.'
          : 'A useful reading to decide what to keep and what to try next.'
      }
    >
      {log.blindTasting && (
        <Card className="mb-6 overflow-hidden border-fruit/20">
          <div className="bg-gradient-to-r from-fruit/15 via-caramel/10 to-leaf/10 p-6 md:p-8">
            <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.18em] text-fruit">
              <Eye size={16} /> {language === 'es' ? 'Probar sin pistas' : 'Blind tasting'}
            </p>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {[
                [language === 'es' ? 'Lo declarado por el tostador' : 'Declared by the roaster', declared],
                [
                  language === 'es' ? 'Lo percibido por la comunidad' : 'Perceived by the community',
                  communityDescriptors,
                ],
                [language === 'es' ? 'Lo que tú percibiste' : 'What you perceived', log.descriptors],
              ].map(([title, items]) => (
                <div
                  className="rounded-2xl bg-warm/90 dark:bg-[#1C1C19] p-5 border border-espresso/5 dark:border-white/10 shadow-sm"
                  key={title as string}
                >
                  <h2 className="font-bold text-espresso dark:text-warm">{title as string}</h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(items as string[]).length ? (
                      (items as string[]).map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-cream dark:bg-white/10 px-3 py-1 text-xs text-espresso dark:text-warm"
                        >
                          {item}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-soft">
                        {language === 'es' ? 'Muestra insuficiente.' : 'Insufficient sample.'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm leading-6 text-soft">
              {matches.length
                ? language === 'es'
                  ? `Coincidiste con ${matches.join(', ')}.`
                  : `You agreed with ${matches.join(', ')}.`
                : language === 'es'
                  ? 'Tu experiencia fue distinta de las notas disponibles.'
                  : 'Your experience differed from available notes.'}{' '}
              {personal.length
                ? language === 'es'
                  ? `También percibiste ${personal.join(', ')}; son descriptores menos frecuentes en esta muestra.`
                  : `You also perceived ${personal.join(', ')}; these are less frequent descriptors in this sample.`
                : ''}
            </p>
          </div>
        </Card>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <div className="space-y-6">
          <Card className="p-6 md:p-8">
            <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">
              {language === 'es' ? 'Tu taza' : 'Your cup'}
            </p>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-wrap items-end gap-3">
                <h2 className="font-display text-4xl text-espresso dark:text-warm">{log.coffeeName}</h2>
                <span className="mb-1 text-xl font-extrabold text-espresso dark:text-warm">
                  {log.overallRating.toFixed(1)}/5 <span className="text-caramel">★</span>
                </span>
              </div>
              {user?.uid === log.userId && !editingReview && (
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingReview(true)}>
                  <Pencil size={15} /> {language === 'es' ? 'Editar evaluación' : 'Edit review'}
                </Button>
              )}
            </div>
            <p className="mt-1 text-sm text-soft">
              {log.method}
              {log.ratio
                ? ` · 1:${log.ratio} · ${log.temperature} °C`
                : language === 'es'
                  ? ' · registro rápido'
                  : ' · quick log'}
            </p>

            <div className="mt-4 flex flex-wrap gap-4 border-t border-caramel/10 pt-4">
              <div className="flex flex-col">
                <span className="text-xs text-soft">
                  {language === 'es' ? 'Valoración de la taza' : 'Cup rating'}
                </span>
                <span className="text-sm font-bold text-espresso dark:text-warm">
                  {log.overallRating.toFixed(1)}/5 <span className="text-caramel">★</span>
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-soft">
                  {language === 'es' ? 'Valoración de la receta' : 'Recipe rating'}
                </span>
                <span className="text-sm font-bold text-espresso dark:text-warm">
                  {typeof log.recipeRating === 'number'
                    ? `${log.recipeRating.toFixed(1)}/5 `
                    : language === 'es' ? 'Sin valorar' : 'Not rated'}
                  {typeof log.recipeRating === 'number' && <span className="text-caramel">★</span>}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-soft">
                  {language === 'es' ? 'Valoración del café' : 'Coffee rating'}
                </span>
                <span className="text-sm font-bold text-espresso dark:text-warm">
                  {typeof log.coffeeRating === 'number'
                    ? `${log.coffeeRating.toFixed(1)}/5 `
                    : language === 'es' ? 'Sin valorar' : 'Not rated'}
                  {typeof log.coffeeRating === 'number' && <span className="text-caramel">★</span>}
                </span>
              </div>
            </div>

            {editingReview && user?.uid === log.userId ? (
              <CafeLogReviewEditor
                key={log.id}
                log={log}
                userId={user.uid}
                language={language}
                onCancel={() => setEditingReview(false)}
                onSaved={async () => {
                  await Promise.all([
                    client.invalidateQueries({ queryKey: ['cafe-log', currentLogId] }),
                    client.invalidateQueries({ queryKey: ['logs', 'coffee', log.coffeeId] }),
                    ...(currentBagId
                      ? [client.invalidateQueries({ queryKey: ['bag-logs', currentBagId] })]
                      : []),
                  ])
                  setEditingReview(false)
                }}
              />
            ) : (
              <>
                <div className="mt-6">
                  <SensoryBars values={log} />
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {log.flavorFamilies.map((item) => (
                    <span
                      key={item}
                      className="rounded-full bg-fruit/10 px-3 py-1.5 text-xs font-bold text-fruit"
                    >
                      {item}
                    </span>
                  ))}
                </div>
                {log.personalNotes && (
                  <div className="mt-5">
                    <TranslateText text={log.personalNotes} className="text-espresso dark:text-warm" />
                  </div>
                )}
              </>
            )}
          </Card>

          <Card className="p-6">
            <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.18em] text-leaf">
              <FlaskConical size={16} /> {language === 'es' ? 'Evolución personal' : 'Personal progression'}
            </p>
            {comparison ? (
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-espresso dark:text-warm">
                    {language === 'es' ? `Intento ${bagLogs.length}` : `Attempt ${bagLogs.length}`}
                  </p>
                  <span className="rounded-full bg-leaf/10 px-3 py-1 text-xs font-bold text-leaf">
                    {language === 'es' ? 'Comparabilidad' : 'Comparability'}{' '}
                    {comparison.comparabilityLevel === 'high'
                      ? language === 'es'
                        ? 'alta'
                        : 'high'
                      : comparison.comparabilityLevel === 'medium'
                        ? language === 'es'
                          ? 'media'
                          : 'medium'
                        : comparison.comparabilityLevel === 'low'
                          ? language === 'es'
                            ? 'baja'
                            : 'low'
                          : language === 'es'
                            ? 'no comparable'
                            : 'not comparable'}{' '}
                    · {comparison.comparabilityScore}/100
                  </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-soft">{interpretBrewDiff(comparison)}</p>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-cream dark:bg-white/5 p-3 text-espresso dark:text-warm">
                    <strong>{comparison.modifiedVariables.length}</strong>
                    <span className="block text-soft">
                      {language === 'es' ? 'variables modificadas' : 'modified variables'}
                    </span>
                  </div>
                  <div className="rounded-xl bg-cream dark:bg-white/5 p-3 text-espresso dark:text-warm">
                    <strong>{comparison.controlledVariables.length}</strong>
                    <span className="block text-soft">
                      {language === 'es' ? 'variables controladas' : 'controlled variables'}
                    </span>
                  </div>
                </div>
                {comparison.confoundingFactors.length > 0 && (
                  <p className="mt-3 text-xs leading-5 text-soft">
                    {language === 'es' ? 'Limitaciones:' : 'Limitations:'}{' '}
                    {comparison.confoundingFactors.join(' ')}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm leading-6 text-soft">
                {language === 'es'
                  ? 'Este registro crea tu referencia. En la próxima preparación podremos mostrar qué cambió y con qué resultado coincidió.'
                  : 'This entry sets your baseline. In the next brew we will show you what changed and with what result it matched.'}
              </p>
            )}
            {bagLogs.length > 1 &&
              log.overallRating >= Math.max(...bagLogs.map((item) => item.overallRating)) && (
                <p className="mt-4 flex items-center gap-2 rounded-xl bg-leaf/10 p-4 text-sm font-bold text-leaf">
                  <Star size={17} />{' '}
                  {language === 'es'
                    ? 'Esta fue tu mejor preparación de este café hasta ahora.'
                    : 'This was your best brew of this coffee so far.'}
                </p>
              )}
          </Card>

          <Card className="p-6">
            <div className="flex items-start gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">
                  {language === 'es' ? 'Calidad del registro' : 'Log quality'}
                </p>
                <h2 className="mt-2 text-xl font-extrabold capitalize text-espresso dark:text-warm">
                  {qualityLevelTranslations[quality.level] || quality.level} · {quality.score}/100
                </h2>
              </div>
              <span className="ml-auto rounded-full bg-caramel/10 px-3 py-1 text-xs font-bold text-caramel">
                {quality.methodVersion}
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-soft">
              {language === 'es'
                ? 'La calidad no invalida tu percepción; indica cuánto contexto existe para reproducir y comparar la taza.'
                : 'Log quality does not invalidate your perception; it indicates how much context exists to reproduce and compare the cup.'}
            </p>
            {quality.suggestions.length > 0 && (
              <ul className="mt-4 grid gap-2 text-sm text-soft">
                {quality.suggestions.map((item) => (
                  <li
                    className="rounded-xl bg-cream dark:bg-white/5 p-3 text-espresso dark:text-warm"
                    key={item}
                  >
                    {item}
                  </li>
                ))}
              </ul>
            )}
            <details className="mt-4 rounded-xl border border-espresso/10 dark:border-white/10 p-4 text-espresso dark:text-warm">
              <summary className="cursor-pointer text-sm font-bold">{t('methodology.howItIsSorted')}</summary>
              <p className="mt-3 text-xs leading-5 text-soft">
                {language === 'es'
                  ? `Fuente: este registro, adaptado sin inventar campos. Método: suma ponderada de identidad, receta, equipamiento, contexto, objetivo y mediciones. Versión ${quality.methodVersion}. Los campos heredados ausentes reducen reproducibilidad, no la validez subjetiva.`
                  : `Source: this log, adapted without inventing fields. Method: weighted sum of identity, recipe, equipment, context, objective and measurements. Version ${quality.methodVersion}. Missing inherited fields reduce reproducibility, not subjective validity.`}
              </p>
            </details>
          </Card>
        </div>

        <aside className="space-y-6">
          {recipeId && recipeVersionId && (
            <Card className="border-leaf/20 bg-leaf/5 p-6">
              <p className="text-xs font-extrabold uppercase tracking-[.18em] text-leaf">
                {t('recipeDetail.linkedPrep')}
              </p>
              <h2 className="mt-2 text-xl font-extrabold text-espresso dark:text-warm">
                {t('recipeDetail.whatNext')}
              </h2>
              <div className="mt-4 grid gap-2">
                <Link
                  className={buttonVariants({ variant: 'accent' })}
                  to={`/preparar/receta/${recipeVersionId}`}
                >
                  <RefreshCw size={16} /> {t('recipeDetail.repeatLater')}
                </Link>
                <Link
                  className={buttonVariants({ variant: 'outline' })}
                  to={`/recetas/nueva?recipe=${recipeId}&version=${recipeVersionId}`}
                >
                  <Sparkles size={16} /> {t('recipeDetail.updateRecipe')}
                </Link>
                <Link
                  className={buttonVariants({ variant: 'outline' })}
                  to={`/recetas/nueva?recipe=${recipeId}&version=${recipeVersionId}&fork=1`}
                >
                  <ArrowRight size={16} /> {t('recipeDetail.saveMyVersion')}
                </Link>
                <Link className={buttonVariants({ variant: 'ghost' })} to={`/recetas/${recipeId}`}>
                  {t('recipeDetail.justSaveAttempt')}
                </Link>
              </div>
            </Card>
          )}

          <Card className="p-6">
            <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">
              {language === 'es' ? 'Comparación colectiva' : 'Collective comparison'}
            </p>
            <p className="mt-3 text-3xl font-extrabold text-espresso dark:text-warm">
              {stats.preparations ? `${position} %` : '—'}
            </p>
            <p className="mt-1 text-sm text-soft">
              {language === 'es'
                ? 'posición dentro de las puntuaciones disponibles'
                : 'percentile among available ratings'}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-cream dark:bg-white/5 p-3 text-espresso dark:text-warm">
                <strong>{stats.users}</strong>
                <span className="block text-soft">{language === 'es' ? 'personas' : 'people'}</span>
              </div>
              <div className="rounded-xl bg-cream dark:bg-white/5 p-3 text-espresso dark:text-warm">
                <strong>{stats.preparations}</strong>
                <span className="block text-soft">{t('recipeDetail.preparations')}</span>
              </div>
            </div>
            <p className="mt-4 text-xs leading-5 text-soft">
              {stats.confidence.label}.{' '}
              {stats.reliable
                ? language === 'es'
                  ? 'El perfil supera el mínimo de cinco personas.'
                  : 'Profile exceeds the five-person minimum.'
                : language === 'es'
                  ? 'Aún no afirmamos un consenso confiable.'
                  : 'We do not confirm a reliable consensus yet.'}
            </p>
          </Card>

          <Card className="border-caramel/20 bg-caramel/5 p-6">
            <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.18em] text-caramel">
              <Sparkles size={16} /> {t('recipeDetail.nextSuggestedAdjustment')}
            </p>
            <h2 className="mt-3 text-xl font-extrabold text-espresso dark:text-warm">{adjustment.title}</h2>
            <p className="mt-2 text-sm leading-6 text-soft">{adjustment.reason}</p>
            <Link
              className={`${buttonVariants({ variant: 'accent' })} mt-5 w-full`}
              to={`/preparar/${log.id}`}
            >
              <RefreshCw size={16} /> {language === 'es' ? 'Preparar nuevamente' : 'Brew again'}
            </Link>
          </Card>

          <div className="grid gap-2">
            {log.activeBagId && (
              <>
                <Button variant="outline" onClick={() => void preferred()}>
                  <Check size={16} />{' '}
                  {language === 'es' ? 'Mi receta para este café' : 'My recipe for this coffee'}
                </Button>
                <Link className={buttonVariants({ variant: 'outline' })} to={`/bolsas/${log.activeBagId}`}>
                  {language === 'es' ? 'Ver viaje de calibración' : 'View calibration journey'}{' '}
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
            <ShareButton
              data={cafeLogToShareCardData(log, coffee)}
              variant="full"
              className="w-full justify-center"
            />
          </div>
        </aside>
      </div>
    </Page>
  )
}
