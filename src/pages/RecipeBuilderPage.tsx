import { ArrowDown, ArrowUp, Copy, Eye, Plus, Save, Trash2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
/* eslint-disable react-hooks/set-state-in-effect -- Hydrates an explicit version only after Firestore resolves it. */
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input, Textarea } from '@/components/ui/field'
import {
  calculateRatio,
  instantiateTemplate,
  nextVersionLabel,
  normalizeRecipeSteps,
  recipeTemplates,
  reorderRecipeSteps,
  validateRecipeSteps,
} from '@/features/recipes'
import {
  createRecipeVersion,
  createRecipeWithVersion,
  getRecipe,
  getRecipeVersion,
  listUserEquipment,
  type RecipeDraftInput,
} from '@/features/recipes/repository'
import { listActiveBags, listCoffees } from '@/services/data'
import type { RecipeStatus, RecipeStep } from '@/types'
import { useLanguage, Language } from '@/lib/i18n'
import { ALL_GRINDERS, type GrinderCatalogItem } from '@/data/grinderCatalog'

type Draft = RecipeDraftInput & { templateId: string }

const blankStep = (order: number, language: Language = 'es'): RecipeStep => ({
  id: crypto.randomUUID(),
  order,
  type: order === 1 ? 'bloom' : 'pour',
  title:
    order === 1
      ? language === 'es'
        ? 'Bloom'
        : 'Bloom'
      : language === 'es'
        ? `Vertido ${order}`
        : `Pour ${order}`,
  instruction: '',
  targetStartSeconds: 0,
  targetEndSeconds: 30,
  targetEndMassGrams: 0,
})

const empty: Draft = {
  coffeeId: '',
  title: '',
  objective: 'Mayor dulzor',
  description: '',
  method: 'V60',
  visibility: 'private',
  status: 'draft',
  dose: 15,
  water: 250,
  temperature: 92,
  time: 180,
  steps: [],
  templateId: 'v60-three',
}

export function RecipeBuilderPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { language, t } = useLanguage()

  const sourceRecipeId = params.get('recipe') || ''
  const sourceVersionId = params.get('version') || ''
  const fork = params.get('fork') === '1'
  const draftKey = `cafelog-recipe-draft-${user?.uid || 'guest'}-${sourceRecipeId || 'new'}`

  const [stage, setStage] = useState(1)
  const [grinderForm, setGrinderForm] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) || '{}')
      const grinderReq = saved.equipmentRequirements?.find((r: any) => r.type === 'grinder')
      const grinderSnapshot = saved.sourceEquipmentSnapshot?.find((s: any) => s.type === 'grinder')

      const initial = {
        userEquipmentId: grinderSnapshot?.userEquipmentId || '',
        catalogGrinderId: grinderSnapshot?.catalogGrinderId || '',
        isCustom: grinderSnapshot ? !grinderSnapshot.catalogGrinderId : true,
        brand: grinderSnapshot?.brand || grinderReq?.brand || '',
        model: grinderSnapshot?.model || grinderReq?.model || '',
        grindCategory: grinderSnapshot?.grindCategory || 'medium',
        zeroReference: grinderSnapshot?.zeroReference || '',
        rpm: grinderSnapshot?.grinderMetadata?.rpm ? String(grinderSnapshot.grinderMetadata.rpm) : '',
        gear: grinderSnapshot?.grinderMetadata?.gear ? String(grinderSnapshot.grinderMetadata.gear) : '',
        burrSet: grinderSnapshot?.grinderMetadata?.burrSet || '',
        redClix: grinderSnapshot?.grinderMetadata?.redClix || false,
        clicks: '',
        dial: '',
        macro: '',
        micro: '',
        namedStep: '',
        freeText: '',
        doseTime: '',
        doseWeight: '',
      }

      const rawSetting = grinderSnapshot?.grindSettingRaw || grinderReq?.grindSettingRaw || ''
      initial.freeText = rawSetting

      const catalogItem = initial.catalogGrinderId
        ? ALL_GRINDERS.find((g: GrinderCatalogItem) => g.id === initial.catalogGrinderId) || null
        : ALL_GRINDERS.find((g: GrinderCatalogItem) => (g.brand || '').toLowerCase() === (initial.brand || '').toLowerCase() && (g.model || '').toLowerCase() === (initial.model || '').toLowerCase()) || null;

      if (catalogItem) {
        initial.isCustom = false;
        initial.catalogGrinderId = catalogItem.id;
        initial.clicks = initial.redClix
          ? String(Number(rawSetting.match(/^(\d+)/)?.[1] || 0) / 2)
          : (rawSetting.match(/^(\d+)\s+clicks/)?.[1] || '');
        initial.macro = rawSetting.match(/^([A-Za-z0-9]+)(?=[A-Za-z])/)?.[1] || (rawSetting.match(/^(\d+)([A-Za-z]?)/)?.[1] || '');
        initial.micro = rawSetting.match(/[A-Za-z]$/)?.[0] || '';
        initial.namedStep = rawSetting.split(' · ')[0] || '';
        initial.dial = rawSetting.match(/Dial\s+([\d.]+)/)?.[1] || '';
        initial.doseTime = rawSetting.match(/([\d.]+)\s+seconds/)?.[1] || '';
        initial.doseWeight = rawSetting.match(/([\d.]+)\s+g/)?.[1] || '';
      }
      return initial
    } catch {
      return {
        userEquipmentId: '',
        catalogGrinderId: '',
        isCustom: true,
        brand: '',
        model: '',
        grindCategory: 'medium',
        clicks: '',
        dial: '',
        macro: '',
        micro: '',
        namedStep: '',
        freeText: '',
        doseTime: '',
        doseWeight: '',
        rpm: '',
        gear: '',
        burrSet: '',
        redClix: false,
        zeroReference: '',
      }
    }
  })

  function formatGrinderSetting(form: typeof grinderForm, catalogItem: GrinderCatalogItem | null) {
    if (!catalogItem || form.isCustom) {
      return form.freeText || '';
    }
    const parts: string[] = []
    const schema = catalogItem.settingSchema

    if (schema.grindInput === 'clicks') {
      if (form.clicks) {
        const finalClicks = form.redClix ? Number(form.clicks) * 2 : Number(form.clicks)
        parts.push(`${finalClicks} clicks`)
      }
    } else if (schema.grindInput === 'macro_micro') {
      if (form.macro && form.micro) {
        parts.push(`${form.macro}${form.micro}`)
      } else if (form.macro) {
        parts.push(form.macro)
      }
    } else if (schema.grindInput === 'named_steps') {
      if (form.namedStep) {
        parts.push(form.namedStep)
      }
    } else {
      // numeric_dial or stepless_dial
      if (form.dial) {
        parts.push(`Dial ${form.dial}`)
      }
    }

    if (schema.doseControl === 'timer_seconds' && form.doseTime) {
      parts.push(`${form.doseTime} seconds`)
    } else if (schema.doseControl === 'weight_grams' && form.doseWeight) {
      parts.push(`${form.doseWeight} g`)
    }

    if (schema.supportsRpm && form.rpm) {
      parts.push(`${form.rpm} RPM`)
    }

    if (schema.supportsGear && form.gear) {
      parts.push(`Gear ${form.gear}`)
    }

    if (form.burrSet) {
      parts.push(form.burrSet)
    }

    return parts.join(' · ')
  }

  const updateGrinderInDraft = (formVal: typeof grinderForm) => {
    const catalogItem = formVal.catalogGrinderId
      ? ALL_GRINDERS.find((g: GrinderCatalogItem) => g.id === formVal.catalogGrinderId) || null
      : ALL_GRINDERS.find((g: GrinderCatalogItem) => (g.brand || '').toLowerCase() === (formVal.brand || '').toLowerCase() && (g.model || '').toLowerCase() === (formVal.model || '').toLowerCase()) || null;

    const finalSetting = formatGrinderSetting(formVal, catalogItem);

    const baseReqs = (draft.equipmentRequirements || []).filter(r => r.type !== 'grinder');
    if (formVal.brand && formVal.model) {
      baseReqs.push({
        id: crypto.randomUUID(),
        type: 'grinder',
        brand: formVal.brand,
        model: formVal.model,
        grindSettingRaw: finalSetting,
        required: false,
        adjustmentSystem: catalogItem ? catalogItem.adjustmentType : undefined,
      });
    }

    const baseSnapshots = (draft.sourceEquipmentSnapshot || []).filter(s => s.type !== 'grinder');
    if (formVal.brand && formVal.model) {
      baseSnapshots.push({
        id: crypto.randomUUID(),
        type: 'grinder',
        brand: formVal.brand,
        model: formVal.model,
        grindSettingRaw: finalSetting,
        required: false,
        adjustmentSystem: catalogItem ? catalogItem.adjustmentType : undefined,
        userEquipmentId: formVal.userEquipmentId || undefined,
        catalogGrinderId: formVal.catalogGrinderId || undefined,
        grindCategory: formVal.grindCategory,
        zeroReference: formVal.zeroReference,
        grinderMetadata: {
          rpm: formVal.rpm ? Number(formVal.rpm) : undefined,
          gear: formVal.gear ? Number(formVal.gear) : undefined,
          burrSet: formVal.burrSet || undefined,
          redClix: formVal.redClix || undefined,
        }
      });
    }

    setDraft(current => ({
      ...current,
      equipmentRequirements: baseReqs,
      sourceEquipmentSnapshot: baseSnapshots,
    }));
  };

  function validateGrinderForm() {
    const errors: string[] = []
    if (!grinderForm.brand && !grinderForm.model) {
      return { isValid: true, errors }
    }

    if (grinderForm.clicks) {
      const val = Number(grinderForm.clicks)
      if (isNaN(val) || val <= 0) {
        errors.push(language === 'es' ? 'Los clicks deben ser un número positivo.' : 'Clicks must be a positive number.')
      }
    }

    if (grinderForm.dial) {
      const val = Number(grinderForm.dial)
      if (isNaN(val) || val <= 0) {
        errors.push(language === 'es' ? 'El dial debe ser un número positivo.' : 'Dial must be a positive number.')
      }
    }

    if (grinderForm.macro || grinderForm.micro) {
      if (!grinderForm.macro || !grinderForm.micro) {
        errors.push(language === 'es' ? 'Debes indicar tanto macro como micro.' : 'You must specify both macro and micro.')
      }
    }

    if (grinderForm.doseTime) {
      const val = Number(grinderForm.doseTime)
      if (isNaN(val) || val <= 0) {
        errors.push(language === 'es' ? 'El tiempo de molienda debe ser un número positivo.' : 'Grind time must be a positive number.')
      }
    }

    if (grinderForm.doseWeight) {
      const val = Number(grinderForm.doseWeight)
      if (isNaN(val) || val <= 0) {
        errors.push(language === 'es' ? 'El peso de la dosis debe ser un número positivo.' : 'Dose weight must be a positive number.')
      }
    }

    if (grinderForm.rpm) {
      const val = Number(grinderForm.rpm)
      if (isNaN(val) || val < 100 || val > 3000) {
        errors.push(language === 'es' ? 'Las RPM deben estar en un rango razonable (100 - 3000).' : 'RPM must be in a reasonable range (100 - 3000).')
      }
    }

    if (grinderForm.gear) {
      if (grinderForm.gear !== '1' && grinderForm.gear !== '2') {
        errors.push(language === 'es' ? 'La marcha seleccionada no es válida.' : 'Selected gear is not valid.')
      }
    }

    if (grinderForm.brand.length > 50 || grinderForm.model.length > 50 || grinderForm.burrSet.length > 50 || grinderForm.zeroReference.length > 100 || grinderForm.freeText.length > 100) {
      errors.push(language === 'es' ? 'Alguno de los textos es demasiado largo (máximo 50-100 caracteres).' : 'Some text is too long (maximum 50-100 characters).')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }
  const [draft, setDraft] = useState<Draft>(() => {
    try {
      return {
        ...empty,
        ...JSON.parse(localStorage.getItem(draftKey) || '{}'),
        coffeeId: params.get('coffee') || JSON.parse(localStorage.getItem(draftKey) || '{}').coffeeId || '',
        activeBagId: params.get('bag') || undefined,
      }
    } catch {
      return {
        ...empty,
        coffeeId: params.get('coffee') || '',
        activeBagId: params.get('bag') || undefined,
      }
    }
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const { data: coffees = [] } = useQuery({ queryKey: ['coffees'], queryFn: listCoffees, staleTime: 300_000 })
  const { data: bags = [] } = useQuery({
    queryKey: ['active-bags', user?.uid],
    queryFn: () => listActiveBags(user!.uid),
    enabled: !!user,
  })
  const { data: userEquipment = [] } = useQuery({
    queryKey: ['user-equipment', user?.uid],
    queryFn: () => listUserEquipment(user!.uid),
    enabled: !!user,
  })
  const { data: sourceRecipe } = useQuery({
    queryKey: ['recipe', sourceRecipeId],
    queryFn: () => getRecipe(sourceRecipeId),
    enabled: !!sourceRecipeId,
  })
  const versionId = sourceVersionId || sourceRecipe?.currentVersionId || ''
  const { data: sourceVersion } = useQuery({
    queryKey: ['recipe-version', versionId],
    queryFn: () => getRecipeVersion(versionId),
    enabled: !!versionId,
  })

  useEffect(() => {
    localStorage.setItem(draftKey, JSON.stringify(draft))
  }, [draft, draftKey])

  useEffect(() => {
    if (!sourceRecipe || !sourceVersion || localStorage.getItem(`${draftKey}-loaded`)) return

    const grinderReq = sourceVersion.equipmentRequirements?.find((r) => r.type === 'grinder')
    const grinderSnapshot = sourceVersion.sourceEquipmentSnapshot?.find((s) => s.type === 'grinder')

    const initialGrinderForm = {
      userEquipmentId: grinderSnapshot?.userEquipmentId || '',
      catalogGrinderId: grinderSnapshot?.catalogGrinderId || '',
      isCustom: grinderSnapshot ? !grinderSnapshot.catalogGrinderId : true,
      brand: grinderSnapshot?.brand || grinderReq?.brand || '',
      model: grinderSnapshot?.model || grinderReq?.model || '',
      grindCategory: grinderSnapshot?.grindCategory || 'medium',
      zeroReference: grinderSnapshot?.zeroReference || '',
      rpm: grinderSnapshot?.grinderMetadata?.rpm ? String(grinderSnapshot.grinderMetadata.rpm) : '',
      gear: grinderSnapshot?.grinderMetadata?.gear ? String(grinderSnapshot.grinderMetadata.gear) : '',
      burrSet: grinderSnapshot?.grinderMetadata?.burrSet || '',
      redClix: grinderSnapshot?.grinderMetadata?.redClix || false,
      clicks: '',
      dial: '',
      macro: '',
      micro: '',
      namedStep: '',
      freeText: '',
      doseTime: '',
      doseWeight: '',
    }

    const rawSetting = grinderSnapshot?.grindSettingRaw || grinderReq?.grindSettingRaw || ''
    initialGrinderForm.freeText = rawSetting

    const catalogItem = initialGrinderForm.catalogGrinderId
      ? ALL_GRINDERS.find((g: GrinderCatalogItem) => g.id === initialGrinderForm.catalogGrinderId) || null
      : ALL_GRINDERS.find((g: GrinderCatalogItem) => (g.brand || '').toLowerCase() === (initialGrinderForm.brand || '').toLowerCase() && (g.model || '').toLowerCase() === (initialGrinderForm.model || '').toLowerCase()) || null;

    if (catalogItem) {
      initialGrinderForm.isCustom = false;
      initialGrinderForm.catalogGrinderId = catalogItem.id;
      initialGrinderForm.clicks = initialGrinderForm.redClix
        ? String(Number(rawSetting.match(/^(\d+)/)?.[1] || 0) / 2)
        : (rawSetting.match(/^(\d+)\s+clicks/)?.[1] || '');
      initialGrinderForm.macro = rawSetting.match(/^([A-Za-z0-9]+)(?=[A-Za-z])/)?.[1] || (rawSetting.match(/^(\d+)([A-Za-z]?)/)?.[1] || '');
      initialGrinderForm.micro = rawSetting.match(/[A-Za-z]$/)?.[0] || '';
      initialGrinderForm.namedStep = rawSetting.split(' · ')[0] || '';
      initialGrinderForm.dial = rawSetting.match(/Dial\s+([\d.]+)/)?.[1] || '';
      initialGrinderForm.doseTime = rawSetting.match(/([\d.]+)\s+seconds/)?.[1] || '';
      initialGrinderForm.doseWeight = rawSetting.match(/([\d.]+)\s+g/)?.[1] || '';
    }

    setGrinderForm(initialGrinderForm)

    setDraft((current) => ({
      ...current,
      coffeeId: sourceRecipe.coffeeId,
      coffeeLotId: sourceRecipe.coffeeLotId,
      title: sourceRecipe.title,
      objective: sourceRecipe.objective,
      description: sourceRecipe.description || '',
      method: sourceRecipe.method,
      visibility: sourceRecipe.visibility === 'unlisted' ? 'private' : sourceRecipe.visibility,
      status: sourceRecipe.status,
      dose: sourceVersion.coffeeDoseGrams ?? sourceVersion.parameters.coffeeDoseGrams,
      water: sourceVersion.totalWaterGrams ?? sourceVersion.parameters.waterInputGrams,
      temperature: sourceVersion.targetTemperatureC ?? sourceVersion.parameters.waterTemperatureC,
      time: sourceVersion.targetTotalTimeSeconds ?? sourceVersion.parameters.brewTimeSeconds,
      steps: sourceVersion.steps ?? sourceVersion.parameters.steps ?? [],
      equipmentRequirements: sourceVersion.equipmentRequirements ?? [],
      sourceEquipmentSnapshot: sourceVersion.sourceEquipmentSnapshot ?? [],
    }))
    localStorage.setItem(`${draftKey}-loaded`, '1')
  }, [sourceRecipe, sourceVersion, draftKey])

  const ratio = calculateRatio(draft.dose, draft.water)
  const steps = normalizeRecipeSteps(draft.steps ?? [])
  const validation = validateRecipeSteps(steps, draft.water)
  const grinderVal = validateGrinderForm()
  const canContinue =
    stage === 1
      ? !!draft.coffeeId && draft.title.trim().length >= 2 && draft.objective.trim().length >= 2
      : stage === 2
        ? draft.dose > 0 && draft.water > 0
        : stage === 3
          ? !validation.length
          : stage === 4
            ? grinderVal.isValid
            : true

  const stepProgressLabels =
    language === 'es'
      ? ['Identidad', 'Base', 'Pasos', 'Equipo', 'Vista previa']
      : ['Identity', 'Base', 'Steps', 'Gear', 'Preview']

  const objectiveOptions =
    language === 'es'
      ? [
          'Mayor dulzor',
          'Mayor claridad',
          'Más cuerpo',
          'Balanceada',
          'Frutal e intensa',
          'Baja acidez',
          'Extracción rápida',
          'Receta de viaje',
        ]
      : [
          'More sweetness',
          'More clarity',
          'More body',
          'Balanced',
          'Fruity & intense',
          'Low acidity',
          'Fast extraction',
          'Travel recipe',
        ]

  function useTemplate() {
    const result = instantiateTemplate(draft.templateId, draft.dose)
    setDraft({
      ...draft,
      method: result.template.method,
      dose: result.dose,
      water: result.water,
      steps: result.steps,
    })
  }

  function updateStep(index: number, changes: Partial<RecipeStep>) {
    const next = [...steps]
    next[index] = { ...next[index]!, ...changes }
    setDraft({ ...draft, steps: normalizeRecipeSteps(next) })
  }

  async function save(status: RecipeStatus) {
    if (!user || !draft.coffeeId || !draft.title.trim() || validation.length) return
    setSaving(true)
    setError('')
    try {
      const payload = {
        ...draft,
        status,
        changeSummary:
          draft.changeSummary?.trim() ||
          (sourceRecipe
            ? language === 'es'
              ? 'Ajuste de parámetros y pasos.'
              : 'Parameter and steps adjustment.'
            : language === 'es'
              ? 'Primera versión.'
              : 'First version.'),
        steps,
      }
      const shouldFork = fork || (sourceRecipe && draft.coffeeId !== sourceRecipe.coffeeId)
      const result =
        sourceRecipe && sourceVersion && !shouldFork
          ? {
              recipeId: sourceRecipe.id,
              versionId: await createRecipeVersion(
                user.uid,
                sourceRecipe.id,
                payload,
                sourceVersion,
                nextVersionLabel(
                  sourceVersion.versionLabel,
                  steps.length !== (sourceVersion.steps ?? sourceVersion.parameters.steps ?? []).length,
                ),
              ),
            }
          : await createRecipeWithVersion(user.uid, {
              ...payload,
              ...(sourceRecipe
                ? {
                    parentRecipeId: sourceRecipe.id,
                    rootRecipeId: sourceRecipe.rootRecipeId || sourceRecipe.id,
                    forkedFromVersionId: sourceVersion?.id,
                  }
                : {}),
            })
      localStorage.removeItem(draftKey)
      localStorage.removeItem(`${draftKey}-loaded`)
      navigate(`/recetas/${result.recipeId}`)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : language === 'es'
            ? 'No pudimos guardar la receta.'
            : 'Could not save recipe.',
      )
    } finally {
      setSaving(false)
    }
  }

  const userGrinders = userEquipment.filter((e) => e.type === 'grinder')

  const selectedCatalogItem = grinderForm.catalogGrinderId
    ? ALL_GRINDERS.find((g: GrinderCatalogItem) => g.id === grinderForm.catalogGrinderId) || null
    : ALL_GRINDERS.find((g: GrinderCatalogItem) => (g.brand || '').toLowerCase() === (grinderForm.brand || '').toLowerCase() && (g.model || '').toLowerCase() === (grinderForm.model || '').toLowerCase()) || null;

  return (
    <Page
      narrow
      eyebrow={
        fork
          ? t('recipeBuilder.derivativeVersion')
          : sourceRecipe
            ? language === 'es'
              ? 'Nueva versión'
              : 'New version'
            : language === 'es'
              ? 'Constructor de recetas'
              : 'Recipe builder'
      }
      title={
        sourceRecipe
          ? `${fork ? (language === 'es' ? 'Adaptar' : 'Adapt') : language === 'es' ? 'Mejorar' : 'Improve'} ${
              sourceRecipe.title
            }`
          : language === 'es'
            ? 'Construye tu receta'
            : 'Build your recipe'
      }
      description={
        language === 'es'
          ? 'Pocos campos, cálculos automáticos y una vista previa igual al protocolo que prepararás.'
          : 'Few fields, automatic calculations and a preview matching the protocol you will brew.'
      }
    >
      <ol className="mb-7 grid grid-cols-5 gap-1" aria-label={language === 'es' ? 'Progreso' : 'Progress'}>
        {stepProgressLabels.map((label, index) => (
          <li
            key={label}
            className={`rounded-lg px-2 py-2 text-center text-[11px] font-bold transition ${
              stage === index + 1
                ? 'bg-caramel text-white'
                : 'bg-espresso/5 dark:bg-white/5 text-soft dark:text-warm/60'
            }`}
          >
            {index + 1}
            <span className="hidden sm:inline"> · {label}</span>
          </li>
        ))}
      </ol>
      <Card className="p-5 md:p-7">
        {stage === 1 && (
          <div className="grid gap-5">
            <Field label={language === 'es' ? 'Café o bolsa' : 'Coffee or bag'}>
              <select
                className="min-h-11 rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-4 text-espresso dark:text-warm"
                value={draft.activeBagId || draft.coffeeId}
                onChange={(event) => {
                  const bag = bags.find((item) => item.id === event.target.value)
                  setDraft({
                    ...draft,
                    activeBagId: bag?.id,
                    coffeeId: bag?.coffeeId || event.target.value,
                    coffeeLotId: bag?.coffeeLotId,
                  })
                }}
              >
                <option value="">{language === 'es' ? 'Selecciona' : 'Select'}</option>
                {bags.length > 0 && (
                  <optgroup label={language === 'es' ? 'Mis bolsas' : 'My bags'}>
                    {bags.map((bag) => (
                      <option key={bag.id} value={bag.id}>
                        {bag.coffeeName} · {bag.roasterName}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label={language === 'es' ? 'Catálogo' : 'Catalogue'}>
                  {coffees.map((coffee) => (
                    <option key={coffee.id} value={coffee.id}>
                      {coffee.name} · {coffee.roasterName}
                    </option>
                  ))}
                </optgroup>
              </select>
            </Field>

            <Field label={t('recipeBuilder.titleLabel')}>
              <Input
                value={draft.title}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                placeholder={t('recipeBuilder.titlePlaceholder')}
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={language === 'es' ? 'Método' : 'Method'}>
                <Input
                  value={draft.method}
                  onChange={(event) => setDraft({ ...draft, method: event.target.value })}
                />
              </Field>
              <Field label={t('recipeBuilder.objectiveLabel')}>
                <select
                  className="min-h-11 rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-4 text-espresso dark:text-warm"
                  value={draft.objective}
                  onChange={(event) => setDraft({ ...draft, objective: event.target.value })}
                >
                  {objectiveOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label={language === 'es' ? 'Descripción (opcional)' : 'Description (optional)'}>
              <Textarea
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              />
            </Field>
          </div>
        )}

        {stage === 2 && (
          <div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={language === 'es' ? 'Dosis (g)' : 'Dose (g)'}>
                <Input
                  type="number"
                  step="0.1"
                  value={draft.dose ?? ''}
                  onChange={(event) =>
                    setDraft({ ...draft, dose: event.target.value === '' ? '' as any : Number(event.target.value) })
                  }
                />
              </Field>
              <Field label={language === 'es' ? 'Agua total (g)' : 'Total water (g)'}>
                <Input
                  type="number"
                  value={draft.water ?? ''}
                  onChange={(event) =>
                    setDraft({ ...draft, water: event.target.value === '' ? '' as any : Number(event.target.value) })
                  }
                />
              </Field>
              <Field label={language === 'es' ? 'Ratio calculado' : 'Calculated ratio'}>
                <Input readOnly value={`1:${ratio || '—'}`} />
              </Field>
              <Field label={language === 'es' ? 'Temperatura (°C)' : 'Temperature (°C)'}>
                <Input
                  type="number"
                  value={draft.temperature ?? ''}
                  onChange={(event) =>
                    setDraft({ ...draft, temperature: event.target.value === '' ? undefined : Number(event.target.value) })
                  }
                />
              </Field>
              <Field label={language === 'es' ? 'Tiempo objetivo (s)' : 'Target time (s)'}>
                <Input
                  type="number"
                  value={draft.time ?? ''}
                  onChange={(event) => setDraft({ ...draft, time: event.target.value === '' ? undefined : Number(event.target.value) })}
                />
              </Field>
            </div>

            <div className="mt-7 rounded-2xl bg-mint dark:bg-leaf/10 p-5 text-espresso dark:text-warm">
              <p className="text-sm font-extrabold text-leaf dark:text-[#8AC294]">
                {language === 'es'
                  ? 'Partir desde una plantilla editable'
                  : 'Start from an editable template'}
              </p>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <select
                  className="min-h-11 flex-1 rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-4 text-espresso dark:text-warm"
                  value={draft.templateId}
                  onChange={(event) => setDraft({ ...draft, templateId: event.target.value })}
                >
                  {recipeTemplates.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <Button type="button" variant="outline" onClick={useTemplate}>
                  {language === 'es' ? 'Usar plantilla' : 'Use template'}
                </Button>
              </div>
              <p className="mt-2 text-xs text-soft">
                {language === 'es'
                  ? 'Es un punto de partida, no una receta universal.'
                  : 'It is a starting point, not a universal recipe.'}
              </p>
            </div>
          </div>
        )}

        {stage === 3 && (
          <div>
            <div className="flex items-center">
              <div>
                <h2 className="font-display text-2xl text-espresso dark:text-warm">
                  {language === 'es' ? 'Línea de tiempo' : 'Timeline'}
                </h2>
                <p className="mt-1 text-sm text-soft">
                  {language === 'es'
                    ? 'Masas, deltas, duración y caudal se recalculan automáticamente.'
                    : 'Masses, deltas, duration and flow rate recalculate automatically.'}
                </p>
              </div>
              <Button
                className="ml-auto"
                size="sm"
                type="button"
                onClick={() =>
                  setDraft({ ...draft, steps: [...steps, blankStep(steps.length + 1, language)] })
                }
              >
                <Plus size={15} /> {language === 'es' ? 'Paso' : 'Step'}
              </Button>
            </div>

            <div className="mt-5 grid gap-3">
              {steps.map((step, index) => (
                <StepEditor
                  key={step.id}
                  step={step}
                  index={index}
                  total={steps.length}
                  onChange={(changes) => updateStep(index, changes)}
                  onMove={(to) => setDraft({ ...draft, steps: reorderRecipeSteps(steps, index, to) })}
                  onDuplicate={() => {
                    const next = [...steps]
                    next.splice(index + 1, 0, { ...step, id: crypto.randomUUID() })
                    setDraft({ ...draft, steps: normalizeRecipeSteps(next) })
                  }}
                  onDelete={() =>
                    setDraft({
                      ...draft,
                      steps: normalizeRecipeSteps(steps.filter((_, itemIndex) => itemIndex !== index)),
                    })
                  }
                  language={language}
                />
              ))}
            </div>
            {validation.length > 0 && (
              <ul className="mt-4 rounded-xl bg-fruit/10 p-4 text-sm text-fruit">
                {validation.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {stage === 4 && (
          <div>
            <h2 className="font-display text-2xl text-espresso dark:text-warm">
              {language === 'es' ? 'Equipo (opcional)' : 'Gear (optional)'}
            </h2>
            <p className="mt-2 text-sm leading-6 text-soft">
              {language === 'es'
                ? 'La receta se puede guardar sin equipo. Si registras lo que usas, lo propondremos al preparar y conservaremos marca, modelo y referencia de molienda.'
                : 'You can save the recipe without gear. If you record what you use, we will suggest it when brewing and preserve its brand, model and grind reference.'}
            </p>

            <div className="mt-6 space-y-4">
              <Field label={language === 'es' ? 'Molino de la receta' : 'Recipe grinder'}>
                <select
                  className="min-h-11 w-full rounded-xl border border-espresso/15 bg-white px-4 dark:border-white/10 dark:bg-white/5 text-espresso dark:text-warm"
                  value={grinderForm.userEquipmentId || (grinderForm.brand || grinderForm.model ? 'custom' : '')}
                  onChange={(e) => {
                    const gid = e.target.value
                    if (gid === 'custom') {
                      const newForm = {
                        userEquipmentId: '',
                        catalogGrinderId: '',
                        isCustom: true,
                        brand: '',
                        model: '',
                        grindCategory: 'medium',
                        clicks: '',
                        dial: '',
                        macro: '',
                        micro: '',
                        namedStep: '',
                        freeText: '',
                        doseTime: '',
                        doseWeight: '',
                        rpm: '',
                        gear: '',
                        burrSet: '',
                        redClix: false,
                        zeroReference: '',
                      }
                      setGrinderForm(newForm)
                      updateGrinderInDraft(newForm)
                    } else if (gid) {
                      const selected = userGrinders.find(g => g.id === gid)
                      if (selected) {
                        const rawSetting = selected.defaultSetting || ''
                        const newForm = {
                          userEquipmentId: selected.id,
                          catalogGrinderId: selected.catalogGrinderId || '',
                          isCustom: !selected.catalogGrinderId,
                          brand: selected.brand || '',
                          model: selected.model || '',
                          grindCategory: 'medium',
                          zeroReference: selected.zeroReference || '',
                          rpm: selected.grinderMetadata?.rpm ? String(selected.grinderMetadata.rpm) : '',
                          gear: selected.grinderMetadata?.gear ? String(selected.grinderMetadata.gear) : '',
                          burrSet: selected.grinderMetadata?.burrSet || '',
                          redClix: selected.grinderMetadata?.redClix || false,
                          clicks: selected.grinderMetadata?.redClix
                            ? String(Number(rawSetting.match(/^(\d+)/)?.[1] || 0) / 2)
                            : (rawSetting.match(/^(\d+)\s+clicks/)?.[1] || ''),
                          macro: rawSetting.match(/^([A-Za-z0-9]+)(?=[A-Za-z])/)?.[1] || (rawSetting.match(/^(\d+)([A-Za-z]?)/)?.[1] || ''),
                          micro: rawSetting.match(/[A-Za-z]$/)?.[0] || '',
                          namedStep: rawSetting.split(' · ')[0] || '',
                          dial: rawSetting.match(/Dial\s+([\d.]+)/)?.[1] || '',
                          doseTime: rawSetting.match(/([\d.]+)\s+seconds/)?.[1] || '',
                          doseWeight: rawSetting.match(/([\d.]+)\s+g/)?.[1] || '',
                          freeText: rawSetting,
                        }
                        setGrinderForm(newForm)
                        updateGrinderInDraft(newForm)
                      }
                    } else {
                      const newForm = {
                        userEquipmentId: '',
                        catalogGrinderId: '',
                        isCustom: false,
                        brand: '',
                        model: '',
                        grindCategory: 'medium',
                        clicks: '',
                        dial: '',
                        macro: '',
                        micro: '',
                        namedStep: '',
                        freeText: '',
                        doseTime: '',
                        doseWeight: '',
                        rpm: '',
                        gear: '',
                        burrSet: '',
                        redClix: false,
                        zeroReference: '',
                      }
                      setGrinderForm(newForm)
                      updateGrinderInDraft(newForm)
                    }
                  }}
                >
                  <option value="">{language === 'es' ? 'Ninguno' : 'None'}</option>
                  <option value="custom">{language === 'es' ? 'Molino personalizado' : 'Custom grinder'}</option>
                  {userGrinders.map((g) => {
                    const name = g.nickname || `${g.brand} ${g.model}`.trim()
                    return (
                      <option key={g.id} value={g.id}>
                        {name} {g.defaultSetting ? `(${g.defaultSetting})` : ''}
                      </option>
                    )
                  })}
                </select>
              </Field>

              {grinderForm.isCustom && (
                <div className="grid grid-cols-2 gap-4">
                  <Field label={language === 'es' ? 'Marca' : 'Brand'}>
                    <Input
                      value={grinderForm.brand}
                      onChange={(e) => {
                        const newForm = { ...grinderForm, brand: e.target.value }
                        setGrinderForm(newForm)
                        updateGrinderInDraft(newForm)
                      }}
                      placeholder="Ej. Comandante"
                    />
                  </Field>
                  <Field label={language === 'es' ? 'Modelo' : 'Model'}>
                    <Input
                      value={grinderForm.model}
                      onChange={(e) => {
                        const newForm = { ...grinderForm, model: e.target.value }
                        setGrinderForm(newForm)
                        updateGrinderInDraft(newForm)
                      }}
                      placeholder="Ej. C40"
                    />
                  </Field>
                </div>
              )}

              {(grinderForm.brand || grinderForm.model) && (
                <Field label={t('recipeBuilder.generalGrindSize') || (language === 'es' ? 'Molienda general' : 'General grind size')}>
                  <select
                    className="min-h-11 w-full rounded-xl border border-espresso/15 bg-white px-4 dark:border-white/10 dark:bg-white/5 text-espresso dark:text-warm"
                    value={grinderForm.grindCategory}
                    onChange={(e) => {
                      const newForm = { ...grinderForm, grindCategory: e.target.value }
                      setGrinderForm(newForm)
                      updateGrinderInDraft(newForm)
                    }}
                  >
                    <option value="extra_fine">{language === 'es' ? 'Extra fina' : 'Extra fine'}</option>
                    <option value="fine">{language === 'es' ? 'Fina' : 'Fine'}</option>
                    <option value="medium_fine">{language === 'es' ? 'Media-fina' : 'Medium-fine'}</option>
                    <option value="medium">{language === 'es' ? 'Media' : 'Medium'}</option>
                    <option value="medium_coarse">{language === 'es' ? 'Media-gruesa' : 'Medium-coarse'}</option>
                    <option value="coarse">{language === 'es' ? 'Gruesa' : 'Coarse'}</option>
                    <option value="very_coarse">{language === 'es' ? 'Muy gruesa' : 'Very coarse'}</option>
                  </select>
                </Field>
              )}

              {selectedCatalogItem && (
                <div className="grid gap-4 mt-2">
                  {selectedCatalogItem.settingSchema.grindInput === 'clicks' && (
                    <Field
                      label={language === 'es' ? 'Clicks' : 'Clicks'}
                      hint={selectedCatalogItem.settingSchema.example}
                    >
                      <div className="flex gap-2 items-center">
                        <Input
                          type="number"
                          value={grinderForm.clicks}
                          onChange={(e) => {
                            const newForm = { ...grinderForm, clicks: e.target.value }
                            setGrinderForm(newForm)
                            updateGrinderInDraft(newForm)
                          }}
                          placeholder="22"
                        />
                        {selectedCatalogItem.id === 'manual-comandante-c40-mk4' && (
                          <label className="flex items-center gap-1.5 text-xs font-bold shrink-0 cursor-pointer">
                            <input
                              type="checkbox"
                              className="rounded border-espresso/15 text-accent focus:ring-accent"
                              checked={grinderForm.redClix}
                              onChange={(e) => {
                                const newForm = { ...grinderForm, redClix: e.target.checked }
                                setGrinderForm(newForm)
                                updateGrinderInDraft(newForm)
                              }}
                            />
                            <span>Red Clix</span>
                          </label>
                        )}
                      </div>
                    </Field>
                  )}

                  {selectedCatalogItem.settingSchema.grindInput === 'macro_micro' && (
                    <div className="grid grid-cols-2 gap-2">
                      <Field label={language === 'es' ? 'Macro' : 'Macro'}>
                        <Input
                          value={grinderForm.macro}
                          onChange={(e) => {
                            const newForm = { ...grinderForm, macro: e.target.value }
                            setGrinderForm(newForm)
                            updateGrinderInDraft(newForm)
                          }}
                          placeholder="13"
                        />
                      </Field>
                      <Field label={language === 'es' ? 'Micro' : 'Micro'}>
                        <Input
                          value={grinderForm.micro}
                          onChange={(e) => {
                            const newForm = { ...grinderForm, micro: e.target.value }
                            setGrinderForm(newForm)
                            updateGrinderInDraft(newForm)
                          }}
                          placeholder="E"
                        />
                      </Field>
                    </div>
                  )}

                  {selectedCatalogItem.settingSchema.grindInput === 'named_steps' && (
                    <Field
                      label={language === 'es' ? 'Ajuste nominal' : 'Nominal setting'}
                      hint={selectedCatalogItem.settingSchema.example}
                    >
                      <Input
                        value={grinderForm.namedStep}
                        onChange={(e) => {
                          const newForm = { ...grinderForm, namedStep: e.target.value }
                          setGrinderForm(newForm)
                          updateGrinderInDraft(newForm)
                        }}
                        placeholder="AeroPress"
                      />
                    </Field>
                  )}

                  {(selectedCatalogItem.settingSchema.grindInput === 'numeric_dial' ||
                    selectedCatalogItem.settingSchema.grindInput === 'stepless_dial') && (
                    <Field
                      label={language === 'es' ? 'Dial' : 'Dial'}
                      hint={selectedCatalogItem.settingSchema.example}
                    >
                      <Input
                        value={grinderForm.dial}
                        onChange={(e) => {
                          const newForm = { ...grinderForm, dial: e.target.value }
                          setGrinderForm(newForm)
                          updateGrinderInDraft(newForm)
                        }}
                        placeholder="1.5"
                      />
                    </Field>
                  )}

                  {selectedCatalogItem.settingSchema.doseControl === 'timer_seconds' && (
                    <Field label={language === 'es' ? 'Tiempo de molienda (s)' : 'Grind time (s)'}>
                      <Input
                        type="number"
                        step="0.1"
                        value={grinderForm.doseTime}
                        onChange={(e) => {
                          const newForm = { ...grinderForm, doseTime: e.target.value }
                          setGrinderForm(newForm)
                          updateGrinderInDraft(newForm)
                        }}
                        placeholder="8.4"
                      />
                    </Field>
                  )}

                  {selectedCatalogItem.settingSchema.doseControl === 'weight_grams' && (
                    <Field label={language === 'es' ? 'Peso de dosis (g)' : 'Dose weight (g)'}>
                      <Input
                        type="number"
                        step="0.1"
                        value={grinderForm.doseWeight}
                        onChange={(e) => {
                          const newForm = { ...grinderForm, doseWeight: e.target.value }
                          setGrinderForm(newForm)
                          updateGrinderInDraft(newForm)
                        }}
                        placeholder="18.0"
                      />
                    </Field>
                  )}

                  {selectedCatalogItem.settingSchema.supportsRpm && (
                    <Field label="RPM">
                      <Input
                        type="number"
                        value={grinderForm.rpm}
                        onChange={(e) => {
                          const newForm = { ...grinderForm, rpm: e.target.value }
                          setGrinderForm(newForm)
                          updateGrinderInDraft(newForm)
                        }}
                        placeholder="900"
                      />
                    </Field>
                  )}

                  {selectedCatalogItem.settingSchema.supportsGear && (
                    <Field label={language === 'es' ? 'Marcha / Velocidad' : 'Gear / Speed'}>
                      <select
                        className="min-h-11 w-full rounded-xl border border-espresso/15 bg-white px-4 dark:border-white/10 dark:bg-white/5 text-espresso dark:text-warm"
                        value={grinderForm.gear}
                        onChange={(e) => {
                          const newForm = { ...grinderForm, gear: e.target.value }
                          setGrinderForm(newForm)
                          updateGrinderInDraft(newForm)
                        }}
                      >
                        <option value="">--</option>
                        <option value="1">Gear 1</option>
                        <option value="2">Gear 2</option>
                      </select>
                    </Field>
                  )}

                  {selectedCatalogItem.notes.some((n: string) => n.toLowerCase().includes('burr') || n.toLowerCase().includes('ssp') || n.toLowerCase().includes('modal')) && (
                    <Field label={language === 'es' ? 'Juego de muelas (Burr set)' : 'Burr set'}>
                      <Input
                        value={grinderForm.burrSet}
                        onChange={(e) => {
                          const newForm = { ...grinderForm, burrSet: e.target.value }
                          setGrinderForm(newForm)
                          updateGrinderInDraft(newForm)
                        }}
                        placeholder="SSP Red Speed, Core, etc."
                      />
                    </Field>
                  )}
                </div>
              )}

              {(!selectedCatalogItem && (grinderForm.brand || grinderForm.model)) && (
                <Field label={t('recipeBuilder.grindSetting') || (language === 'es' ? 'Configuración de molienda' : 'Grind setting')}>
                  <Input
                    value={grinderForm.freeText}
                    onChange={(e) => {
                      const newForm = { ...grinderForm, freeText: e.target.value }
                      setGrinderForm(newForm)
                      updateGrinderInDraft(newForm)
                    }}
                    placeholder="Ej. 22 clicks, Dial 6.5, etc."
                  />
                </Field>
              )}

              {(grinderForm.brand || grinderForm.model) && (
                <Field label={language === 'es' ? 'Referencia de cero / Calibración' : 'Zero reference / Calibration'}>
                  <Input
                    value={grinderForm.zeroReference}
                    onChange={(e) => {
                      const newForm = { ...grinderForm, zeroReference: e.target.value }
                      setGrinderForm(newForm)
                      updateGrinderInDraft(newForm)
                    }}
                    placeholder="Ej. Clic 0 o contacto de muelas"
                  />
                </Field>
              )}

              {grinderForm.userEquipmentId && (
                <div className="mt-3 rounded-xl bg-amber-500/10 border border-amber-500/20 p-4 text-xs text-amber-600 dark:text-amber-400">
                  <p className="font-bold">
                    {t('recipeBuilder.changeOnlyForThisVersion') || (language === 'es' ? 'Cambiar solo en esta versión' : 'Change only for this version')}
                  </p>
                  <p className="mt-1">
                    {t('recipeBuilder.thisChangeWillNotModify') || (language === 'es' ? 'Este cambio no modificará tu equipo personal' : 'This change will not modify your personal equipment')}
                  </p>
                </div>
              )}

              {grinderVal.errors.length > 0 && (
                <ul className="mt-4 rounded-xl bg-fruit/10 p-4 text-sm text-fruit">
                  {grinderVal.errors.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-8 rounded-2xl border border-dashed border-espresso/15 dark:border-white/15 p-5 text-espresso dark:text-warm">
              <strong>{language === 'es' ? 'Tu equipo de preparación' : 'Your brewing gear'}</strong>
              <p className="mt-1 text-sm text-soft">
                {language === 'es'
                  ? 'Puedes añadirlo ahora o más tarde. Elegir equipo al preparar no modifica esta receta.'
                  : 'You can add it now or later. Choosing gear while brewing does not change this recipe.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  className="inline-flex min-h-11 items-center rounded-xl bg-espresso px-4 text-sm font-bold text-white"
                  to="/mi-cafelog/equipo"
                >
                  {language === 'es' ? 'Agregar mi equipo' : 'Add my gear'}
                </Link>
                <Link
                  className="inline-flex min-h-11 items-center rounded-xl border border-espresso/15 px-4 text-sm font-bold"
                  to="/mi-cafelog/configuraciones"
                >
                  {language === 'es' ? 'Crear configuración' : 'Create setup'}
                </Link>
              </div>
            </div>
          </div>
        )}

        {stage === 5 && (
          <div>
            <div className="flex items-center gap-2">
              <Eye className="text-caramel" />
              <h2 className="font-display text-2xl text-espresso dark:text-warm">
                {language === 'es' ? 'Vista previa de preparación' : 'Brew preview'}
              </h2>
            </div>
            <div className="mt-5 rounded-2xl bg-espresso p-5 text-cream">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-caramel">
                {draft.method} · 1:{ratio}
              </p>
              <h3 className="mt-2 text-2xl font-extrabold text-white">{draft.title}</h3>
              <p className="mt-2 text-sm text-cream/70">
                {draft.dose} g · {draft.water} g · {draft.temperature || '—'} °C · {draft.time || '—'} s
              </p>
              <ol className="mt-6 grid gap-4">
                {steps.map((step) => (
                  <li key={step.id} className="border-l-2 border-caramel pl-4">
                    <strong>
                      {formatTime(step.targetStartSeconds)} · {step.title}
                    </strong>
                    <p className="mt-1 text-sm text-cream/75">
                      {step.instruction ||
                        (language === 'es'
                          ? `Hasta ${step.targetEndMassGrams ?? '—'} g`
                          : `Up to ${step.targetEndMassGrams ?? '—'} g`)}{' '}
                      {step.targetAverageFlowGramsPerSecond
                        ? `· ${step.targetAverageFlowGramsPerSecond} g/s`
                        : ''}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
            <Field className="mt-5" label={language === 'es' ? 'Resumen del cambio' : 'Change summary'}>
              <Textarea
                maxLength={500}
                value={draft.changeSummary || ''}
                onChange={(event) => setDraft({ ...draft, changeSummary: event.target.value })}
                placeholder={
                  sourceRecipe
                    ? language === 'es'
                      ? '¿Qué cambió y por qué?'
                      : 'What changed and why?'
                    : language === 'es'
                      ? 'Primera versión de la receta.'
                      : 'First version of the recipe.'
                }
              />
            </Field>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Field label={language === 'es' ? 'Visibilidad' : 'Visibility'}>
                <select
                  className="min-h-11 rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-4 text-espresso dark:text-warm"
                  value={draft.visibility}
                  onChange={(event) =>
                    setDraft({ ...draft, visibility: event.target.value as Draft['visibility'] })
                  }
                >
                  <option value="private">{language === 'es' ? 'Privada' : 'Private'}</option>
                  <option value="friends">{language === 'es' ? 'Solo amigos' : 'Friends only'}</option>
                  <option value="followers">{language === 'es' ? 'Solo seguidores' : 'Followers only'}</option>
                  <option value="unlisted">{language === 'es' ? 'No listada' : 'Unlisted'}</option>
                  <option value="public">{language === 'es' ? 'Pública' : 'Public'}</option>
                </select>
              </Field>
              <Field label={language === 'es' ? 'Estado al publicar' : 'Publish status'}>
                <select
                  className="min-h-11 rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-4 text-espresso dark:text-warm"
                  value={draft.status}
                  onChange={(event) => setDraft({ ...draft, status: event.target.value as RecipeStatus })}
                >
                  <option value="draft">{language === 'es' ? 'En desarrollo' : 'Draft'}</option>
                  <option value="experimental">{language === 'es' ? 'Experimental' : 'Experimental'}</option>
                  <option value="candidate">{language === 'es' ? 'Candidata' : 'Candidate'}</option>
                  <option value="stable">{language === 'es' ? 'Estable' : 'Stable'}</option>
                </select>
              </Field>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-fruit/10 p-4 text-sm text-fruit">
            {error}
          </p>
        )}

        <div className="mt-8 flex items-center border-t border-espresso/10 dark:border-white/10 pt-5">
          {stage > 1 && (
            <Button type="button" variant="ghost" onClick={() => setStage(stage - 1)}>
              {language === 'es' ? 'Atrás' : 'Back'}
            </Button>
          )}
          {stage < 5 ? (
            <Button
              className="ml-auto"
              type="button"
              disabled={!canContinue}
              onClick={() => setStage(stage + 1)}
            >
              {language === 'es' ? 'Continuar' : 'Continue'}
            </Button>
          ) : (
            <div className="ml-auto flex flex-wrap justify-end gap-2">
              <p className="w-full text-right text-xs text-soft">
                {language === 'es'
                  ? 'Guardar la receta no inicia el timer ni registra una taza.'
                  : 'Saving the recipe does not start a timer or log a cup.'}
              </p>
              <Button type="button" variant="outline" disabled={saving} onClick={() => void save('draft')}>
                <Save size={15} /> {language === 'es' ? 'Borrador' : 'Draft'}
              </Button>
              <Button
                type="button"
                variant="accent"
                disabled={saving || !!validation.length}
                onClick={() => void save(draft.status === 'draft' ? 'experimental' : draft.status)}
              >
                {saving
                  ? language === 'es'
                    ? 'Guardando…'
                    : 'Saving...'
                  : fork
                    ? t('recipeBuilder.publishVersion')
                    : sourceRecipe
                      ? language === 'es'
                        ? 'Publicar nueva versión'
                        : 'Publish new version'
                      : language === 'es'
                        ? 'Publicar receta'
                        : 'Publish recipe'}
              </Button>
            </div>
          )}
        </div>
      </Card>
    </Page>
  )
}

function StepEditor({
  step,
  index,
  total,
  onChange,
  onMove,
  onDuplicate,
  onDelete,
  language = 'es',
}: {
  step: RecipeStep
  index: number
  total: number
  onChange: (changes: Partial<RecipeStep>) => void
  onMove: (to: number) => void
  onDuplicate: () => void
  onDelete: () => void
  language?: Language
}) {
  return (
    <details
      className="rounded-2xl border border-espresso/10 dark:border-white/10 bg-white dark:bg-[#1C1C19] p-4 text-espresso dark:text-warm"
      open
    >
      <summary className="cursor-pointer list-none font-bold text-espresso dark:text-warm">
        {formatTime(step.targetStartSeconds)} · {step.title} · {step.targetEndMassGrams ?? '—'} g{' '}
        {step.targetDurationSeconds ? `· ${step.targetDurationSeconds} s` : ''}
      </summary>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label={language === 'es' ? 'Tipo' : 'Type'}>
          <select
            className="min-h-11 rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-3 text-espresso dark:text-warm"
            value={step.type}
            onChange={(event) => onChange({ type: event.target.value as RecipeStep['type'] })}
          >
            {[
              'prepare',
              'bloom',
              'pour',
              'pause',
              'wait',
              'agitation',
              'swirl',
              'immersion',
              'release',
              'drawdown',
              'finish',
              'custom',
            ].map((item) => (
              <option value={item} key={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>

        <Field label={language === 'es' ? 'Título' : 'Title'}>
          <Input value={step.title} onChange={(event) => onChange({ title: event.target.value })} />
        </Field>

        <Field className="sm:col-span-2" label={language === 'es' ? 'Instrucción' : 'Instruction'}>
          <Input
            value={step.instruction}
            onChange={(event) => onChange({ instruction: event.target.value })}
          />
        </Field>

        <Field label={language === 'es' ? 'Inicio (s)' : 'Start (s)'}>
          <Input
            type="number"
            value={step.targetStartSeconds ?? ''}
            onChange={(event) => onChange({ targetStartSeconds: event.target.value === '' ? undefined : Number(event.target.value) })}
          />
        </Field>

        <Field label={language === 'es' ? 'Fin (s)' : 'End (s)'}>
          <Input
            type="number"
            value={step.targetEndSeconds ?? ''}
            onChange={(event) => onChange({ targetEndSeconds: event.target.value === '' ? undefined : Number(event.target.value) })}
          />
        </Field>

        <Field
          label={language === 'es' ? 'Masa acumulada (g)' : 'Accumulated mass (g)'}
          hint={`Delta: ${step.targetDeltaMassGrams ?? '—'} g · ${language === 'es' ? 'Caudal' : 'Flow'}: ${
            step.targetAverageFlowGramsPerSecond ?? '—'
          } g/s`}
        >
          <Input
            type="number"
            value={step.targetEndMassGrams ?? ''}
            onChange={(event) => onChange({ targetEndMassGrams: event.target.value === '' ? undefined : Number(event.target.value) })}
          />
        </Field>
      </div>

      <div className="mt-4 flex gap-1">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          disabled={index === 0}
          aria-label={language === 'es' ? 'Subir paso' : 'Move step up'}
          onClick={() => onMove(index - 1)}
        >
          <ArrowUp size={16} />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          disabled={index === total - 1}
          aria-label={language === 'es' ? 'Bajar paso' : 'Move step down'}
          onClick={() => onMove(index + 1)}
        >
          <ArrowDown size={16} />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={language === 'es' ? 'Duplicar paso' : 'Duplicate step'}
          onClick={onDuplicate}
        >
          <Copy size={16} />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={language === 'es' ? 'Eliminar paso' : 'Delete step'}
          onClick={onDelete}
        >
          <Trash2 size={16} />
        </Button>
      </div>
    </details>
  )
}

function formatTime(value?: number) {
  const seconds = value ?? 0
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
