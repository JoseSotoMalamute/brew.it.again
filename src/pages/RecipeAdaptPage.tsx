import { AlertTriangle, CheckCircle2, GitBranchPlus, Settings2 } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/field'
import {
  calculateRatio,
  compareRecipeEquipment,
  createBrewPlan,
  nextVersionLabel,
  scaleRecipeStepsForWater,
  stepsOf,
} from '@/features/recipes'
import {
  createRecipeVersion,
  createRecipeWithVersion,
  getRecipe,
  getRecipeVersion,
  listBrewSetups,
  listUserEquipment,
  saveBrewPlan,
  type RecipeDraftInput,
} from '@/features/recipes/repository'
import { listActiveBags, listCoffees } from '@/services/data'
import type { BrewSetup, Recipe, RecipeVersion, UserEquipment } from '@/types'

export function RecipeAdaptPage() {
  const { recipeId = '' } = useParams(),
    { user } = useAuth()
  const [params] = useSearchParams()
  const { data: recipe, isLoading } = useQuery({
    queryKey: ['recipe', recipeId],
    queryFn: () => getRecipe(recipeId),
  })
  const { data: version } = useQuery({
    queryKey: ['recipe-version', recipe?.currentVersionId],
    queryFn: () => getRecipeVersion(recipe!.currentVersionId!),
    enabled: !!recipe?.currentVersionId,
  })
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
  const { data: coffees = [] } = useQuery({ queryKey: ['coffees'], queryFn: listCoffees, staleTime: 300_000 })
  const { data: bags = [] } = useQuery({
    queryKey: ['active-bags', user?.uid],
    queryFn: () => listActiveBags(user!.uid),
    enabled: !!user,
  })

  if (isLoading || !user || (recipe && !version))
    return (
      <Page
        eyebrow="Selección de receta"
        title="Cargando receta…"
        description="Estamos recuperando su versión actual."
      >
        <span className="sr-only">Cargando</span>
      </Page>
    )
  if (!recipe || !version)
    return (
      <Page
        eyebrow="Selección de receta"
        title="Receta no disponible"
        description="La receta o su versión actual ya no está disponible."
      >
        <span className="sr-only">Sin receta</span>
      </Page>
    )

  return (
    <RecipeAdaptContent
      key={`${recipe.id}-${version.id}-${params.get('coffee') || ''}-${params.get('bag') || ''}-${params.get('setup') || ''}`}
      userId={user.uid}
      recipe={recipe}
      version={version}
      equipment={equipment}
      setups={setups}
      coffees={coffees}
      bags={bags}
      targetCoffeeId={params.get('coffee') || recipe.coffeeId}
      targetLotId={params.get('lot') || undefined}
      targetBagId={params.get('bag') || undefined}
      initialSetupId={params.get('setup') || undefined}
    />
  )
}

function RecipeAdaptContent({
  userId,
  recipe,
  version,
  equipment,
  setups,
  coffees,
  bags,
  targetCoffeeId,
  targetLotId,
  targetBagId,
  initialSetupId,
}: {
  userId: string
  recipe: Recipe
  version: RecipeVersion
  equipment: UserEquipment[]
  setups: BrewSetup[]
  coffees: any[]
  bags: any[]
  targetCoffeeId: string
  targetLotId?: string
  targetBagId?: string
  initialSetupId?: string
}) {
  const navigate = useNavigate(),
    client = useQueryClient()
  const baseDose = version.coffeeDoseGrams ?? version.parameters.coffeeDoseGrams
  const baseWater = version.totalWaterGrams ?? version.parameters.waterInputGrams
  const baseTemp = version.targetTemperatureC ?? version.parameters.waterTemperatureC
  const [dose, setDose] = useState<number>(baseDose),
    [water, setWater] = useState<number>(baseWater),
    [temperature, setTemperature] = useState<number | undefined>(baseTemp)
  const [coffeeId, setCoffeeId] = useState(targetCoffeeId)
  const [bagId, setBagId] = useState(targetBagId || '')
  const [lotId, setLotId] = useState(targetLotId || '')
  const [setupId, setSetupId] = useState(initialSetupId || ''),
    [error, setError] = useState(''),
    [saving, setSaving] = useState(false),
    [savingVersion, setSavingVersion] = useState(false)
  const defaultSetup = useMemo(
    () =>
      setups.find((item) => item.method === recipe.method && item.isDefaultForMethod) ||
      setups.find((item) => item.method === recipe.method),
    [setups, recipe.method],
  )
  const setup = setups.find((item) => item.id === (setupId || defaultSetup?.id))
  const requirements = version.equipmentRequirements ?? version.parameters.equipmentRequirements ?? []
  const comparison = compareRecipeEquipment(requirements, setup, equipment)
  const canVersionOriginal = recipe.authorId === userId && coffeeId === recipe.coffeeId
  const amountsChanged = dose !== baseDose || water !== baseWater || temperature !== baseTemp
  const needsPersonalVersion = amountsChanged || !canVersionOriginal
  const nextLabel = nextVersionLabel(version.versionLabel, false)

  async function saveAdjustedVersion() {
    if (Number(dose) <= 0 || Number(water) <= 0) {
      setError('La dosis y el agua deben ser mayores que cero.')
      return
    }
    if (!needsPersonalVersion) return
    setSavingVersion(true)
    setError('')
    try {
      const steps = scaleRecipeStepsForWater(stepsOf(version), baseWater, water)
      const summaryParts = []
      if (dose !== baseDose || water !== baseWater) {
        summaryParts.push(`${baseDose} g/${baseWater} g → ${dose} g/${water} g`)
      }
      if (temperature !== baseTemp) {
        summaryParts.push(`${baseTemp ?? '—'} °C → ${temperature ?? '—'} °C`)
      }
      const summary = `Ajuste rápido desde v${version.versionLabel || version.versionNumber}: ${summaryParts.join(', ') || 'sin cambios'}.`
      const payload: RecipeDraftInput = {
        coffeeId,
        coffeeLotId: lotId || (coffeeId === recipe.coffeeId ? recipe.coffeeLotId : undefined),
        activeBagId: bagId || (coffeeId === recipe.coffeeId ? recipe.activeBagId : undefined),
        title: recipe.title,
        description: recipe.description,
        objective: recipe.objective,
        method: recipe.method,
        visibility: canVersionOriginal && recipe.visibility !== 'unlisted' ? recipe.visibility : 'private',
        status: canVersionOriginal ? recipe.status : 'experimental',
        dose,
        water,
        temperature,
        time: version.targetTotalTimeSeconds ?? version.parameters.brewTimeSeconds,
        steps,
        equipmentRequirements: requirements,
        sourceEquipmentSnapshot: version.sourceEquipmentSnapshot ?? [],
        changeSummary: summary,
      }
      const nextParams = new URLSearchParams({ coffee: coffeeId })
      if (bagId) nextParams.set('bag', bagId)
      if (lotId) nextParams.set('lot', lotId)
      if (setup?.id) nextParams.set('setup', setup.id)
      if (canVersionOriginal) {
        await createRecipeVersion(userId, recipe.id, payload, version, nextLabel)
        await client.invalidateQueries({ queryKey: ['recipe', recipe.id] })
        navigate(`/recetas/${recipe.id}/adaptar?${nextParams.toString()}`, { replace: true })
      } else {
        const result = await createRecipeWithVersion(userId, {
          ...payload,
          parentRecipeId: recipe.id,
          rootRecipeId: recipe.rootRecipeId || recipe.id,
          forkedFromVersionId: version.id,
        })
        navigate(`/recetas/${result.recipeId}/adaptar?${nextParams.toString()}`, { replace: true })
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No pudimos guardar el ajuste.')
    } finally {
      setSavingVersion(false)
    }
  }

  async function prepare() {
    setSaving(true)
    setError('')
    try {
      const plan = createBrewPlan({
        id: crypto.randomUUID(),
        userId,
        recipe,
        version,
        activeBagId: bagId || recipe.activeBagId || undefined,
        setupId: setup?.id,
        mappings: comparison.matches,
        adaptedSteps: stepsOf(version),
      })
      await saveBrewPlan(plan)
      navigate(`/preparar/receta/${version.id}?plan=${plan.id}`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No pudimos crear la adaptación temporal.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Page
      eyebrow="Selección y ajuste"
      title="Ajusta la receta antes de preparar"
      description="Cambia dosis o agua aquí mismo. Se guardará una versión nueva; la versión seleccionada siempre permanece intacta."
    >
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.16em] text-caramel">
              {recipe.title} · v{version.versionLabel || version.versionNumber}
            </p>
            <h2 className="mt-2 font-display text-2xl text-espresso">Cantidad para esta taza</h2>
          </div>
          <span className="rounded-full bg-mint px-3 py-1 text-sm font-bold text-leaf">
            Ratio 1:{calculateRatio(Number(dose), Number(water))}
          </span>
        </div>

        <div className="mt-5 grid gap-4 border-b border-espresso/10 pb-5 sm:grid-cols-2">
          <Field label="Bolsa activa">
            <select
              aria-label="Bolsa activa"
              className="min-h-11 w-full rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-4 text-espresso dark:text-warm"
              value={bagId}
              onChange={(event) => {
                const nextBagId = event.target.value
                setBagId(nextBagId)
                if (nextBagId) {
                  const bag = bags.find((item) => item.id === nextBagId)
                  setCoffeeId(bag?.coffeeId || '')
                  setLotId(bag?.coffeeLotId || '')
                }
              }}
            >
              <option value="">Selecciona una bolsa</option>
              {bags.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.coffeeName} · {item.roasterName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Café a preparar">
            <select
              aria-label="Café"
              className="min-h-11 w-full rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-4 text-espresso dark:text-warm"
              value={coffeeId}
              onChange={(event) => {
                const nextCoffeeId = event.target.value
                setCoffeeId(nextCoffeeId)
                setBagId('')
                setLotId('')
              }}
            >
              <option value="">Selecciona un café</option>
              {coffees.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.roasterName}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <Field label="Café (g)">
            <Input
              aria-label="Café (g)"
              type="number"
              min="0.1"
              step="0.1"
              value={dose ?? ''}
              onChange={(event) => setDose(event.target.value === '' ? '' as any : Number(event.target.value))}
            />
          </Field>
          <Field label="Agua (g)">
            <Input
              aria-label="Agua (g)"
              type="number"
              min="1"
              step="1"
              value={water ?? ''}
              onChange={(event) => setWater(event.target.value === '' ? '' as any : Number(event.target.value))}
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
        <Button
          className="mt-5 w-full sm:w-auto"
          variant="accent"
          disabled={!needsPersonalVersion || savingVersion}
          onClick={() => void saveAdjustedVersion()}
        >
          <GitBranchPlus size={17} />
          {savingVersion
            ? 'Guardando versión…'
            : canVersionOriginal
              ? `Guardar como versión ${nextLabel}`
              : 'Crear versión personal'}
        </Button>
        {!needsPersonalVersion && (
          <p className="mt-2 text-xs text-soft">Cambia una cantidad para habilitar una nueva versión.</p>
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
            La versión no declaró equipo específico. Se tratará como compatible, con información ausente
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
        <Button
          className="mt-5 w-full"
          variant="accent"
          disabled={saving || savingVersion || needsPersonalVersion}
          onClick={() => void prepare()}
        >
          {needsPersonalVersion
            ? 'Guarda el ajuste para preparar'
            : saving
              ? 'Creando BrewPlan…'
              : 'Preparar esta versión'}
        </Button>
      </Card>
    </Page>
  )
}
