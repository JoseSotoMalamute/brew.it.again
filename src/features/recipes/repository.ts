import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '@/firebase/client'
import { detachEquipmentFromBrewSetup, normalizeRecipeSteps, recipeEvaluationId } from './domain'
import type {
  BrewAttempt,
  BrewPlan,
  BrewSetup,
  Recipe,
  RecipeEvaluation,
  RecipeReplication,
  RecipeStatus,
  RecipeVersion,
  UserEquipment,
} from '@/types'

const documents = <T>(snapshot: Awaited<ReturnType<typeof getDocs>>) =>
  snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as Record<string, unknown>) }) as T)
const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80)
const withoutUndefined = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(withoutUndefined)
    : value && typeof value === 'object'
      ? Object.fromEntries(
          Object.entries(value as Record<string, unknown>)
            .filter(([, item]) => item !== undefined)
            .map(([key, item]) => [key, withoutUndefined(item)]),
        )
      : value

export interface RecipeDraftInput {
  coffeeId: string
  coffeeLotId?: string
  activeBagId?: string
  title: string
  description?: string
  objective: string
  method: string
  visibility: BrewAttempt['visibility']
  status: RecipeStatus
  dose: number
  water: number
  temperature?: number
  time?: number
  steps: RecipeVersion['steps']
  equipmentRequirements?: RecipeVersion['equipmentRequirements']
  sourceEquipmentSnapshot?: RecipeVersion['sourceEquipmentSnapshot']
  changeSummary?: string
  parentRecipeId?: string
  rootRecipeId?: string
  forkedFromVersionId?: string
}

export async function createRecipeWithVersion(userId: string, input: RecipeDraftInput) {
  const recipeRef = doc(collection(db, 'recipes')),
    versionRef = doc(collection(db, 'recipeVersions'))
  const steps = normalizeRecipeSteps(input.steps ?? []),
    now = serverTimestamp()
  const recipe = {
    coffeeId: input.coffeeId,
    coffeeLotId: input.coffeeLotId ?? null,
    activeBagId: input.activeBagId ?? null,
    authorId: userId,
    title: input.title.trim(),
    slug: slugify(input.title),
    description: input.description?.trim() || '',
    objective: input.objective.trim(),
    method: input.method,
    rootRecipeId: input.parentRecipeId ? input.rootRecipeId || input.parentRecipeId : recipeRef.id,
    parentRecipeId: input.parentRecipeId ?? null,
    forkedFromRecipeId: input.parentRecipeId ?? null,
    forkedFromVersionId: input.forkedFromVersionId ?? null,
    visibility: input.visibility,
    status: input.status,
    currentVersionId: versionRef.id,
    schemaVersion: 2,
    dataOrigin: 'native',
    createdAt: now,
    updatedAt: now,
    publishedAt: input.status === 'draft' ? null : now,
  }
  const ratio = input.dose > 0 ? Number((input.water / input.dose).toFixed(2)) : 0
  const grinderReq = input.equipmentRequirements?.find((r) => r.type === 'grinder')
  const version = {
    recipeId: recipeRef.id,
    versionNumber: 1,
    versionLabel: '1.0',
    title: input.title.trim(),
    objective: input.objective.trim(),
    description: input.description?.trim() || '',
    method: input.method,
    coffeeDoseGrams: input.dose,
    totalWaterGrams: input.water,
    ratioWaterPerCoffee: ratio,
    targetTemperatureC: input.temperature ?? null,
    targetTotalTimeSeconds: input.time ?? null,
    steps,
    equipmentRequirements: input.equipmentRequirements ?? [],
    sourceEquipmentSnapshot: input.sourceEquipmentSnapshot ?? [],
    parameters: {
      method: input.method,
      coffeeDoseGrams: input.dose,
      waterInputGrams: input.water,
      ratioWaterPerCoffee: ratio,
      waterTemperatureC: input.temperature ?? null,
      brewTimeSeconds: input.time ?? null,
      steps,
      grinderBrand: grinderReq?.brand ?? null,
      grinderModel: grinderReq?.model ?? null,
      grindSettingRaw: grinderReq?.grindSettingRaw ?? null,
    },
    changeSummary: input.changeSummary || 'Primera versión.',
    status: input.status === 'draft' ? 'experimental' : input.status,
    createdByUserId: userId,
    schemaVersion: 2,
    dataOrigin: 'native',
    createdAt: now,
  }
  await runTransaction(db, async (transaction) => {
    const parentRecipe = input.parentRecipeId
      ? await transaction.get(doc(db, 'recipes', input.parentRecipeId))
      : null
    if (parentRecipe && !parentRecipe.exists()) throw new Error('La receta original ya no está disponible.')
    transaction.set(recipeRef, recipe)
    transaction.set(versionRef, version)
    if (
      input.status !== 'draft' &&
      ['public', 'followers', 'friends'].includes(input.visibility)
    ) {
      transaction.set(
        doc(db, 'socialActivities', `${userId}_recipeVersion_${versionRef.id}_recipe_version_created`),
        {
          actorId: userId,
          type: 'recipe_version_created',
          sourceType: 'recipeVersion',
          sourceId: versionRef.id,
          visibility: input.visibility,
          summary: `Creó la receta ${input.title.trim()}`.slice(0, 300),
          route: `/recetas/${recipeRef.id}?version=${versionRef.id}`,
          createdAt: now,
        },
      )
    }
    const originalAuthorId = parentRecipe?.data()?.authorId
    if (typeof originalAuthorId === 'string' && originalAuthorId !== userId) {
      transaction.set(
        doc(db, 'notifications', `${originalAuthorId}_recipeVersion_${versionRef.id}_recipe_version_created`),
        {
          recipientId: originalAuthorId,
          actorId: userId,
          type: 'recipe_version_created',
          sourceType: 'recipeVersion',
          sourceId: versionRef.id,
          title: 'Crearon una versión de tu receta',
          body: `Nueva adaptación: ${input.title.trim()}`.slice(0, 300),
          route: `/recetas/${recipeRef.id}`,
          createdAt: now,
          readAt: null,
        },
      )
    }
  })
  return { recipeId: recipeRef.id, versionId: versionRef.id }
}

export async function createRecipeVersion(
  userId: string,
  recipeId: string,
  input: RecipeDraftInput,
  previous: RecipeVersion,
  versionLabel: string,
) {
  const recipeRef = doc(db, 'recipes', recipeId),
    versionRef = doc(collection(db, 'recipeVersions'))
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(recipeRef)
    if (!snapshot.exists() || snapshot.data().authorId !== userId)
      throw new Error('Solo el autor puede crear una versión.')
    const ratio = input.dose > 0 ? Number((input.water / input.dose).toFixed(2)) : 0,
      steps = normalizeRecipeSteps(input.steps ?? [])
    const innerGrinderReq = input.equipmentRequirements?.find((r) => r.type === 'grinder')
    transaction.set(versionRef, {
      recipeId,
      versionNumber: previous.versionNumber + 1,
      versionLabel,
      basedOnVersionId: previous.id,
      title: input.title.trim(),
      objective: input.objective.trim(),
      description: input.description?.trim() || '',
      method: input.method,
      coffeeDoseGrams: input.dose,
      totalWaterGrams: input.water,
      ratioWaterPerCoffee: ratio,
      targetTemperatureC: input.temperature ?? null,
      targetTotalTimeSeconds: input.time ?? null,
      steps,
      equipmentRequirements: input.equipmentRequirements ?? [],
      sourceEquipmentSnapshot: input.sourceEquipmentSnapshot ?? [],
      parameters: {
        method: input.method,
        coffeeDoseGrams: input.dose,
        waterInputGrams: input.water,
        ratioWaterPerCoffee: ratio,
        waterTemperatureC: input.temperature ?? null,
        brewTimeSeconds: input.time ?? null,
        steps,
        grinderBrand: innerGrinderReq?.brand ?? null,
        grinderModel: innerGrinderReq?.model ?? null,
        grindSettingRaw: innerGrinderReq?.grindSettingRaw ?? null,
      },
      changeSummary: input.changeSummary || 'Nueva versión.',
      status: input.status === 'draft' ? 'experimental' : input.status,
      createdByUserId: userId,
      schemaVersion: 2,
      dataOrigin: 'native',
      createdAt: serverTimestamp(),
    })
    transaction.update(recipeRef, {
      title: input.title.trim(),
      objective: input.objective.trim(),
      description: input.description?.trim() || '',
      method: input.method,
      visibility: input.visibility,
      status: input.status,
      currentVersionId: versionRef.id,
      updatedAt: serverTimestamp(),
    })
    if (
      input.status !== 'draft' &&
      ['public', 'followers', 'friends'].includes(input.visibility)
    ) {
      transaction.set(
        doc(db, 'socialActivities', `${userId}_recipeVersion_${versionRef.id}_recipe_version_created`),
        {
          actorId: userId,
          type: 'recipe_version_created',
          sourceType: 'recipeVersion',
          sourceId: versionRef.id,
          visibility: input.visibility,
          summary: `Publicó una nueva versión de ${input.title.trim()}`.slice(0, 300),
          route: `/recetas/${recipeId}?version=${versionRef.id}`,
          createdAt: serverTimestamp(),
        },
      )
    }
  })
  return versionRef.id
}

export async function getRecipe(id: string) {
  const snapshot = await getDoc(doc(db, 'recipes', id))
  return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as Recipe) : null
}
export async function getRecipeVersion(id: string) {
  const snapshot = await getDoc(doc(db, 'recipeVersions', id))
  return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as RecipeVersion) : null
}
export async function listRecipeVersions(recipeId: string) {
  return documents<RecipeVersion>(
    await getDocs(
      query(
        collection(db, 'recipeVersions'),
        where('recipeId', '==', recipeId),
        orderBy('versionNumber', 'desc'),
        limit(32),
      ),
    ),
  )
}
export async function listRecipes(
  filters: {
    coffeeLotId?: string
    coffeeId?: string
    authorId?: string
    status?: RecipeStatus
    visibility?: Recipe['visibility']
    take?: number
  } = {},
) {
  const clauses = [
    ...(filters.coffeeLotId ? [where('coffeeLotId', '==', filters.coffeeLotId)] : []),
    ...(filters.coffeeId ? [where('coffeeId', '==', filters.coffeeId)] : []),
    ...(filters.authorId ? [where('authorId', '==', filters.authorId)] : []),
    ...(filters.status ? [where('status', '==', filters.status)] : []),
    ...(filters.visibility ? [where('visibility', '==', filters.visibility)] : []),
    orderBy('updatedAt', 'desc'),
    limit(Math.min(filters.take ?? 24, 40)),
  ]
  return documents<Recipe>(await getDocs(query(collection(db, 'recipes'), ...clauses)))
}
export async function listOwnRecipesForCoffee(userId: string, coffeeId: string, take = 40) {
  return documents<Recipe>(
    await getDocs(
      query(
        collection(db, 'recipes'),
        where('authorId', '==', userId),
        where('coffeeId', '==', coffeeId),
        orderBy('updatedAt', 'desc'),
        limit(Math.min(take, 40)),
      ),
    ),
  )
}
export async function listOwnRecipes(userId: string, take = 40) {
  return documents<Recipe>(
    await getDocs(
      query(
        collection(db, 'recipes'),
        where('authorId', '==', userId),
        orderBy('updatedAt', 'desc'),
        limit(Math.min(take, 40)),
      ),
    ),
  )
}
export async function listPublicRecipesByMethod(method: string, take = 40) {
  return documents<Recipe>(
    await getDocs(
      query(
        collection(db, 'recipes'),
        where('visibility', '==', 'public'),
        where('method', '==', method),
        limit(Math.min(take, 40)),
      ),
    ),
  )
}
export async function listRecipeVariants(rootRecipeId: string) {
  return documents<Recipe>(
    await getDocs(query(collection(db, 'recipes'), where('rootRecipeId', '==', rootRecipeId), limit(40))),
  )
}
export async function listRecipeReplications(recipeId: string) {
  return documents<RecipeReplication>(
    await getDocs(query(collection(db, 'recipeReplications'), where('recipeId', '==', recipeId), limit(100))),
  )
}
export async function listRecipeEvaluations(recipeId: string) {
  return documents<RecipeEvaluation>(
    await getDocs(query(collection(db, 'recipeEvaluations'), where('recipeId', '==', recipeId), limit(100))),
  )
}
export async function updateRecipeStatus(userId: string, recipe: Recipe, status: RecipeStatus) {
  if (recipe.authorId !== userId) throw new Error('Solo el autor puede cambiar el estado.')
  await updateDoc(doc(db, 'recipes', recipe.id), { status, updatedAt: serverTimestamp() })
}

export async function listUserEquipment(userId: string) {
  return documents<UserEquipment>(
    await getDocs(query(collection(db, 'userEquipment'), where('userId', '==', userId), limit(30))),
  )
}
export async function saveUserEquipment(
  item: Omit<UserEquipment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
) {
  const ref = item.id ? doc(db, 'userEquipment', item.id) : doc(collection(db, 'userEquipment'))
  const data = { ...item }
  delete data.id
  delete (data as any).createdAt
  delete (data as any).updatedAt
  await setDoc(
    ref,
    {
      ...data,
      schemaVersion: 1,
      ...(item.id ? {} : { createdAt: serverTimestamp() }),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
  return ref.id
}
export async function deleteUserEquipment(userId: string, equipmentId: string) {
  const setupsSnapshot = await getDocs(query(collection(db, 'brewSetups'), where('userId', '==', userId)))
  const batch = writeBatch(db)
  let updatedSetupCount = 0
  for (const setupSnapshot of setupsSnapshot.docs) {
    const setup = { id: setupSnapshot.id, ...setupSnapshot.data() } as BrewSetup
    const detached = detachEquipmentFromBrewSetup(setup, equipmentId)
    if (!detached) continue
    const updates: Record<string, unknown> = {
      additionalEquipmentIds: detached.additionalEquipmentIds,
      updatedAt: serverTimestamp(),
    }
    for (const field of detached.fieldsToClear) updates[field] = deleteField()
    batch.update(setupSnapshot.ref, updates)
    updatedSetupCount += 1
  }
  batch.delete(doc(db, 'userEquipment', equipmentId))
  await batch.commit()
  return { updatedSetupCount }
}
export async function listBrewSetups(userId: string) {
  return documents<BrewSetup>(
    await getDocs(query(collection(db, 'brewSetups'), where('userId', '==', userId), limit(20))),
  )
}
export async function getBrewSetup(id: string) {
  const snapshot = await getDoc(doc(db, 'brewSetups', id))
  return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as BrewSetup) : null
}
export async function saveBrewSetup(
  item: Omit<BrewSetup, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
) {
  const ref = item.id ? doc(db, 'brewSetups', item.id) : doc(collection(db, 'brewSetups'))
  const data = { ...item }
  delete data.id
  delete (data as any).createdAt
  delete (data as any).updatedAt
  await setDoc(
    ref,
    {
      ...data,
      ...(item.id ? {} : { createdAt: serverTimestamp() }),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
  return ref.id
}
export async function deleteBrewSetup(userId: string, setupId: string) {
  const { deleteDoc } = await import('firebase/firestore')
  const ref = doc(db, 'brewSetups', setupId)
  await deleteDoc(ref)
}
export async function saveRecipe(userId: string, recipeId: string, active = true) {
  const ref = doc(db, 'savedRecipes', `${userId}_${recipeId}`)
  if (active) await setDoc(ref, { userId, recipeId, createdAt: serverTimestamp() })
  else {
    const { deleteDoc } = await import('firebase/firestore')
    await deleteDoc(ref)
  }
}
export async function listSavedRecipeIds(userId: string) {
  return documents<{ recipeId: string }>(
    await getDocs(query(collection(db, 'savedRecipes'), where('userId', '==', userId), limit(100))),
  ).map((item) => item.recipeId)
}
export async function saveBrewPlan(plan: BrewPlan) {
  const ref = plan.id ? doc(db, 'brewPlans', plan.id) : doc(collection(db, 'brewPlans'))
  const data = { ...plan }
  delete (data as Partial<BrewPlan>).id
  delete (data as any).createdAt
  delete (data as any).updatedAt
  await setDoc(
    ref,
    {
      ...(withoutUndefined(data) as Record<string, unknown>),
      ...(plan.id ? {} : { createdAt: serverTimestamp() }),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
  return ref.id
}
export async function getBrewPlan(id: string) {
  const snapshot = await getDoc(doc(db, 'brewPlans', id))
  return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as BrewPlan) : null
}
export async function saveRecipeEvaluation(
  evaluation: Omit<RecipeEvaluation, 'id' | 'createdAt' | 'updatedAt'>,
) {
  const id = recipeEvaluationId(evaluation.userId, evaluation.brewAttemptId)
  const ref = doc(db, 'recipeEvaluations', id)
  const existing = await getDoc(ref)
  const data: any = { ...evaluation }
  delete data.id
  delete data.createdAt
  delete data.updatedAt
  data.updatedAt = serverTimestamp()
  if (!existing.exists()) {
    data.createdAt = serverTimestamp()
  }
  await setDoc(ref, data, { merge: true })
  return id
}

export async function createRecipeBrewResult(input: {
  userId: string
  coffeeId: string
  coffeeLotId?: string
  activeBagId?: string
  recipeId: string
  recipeVersionId: string
  brewSessionId: string
  cafeLogId: string
  method: string
  coffeeDoseGrams?: number
  waterInputGrams?: number
  waterTemperatureC?: number
  brewTimeSeconds?: number
  overallPreference: number
  recipeRating?: number | null
  coffeeRating?: number | null
  achievedObjective: boolean
  executionEase: number
  wouldRepeat: boolean
  replicationType: 'exact' | 'adapted'
  changedFields: string[]
  descriptors: string[]
  flavorFamilies: string[]
  personalNotes?: string
  visibility: Recipe['visibility']
  grinderBrand?: string
  grinderModel?: string
  grindSettingRaw?: string
}) {
  const resultId = `brew-${input.brewSessionId}`
  const attemptRef = doc(db, 'brewAttempts', resultId),
    replicationRef = doc(db, 'recipeReplications', resultId),
    sessionRef = doc(db, 'brewSessions', input.brewSessionId)
  const evaluationRef = doc(db, 'recipeEvaluations', recipeEvaluationId(input.userId, attemptRef.id)),
    recipeRef = doc(db, 'recipes', input.recipeId)
  const attemptData = {
    userId: input.userId,
    coffeeId: input.coffeeId,
    ...(input.coffeeLotId ? { coffeeLotId: input.coffeeLotId } : {}),
    ...(input.activeBagId ? { activeBagId: input.activeBagId } : {}),
    recipeId: input.recipeId,
    recipeVersionId: input.recipeVersionId,
    brewSessionId: input.brewSessionId,
    legacyCafeLogId: input.cafeLogId,
    method: input.method,
    ...(input.coffeeDoseGrams ? { coffeeDoseGrams: input.coffeeDoseGrams } : {}),
    ...(input.waterInputGrams ? { waterInputGrams: input.waterInputGrams } : {}),
    ...(input.waterTemperatureC ? { waterTemperatureC: input.waterTemperatureC } : {}),
    ...(input.brewTimeSeconds ? { brewTimeSeconds: input.brewTimeSeconds } : {}),
    ...(input.grinderBrand ? { grinderBrand: input.grinderBrand } : {}),
    ...(input.grinderModel ? { grinderModel: input.grinderModel } : {}),
    ...(input.grindSettingRaw ? { grindSettingRaw: input.grindSettingRaw } : {}),
    overallPreference: input.overallPreference,
    recipeRating: input.recipeRating ?? null,
    coffeeRating: input.coffeeRating ?? null,
    achievedObjective: input.achievedObjective,
    flavorFamilies: input.flavorFamilies.slice(0, 12),
    descriptors: input.descriptors.slice(0, 20),
    defects: [],
    personalNotes: input.personalNotes || '',
    visibility: input.visibility,
    source: input.replicationType === 'exact' ? ('replication' as const) : ('adaptation' as const),
    dataOrigin: 'native' as const,
    dataCompleteness: 'reproducible',
    schemaVersion: 2,
  }

  // Security rules cannot authorize a read of a missing private attempt. Create a
  // deterministic draft sentinel first; retries either reuse that draft or find the
  // already-published atomic result.
  try {
    await setDoc(attemptRef, {
      ...attemptData,
      status: 'draft',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (creationError) {
    try {
      const existing = await getDoc(attemptRef)
      if (
        !existing.exists() ||
        existing.data().userId !== input.userId ||
        existing.data().recipeVersionId !== input.recipeVersionId
      )
        throw creationError
    } catch {
      throw creationError
    }
  }

  await runTransaction(db, async (transaction) => {
    const [recipe, existingAttempt, session] = await Promise.all([
      transaction.get(recipeRef),
      transaction.get(attemptRef),
      transaction.get(sessionRef),
    ])
    if (!recipe.exists()) throw new Error('La receta ya no está disponible.')
    if (
      !existingAttempt.exists() ||
      existingAttempt.data().userId !== input.userId ||
      existingAttempt.data().recipeVersionId !== input.recipeVersionId
    )
      throw new Error('Esta preparación ya está vinculada a otro resultado.')
    if (!session.exists() || session.data().userId !== input.userId || session.data().status !== 'completed')
      throw new Error('La preparación aún no terminó de sincronizarse.')
    if (existingAttempt.data().status === 'published') {
      transaction.update(sessionRef, {
        cafeLogId: input.cafeLogId,
        brewAttemptId: attemptRef.id,
        updatedAt: serverTimestamp(),
      })
      return
    }
    const now = serverTimestamp()
    transaction.set(attemptRef, {
      ...attemptData,
      status: 'published',
      createdAt: existingAttempt.data().createdAt,
      updatedAt: now,
    })
    transaction.set(replicationRef, {
      recipeId: input.recipeId,
      recipeVersionId: input.recipeVersionId,
      originalAuthorId: recipe.data().authorId,
      replicatingUserId: input.userId,
      brewAttemptId: attemptRef.id,
      replicationType: input.replicationType,
      comparability: input.replicationType === 'exact' ? 'high' : 'medium',
      achievedObjective: input.achievedObjective,
      overallPreference: input.overallPreference,
      changedFields: input.changedFields.slice(0, 30),
      notes: input.personalNotes || '',
      schemaVersion: 2,
      createdAt: now,
    })
    transaction.set(evaluationRef, {
      userId: input.userId,
      recipeId: input.recipeId,
      recipeVersionId: input.recipeVersionId,
      brewAttemptId: attemptRef.id,
      replicationId: replicationRef.id,
      achievedObjective: input.achievedObjective,
      overallPreference: input.overallPreference,
      recipeRating: input.recipeRating ?? null,
      executionEase: input.executionEase,
      wouldRepeat: input.wouldRepeat,
      replicationType: input.replicationType,
      changedFields: input.changedFields.slice(0, 30),
      comment: input.personalNotes || '',
      schemaVersion: 2,
      createdAt: now,
      updatedAt: now,
    })
    transaction.update(sessionRef, {
      cafeLogId: input.cafeLogId,
      brewAttemptId: attemptRef.id,
      updatedAt: now,
    })
  })
  return attemptRef.id
}

export async function listBrewAttemptsForRecipe(recipeId: string): Promise<BrewAttempt[]> {
  const q = query(
    collection(db, 'brewAttempts'),
    where('recipeId', '==', recipeId)
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as BrewAttempt))
}
