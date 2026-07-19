import { AlertTriangle, CheckCircle2, Coffee, GitBranchPlus, Settings2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/field'
import { systemRecipes } from '@/data/systemRecipes'
import {
  calculateRatio,
  compareRecipeEquipment,
  scaleRecipeStepsForWater,
} from '@/features/recipes'
import {
  createRecipeWithVersion,
  listBrewSetups,
  listUserEquipment,
  type RecipeDraftInput,
} from '@/features/recipes/repository'
import { listActiveBags } from '@/services/data'
import type {
  ActiveBag,
  BrewSetup,
  RecipeEquipmentRequirement,
  RecipeStep,
  RecipeStepType,
  SystemRecipe,
  SystemRecipeStep,
  UserEquipment,
} from '@/types'

const recipeStepType = (action: SystemRecipeStep['action']): RecipeStepType => {
  if (action === 'bloom') return 'bloom'
  if (
    action === 'add_water' ||
    action === 'pour' ||
    action === 'add_bypass' ||
    action === 'add_ice'
  )
    return 'pour'
  if (action === 'wait') return 'wait'
  if (action === 'swirl') return 'swirl'
  if (action === 'stir') return 'agitation'
  if (action === 'press') return 'immersion'
  if (action === 'open_valve') return 'release'
  if (action === 'drawdown') return 'drawdown'
  if (action === 'serve') return 'finish'
  if (action === 'prepare' || action === 'rinse_filter' || action === 'add_coffee') return 'prepare'
  return 'custom'
}

const toRecipeSteps = (steps: SystemRecipeStep[]): RecipeStep[] =>
  steps.map((step) => ({
    id: step.id,
    order: step.order,
    type: recipeStepType(step.action),
    title: step.title,
    instruction: step.instruction,
    targetStartSeconds: step.atSeconds,
    targetEndSeconds: step.endSeconds,
    targetDurationSeconds:
      step.endSeconds === undefined ? undefined : Math.max(0, step.endSeconds - step.atSeconds),
    targetEndMassGrams: step.targetTotalWaterG,
    targetDeltaMassGrams: step.waterAddedG,
    optional: step.optional,
  }))

export function SystemRecipeAdaptPage() {
  const { recipeId = '' } = useParams(),
    { user } = useAuth()
  const [params] = useSearchParams()

  const systemRecipe = useMemo(() => systemRecipes.find(r => r.id === recipeId), [recipeId])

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
  const { data: activeBags = [] } = useQuery({
    queryKey: ['active-bags', user?.uid],
    queryFn: () => listActiveBags(user!.uid),
    enabled: !!user,
  })

  if (!user)
    return (
      <Page eyebrow="Selección de receta" title="Cargando…" description="">
        <span className="sr-only">Cargando</span>
      </Page>
    )

  if (!systemRecipe)
    return (
      <Page
        eyebrow="Selección de receta"
        title="Receta no disponible"
        description="La receta del sistema no se encuentra."
      >
        <span className="sr-only">Sin receta</span>
      </Page>
    )

  return (
    <SystemRecipeAdaptContent
      key={`${systemRecipe.id}-${params.get('coffee') || ''}-${params.get('bag') || ''}-${params.get('setup') || ''}`}
      userId={user.uid}
      recipe={systemRecipe}
      equipment={equipment}
      setups={setups}
      activeBags={activeBags}
      targetCoffeeId={params.get('coffee') || ''}
      targetLotId={params.get('lot') || undefined}
      targetBagId={params.get('bag') || undefined}
      initialSetupId={params.get('setup') || undefined}
    />
  )
}

function SystemRecipeAdaptContent({
  userId,
  recipe,
  equipment,
  setups,
  activeBags,
  targetCoffeeId,
  targetLotId,
  targetBagId,
  initialSetupId,
}: {
  userId: string
  recipe: SystemRecipe
  equipment: UserEquipment[]
  setups: BrewSetup[]
  activeBags: ActiveBag[]
  targetCoffeeId: string
  targetLotId?: string
  targetBagId?: string
  initialSetupId?: string
}) {
  const navigate = useNavigate()
  const baseDose = recipe.doseG
  const baseWater = recipe.totalWaterG
  const baseTemp = recipe.temperatureC
  const [dose, setDose] = useState(baseDose),
    [water, setWater] = useState(baseWater),
    [temperature, setTemperature] = useState<number | undefined>(baseTemp)
  const [setupId, setSetupId] = useState(initialSetupId || ''),
    [error, setError] = useState(''),
    [savingVersion, setSavingVersion] = useState(false)

  // Coffee selection: prefer URL param, fallback to first active bag
  const [selectedBagId, setSelectedBagId] = useState(
    targetBagId || activeBags[0]?.id || '',
  )
  const selectedBag = activeBags.find((b) => b.id === selectedBagId)
  const resolvedCoffeeId = targetCoffeeId || selectedBag?.coffeeId || ''
  const resolvedLotId = targetLotId || selectedBag?.coffeeLotId
  const resolvedBagId = targetBagId || selectedBagId || undefined

  const defaultSetup = useMemo(
    () =>
      setups.find((item) => item.method === recipe.method && item.isDefaultForMethod) ||
      setups.find((item) => item.method === recipe.method),
    [setups, recipe.method],
  )
  const setup = setups.find((item) => item.id === (setupId || defaultSetup?.id))
  const requirements: RecipeEquipmentRequirement[] = []
  const comparison = compareRecipeEquipment(requirements, setup, equipment)
  const amountsChanged = dose !== baseDose || water !== baseWater || temperature !== baseTemp
  async function saveAdjustedVersion() {
    if (dose <= 0 || water <= 0) {
      setError('La dosis y el agua deben ser mayores que cero.')
      return
    }
    if (!resolvedCoffeeId) {
      setError('Debes seleccionar un café para crear tu versión.')
      return
    }

    setSavingVersion(true)
    setError('')
    try {
      const steps = scaleRecipeStepsForWater(toRecipeSteps(recipe.steps), baseWater, water)
      const summaryParts = []
      if (dose !== baseDose || water !== baseWater) {
        summaryParts.push(`dosis: ${baseDose} g/${baseWater} g → ${dose} g/${water} g`)
      }
      if (temperature !== baseTemp) {
        summaryParts.push(`temp: ${baseTemp ?? '—'} °C → ${temperature ?? '—'} °C`)
      }
      const summary = amountsChanged
        ? `Adaptado de receta oficial: ${recipe.title}. Ajuste de ${summaryParts.join(', ')}.`
        : `Derivado de receta oficial: ${recipe.title}.`

      const payload: RecipeDraftInput = {
        coffeeId: resolvedCoffeeId,
        coffeeLotId: resolvedLotId,
        activeBagId: resolvedBagId,
        title: `Mi ${recipe.title}`,
        description: recipe.shortDescription,
        objective: recipe.sensoryProfile.join(', ') || recipe.shortDescription,
        method: recipe.method,
        visibility: 'private',
        status: 'experimental',
        dose,
        water,
        temperature,
        time: recipe.targetTimeMaxSeconds,
        steps,
        equipmentRequirements: requirements,
        sourceEquipmentSnapshot: [],
        changeSummary: summary,
      }

      const nextParams = new URLSearchParams({ coffee: resolvedCoffeeId })
      if (resolvedBagId) nextParams.set('bag', resolvedBagId)
      if (resolvedLotId) nextParams.set('lot', resolvedLotId)
      if (setup?.id) nextParams.set('setup', setup.id)

      const result = await createRecipeWithVersion(userId, {
        ...payload,
        parentRecipeId: recipe.id,
        rootRecipeId: recipe.id,
        // we leave forkedFromVersionId empty since system recipes don't use version documents
      })
      navigate(`/recetas/${result.recipeId}/adaptar?${nextParams.toString()}`, { replace: true })

    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No pudimos guardar el ajuste.')
    } finally {
      setSavingVersion(false)
    }
  }

  return (
    <Page
      eyebrow="Receta Oficial"
      title="Ajusta la receta antes de preparar"
      description="Cambia dosis o agua aquí mismo. Se guardará una versión personal en brew.it.again(); la original oficial permanecerá intacta."
    >
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.16em] text-caramel">
              {recipe.title} por {recipe.sourceAuthor || recipe.sourceName}
            </p>
            <h2 className="mt-2 font-display text-2xl text-espresso">Cantidad para esta taza</h2>
          </div>
          <span className="rounded-full bg-mint px-3 py-1 text-sm font-bold text-leaf">
            Ratio 1:{calculateRatio(dose, water)}
          </span>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <Field label="Café (g)">
            <Input
              aria-label="Café (g)"
              type="number"
              min="0.1"
              step="0.1"
              value={dose}
              onChange={(event) => setDose(Number(event.target.value))}
            />
          </Field>
          <Field label="Agua (g)">
            <Input
              aria-label="Agua (g)"
              type="number"
              min="1"
              step="1"
              value={water}
              onChange={(event) => setWater(Number(event.target.value))}
            />
          </Field>
          <Field label="Temperatura (°C)">
            <Input
              aria-label="Temperatura (°C)"
              type="number"
              min="1"
              max="110"
              step="1"
              value={temperature ?? ''}
              onChange={(event) => setTemperature(event.target.value === '' ? undefined : Number(event.target.value))}
            />
          </Field>
        </div>
        <p className="mt-3 text-sm text-soft">
          Al cambiar el agua, los objetivos estructurados de cada vertido se escalan proporcionalmente.
        </p>
        {/* Coffee picker — shown when no coffee arrived via URL */}
        {!targetCoffeeId && (
          <div className="mt-5">
            <label className="grid gap-2 text-sm font-bold">
              <span className="flex items-center gap-1.5">
                <Coffee size={15} className="text-caramel" />
                ¿Con qué café vas a preparar?
              </span>
              {activeBags.length ? (
                <select
                  className="min-h-12 rounded-xl border border-espresso/15 bg-white px-4"
                  value={selectedBagId}
                  onChange={(e) => setSelectedBagId(e.target.value)}
                >
                  <option value="">— Elige un café —</option>
                  {activeBags
                    .filter((b) => b.status !== 'finished')
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.coffeeName} · {b.roasterName}
                      </option>
                    ))}
                </select>
              ) : (
                <p className="rounded-xl bg-cream px-4 py-3 text-sm text-soft">
                  No tienes bolsas activas.{' '}
                  <Link to="/mis-cafes" className="font-semibold text-caramel underline">
                    Agregar un café
                  </Link>
                </p>
              )}
            </label>
          </div>
        )}
        <Button
          className="mt-5 w-full sm:w-auto"
          variant="accent"
          disabled={savingVersion || !resolvedCoffeeId}
          onClick={() => void saveAdjustedVersion()}
        >
          <GitBranchPlus size={17} />
          {savingVersion ? 'Creando versión personal…' : 'Crear versión personal'}
        </Button>
        {!resolvedCoffeeId && (
          <p className="mt-2 text-xs text-soft">Elige un café arriba para continuar.</p>
        )}
      </Card>
      <Card className="mt-5 p-6">
        <label className="grid gap-2 text-sm font-bold">
          Configuración personal
          <select
            className="min-h-12 rounded-xl border border-espresso/15 bg-white px-4"
            value={setupId || defaultSetup?.id || ''}
            onChange={(event) => setSetupId(event.target.value)}
          >
            <option value="">Sin configuración</option>
            {setups.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name} · {item.method}
              </option>
            ))}
          </select>
        </label>
        {!setups.length && (
          <div className="mt-3 rounded-xl bg-cream p-4 text-sm text-soft">
            <p>Aún no tienes configuraciones. Puedes continuar sin equipo o agregar lo que usaste ahora.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} to="/mi-cafelog/equipo">
                Agregar equipo
              </Link>
              <Link
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
                to="/mi-cafelog/configuraciones"
              >
                Crear configuración
              </Link>
            </div>
          </div>
        )}
      </Card>
      <div className="mt-5 grid gap-3">
        {requirements.length ? (
          requirements.map((requirement) => {
            const result = comparison.matches.find((item) => item.requirementId === requirement.id)
            return (
              <Card className="flex items-start gap-3 p-4" key={requirement.id}>
                {result?.status === 'exact' ? (
                  <CheckCircle2 className="text-leaf" />
                ) : (
                  <AlertTriangle className="text-caramel" />
                )}
                <div>
                  <strong>
                    {requirement.type} ·{' '}
                    {[requirement.brand, requirement.model].filter(Boolean).join(' ') ||
                      'Requerimiento genérico'}
                  </strong>
                  <p className="text-sm text-soft">
                    {result?.status || 'unknown'}
                    {result?.note ? ` · ${result.note}` : ''}
                  </p>
                </div>
              </Card>
            )
          })
        ) : (
          <Card className="p-5 text-sm text-soft">
            La receta no declaró equipo específico. Se tratará como compatible, con información ausente
            visible.
          </Card>
        )}
      </div>
      <Card className="mt-5 p-6">
        <p className="flex items-center gap-2 font-extrabold">
          <Settings2 className="text-caramel" /> Resultado: {comparison.level}
        </p>
        {comparison.warnings.map((item) => (
          <p className="mt-2 text-sm text-soft" key={item}>
            {item}
          </p>
        ))}
        <p className="mt-3 text-sm text-soft">
          Si sustituyes el molino, deberás elegir tu ajuste. El sistema no convertirá clics entre modelos.
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-fruit/10 p-3 text-sm text-fruit">
            {error}
          </p>
        )}
        <p className="mt-5 rounded-xl bg-cream p-4 text-sm text-soft">
          Crea tu versión personal arriba para prepararla y conservar tus ajustes.
        </p>
      </Card>
    </Page>
  )
}
