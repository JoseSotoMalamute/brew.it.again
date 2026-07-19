import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '@/firebase/client'
import type {
  ActiveBag,
  ActiveBagStatus,
  CafeLog,
  Coffee,
  Experiment,
  Reaction,
  ReactionType,
  UserPreferences,
  UserProfile,
} from '@/types'
import { normalizeText, searchKeywords } from '@/lib/utils'
import { normalizePurchaseUrl } from '@/lib/validation'

function docsOf<T>(snapshot: Awaited<ReturnType<typeof getDocs>>) {
  return snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as Record<string, unknown>) }) as T)
}

export async function listCoffees(): Promise<Coffee[]> {
  return docsOf<Coffee>(
    await getDocs(
      query(
        collection(db, 'coffees'),
        where('verificationStatus', 'in', ['verified', 'community']),
        limit(40),
      ),
    ),
  )
}

export async function listFeaturedCoffees(): Promise<Coffee[]> {
  return docsOf<Coffee>(
    await getDocs(
      query(
        collection(db, 'coffees'),
        where('verificationStatus', 'in', ['verified', 'community']),
        limit(4),
      ),
    ),
  )
}

export async function getCoffee(id: string) {
  const snapshot = await getDoc(doc(db, 'coffees', id))
  return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as Coffee) : null
}

export async function getCafeLog(id: string) {
  const snapshot = await getDoc(doc(db, 'cafeLogs', id))
  return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as CafeLog) : null
}

export async function listLogs(coffeeId?: string, userId?: string): Promise<CafeLog[]> {
  const constraints = [
    where('visibility', '==', 'public'),
    where('status', '==', 'published'),
    ...(coffeeId ? [where('coffeeId', '==', coffeeId)] : []),
    ...(userId ? [where('userId', '==', userId)] : []),
    orderBy('createdAt', 'desc'),
    limit(coffeeId ? 100 : 20),
  ]
  return docsOf<CafeLog>(await getDocs(query(collection(db, 'cafeLogs'), ...constraints)))
}

export async function listRecentLogs(): Promise<CafeLog[]> {
  return docsOf<CafeLog>(
    await getDocs(
      query(
        collection(db, 'cafeLogs'),
        where('visibility', '==', 'public'),
        where('status', '==', 'published'),
        orderBy('createdAt', 'desc'),
        limit(2),
      ),
    ),
  )
}

export async function createCafeLog(
  payload: Omit<CafeLog, 'id' | 'createdAt' | 'updatedAt'>,
  brewSessionId?: string,
) {
  const logRef = brewSessionId
    ? doc(db, 'cafeLogs', `brew-${brewSessionId}`)
    : doc(collection(db, 'cafeLogs'))
  await runTransaction(db, async (transaction) => {
    const bagRef =
      payload.activeBagId && payload.status === 'published'
        ? doc(db, 'activeBags', payload.activeBagId)
        : null
    const experimentRef =
      payload.experimentId && payload.experimentOption && payload.status === 'published'
        ? doc(db, 'experiments', payload.experimentId)
        : null
    const sessionRef = brewSessionId ? doc(db, 'brewSessions', brewSessionId) : null
    const session = sessionRef ? await transaction.get(sessionRef) : null
    const bag = bagRef ? await transaction.get(bagRef) : null
    const experiment = experimentRef ? await transaction.get(experimentRef) : null
    if (
      session &&
      (!session.exists() || session.data().userId !== payload.userId || session.data().status !== 'completed')
    )
      throw new Error('La preparación aún no terminó de sincronizarse. Reintenta en unos segundos.')
    if (session?.exists() && session.data().activeBagId !== (payload.activeBagId || undefined))
      throw new Error('La bolsa de la evaluación no coincide con la preparación.')
    if (bag && (!bag.exists() || bag.data().userId !== payload.userId))
      throw new Error('El café en uso no pertenece al usuario.')
    if (experiment && (!experiment.exists() || experiment.data().userId !== payload.userId))
      throw new Error('El experimento no pertenece al usuario.')
    // Brew-session logs use a deterministic id. Rewriting the same payload is a
    // rules-safe update on retry, while the session timestamp keeps createdAt stable.
    transaction.set(logRef, {
      ...payload,
      createdAt: session?.data().createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    if (
      !brewSessionId &&
      payload.status === 'published' &&
      ['public', 'followers', 'friends'].includes(payload.visibility)
    ) {
      transaction.set(
        doc(db, 'socialActivities', `${payload.userId}_cafeLog_${logRef.id}_brew_completed`),
        {
          actorId: payload.userId,
          type: 'brew_completed',
          sourceType: 'cafeLog',
          sourceId: logRef.id,
          visibility: payload.visibility,
          summary: `Preparó ${payload.coffeeName}`.slice(0, 300),
          route: `/resultados/${logRef.id}`,
          createdAt: serverTimestamp(),
        },
      )
    }
    if (bagRef && bag?.exists() && !session?.data().inventoryDeductedAt) {
      const remaining = bag.data().remainingWeightGrams
      transaction.update(bagRef, {
        status: bag.data().status === 'unopened' ? 'dialing_in' : bag.data().status,
        remainingWeightGrams:
          typeof remaining === 'number' && payload.coffeeDose > 0
            ? Math.max(0, Number((remaining - payload.coffeeDose).toFixed(1)))
            : remaining,
        updatedAt: serverTimestamp(),
      })
      if (sessionRef && typeof remaining === 'number' && payload.coffeeDose > 0)
        transaction.update(sessionRef, {
          inventoryDeductedAt: serverTimestamp(),
          inventoryDeductedDoseGrams: payload.coffeeDose,
          updatedAt: serverTimestamp(),
        })
    }
    if (experimentRef && experiment?.exists() && payload.experimentOption) {
      const otherId =
        payload.experimentOption === 'A' ? experiment.data().cafeLogBId : experiment.data().cafeLogAId
      transaction.update(experimentRef, {
        [payload.experimentOption === 'A' ? 'cafeLogAId' : 'cafeLogBId']: logRef.id,
        status: otherId ? 'completed' : 'in_progress',
        updatedAt: serverTimestamp(),
      })
    }
  })
  return logRef.id
}

export type CafeLogReviewChanges = Pick<
  CafeLog,
  | 'overallRating'
  | 'recipeRating'
  | 'coffeeRating'
  | 'repurchase'
  | 'sweetness'
  | 'acidity'
  | 'body'
  | 'intensity'
  | 'fermentation'
  | 'flavorFamilies'
  | 'descriptors'
  | 'personalNotes'
>

export async function updateCafeLogReview(userId: string, cafeLogId: string, changes: CafeLogReviewChanges) {
  const scores: Array<[number, number]> = [
    [changes.overallRating, 1],
    [changes.sweetness, 1],
    [changes.acidity, 1],
    [changes.body, 1],
    [changes.intensity, 1],
    [changes.fermentation, 0],
  ]
  const validScores = scores.every(
    ([value, minimum]) => Number.isFinite(value) && value >= minimum && value <= 5,
  )
  const validRecipeRating = changes.recipeRating === undefined || changes.recipeRating === null || (Number.isFinite(changes.recipeRating) && changes.recipeRating >= 1 && changes.recipeRating <= 5)
  const validCoffeeRating = changes.coffeeRating === undefined || changes.coffeeRating === null || (Number.isFinite(changes.coffeeRating) && changes.coffeeRating >= 1 && changes.coffeeRating <= 5)
  const validDescriptors =
    Array.isArray(changes.descriptors) &&
    changes.descriptors.length <= 12 &&
    changes.descriptors.every((item) => typeof item === 'string' && item.length <= 32)
  const validFamilies =
    Array.isArray(changes.flavorFamilies) &&
    changes.flavorFamilies.length <= 8 &&
    changes.flavorFamilies.every((item) => typeof item === 'string')
  if (
    !validScores ||
    !validRecipeRating ||
    !validCoffeeRating ||
    typeof changes.repurchase !== 'boolean' ||
    !validDescriptors ||
    !validFamilies ||
    typeof changes.personalNotes !== 'string' ||
    changes.personalNotes.length > 1000
  )
    throw new Error('La evaluación contiene valores inválidos.')
  const review: CafeLogReviewChanges = {
    overallRating: changes.overallRating,
    recipeRating: changes.recipeRating ?? null,
    coffeeRating: changes.coffeeRating ?? null,
    repurchase: changes.repurchase,
    sweetness: changes.sweetness,
    acidity: changes.acidity,
    body: changes.body,
    intensity: changes.intensity,
    fermentation: changes.fermentation,
    flavorFamilies: [...changes.flavorFamilies],
    descriptors: [...changes.descriptors],
    personalNotes: changes.personalNotes,
  }
  const logRef = doc(db, 'cafeLogs', cafeLogId)
  const hasDeterministicAttemptId = cafeLogId.startsWith('brew-')
  const attemptRef = hasDeterministicAttemptId ? doc(db, 'brewAttempts', cafeLogId) : null
  const evaluationRef = attemptRef ? doc(db, 'recipeEvaluations', `${userId}_${attemptRef.id}`) : null
  const sessionRef = hasDeterministicAttemptId
    ? doc(db, 'brewSessions', cafeLogId.slice('brew-'.length))
    : null
  const accessError = new Error('Evaluación no encontrada o sin permiso para editarla.')
  const updateCafeLogOnly = () =>
    runTransaction(db, async (transaction) => {
      const logSnapshot = await transaction.get(logRef)
      if (!logSnapshot.exists() || logSnapshot.data().userId !== userId) throw accessError
      transaction.update(logRef, { ...review, updatedAt: serverTimestamp() })
    })

  if (!attemptRef || !evaluationRef || !sessionRef) {
    await updateCafeLogOnly()
    return
  }

  try {
    await runTransaction(db, async (transaction) => {
      const [logSnapshot, sessionSnapshot] = await Promise.all([
        transaction.get(logRef),
        transaction.get(sessionRef),
      ])
      if (!logSnapshot.exists() || logSnapshot.data().userId !== userId) throw accessError

      const isNativeRecipeResult =
        sessionSnapshot.exists() &&
        sessionSnapshot.data().userId === userId &&
        sessionSnapshot.data().brewAttemptId === attemptRef.id
      const updatedAt = serverTimestamp()
      transaction.update(logRef, { ...review, updatedAt })
      if (!isNativeRecipeResult) return

      transaction.update(attemptRef, {
        overallPreference: review.overallRating,
        recipeRating: review.recipeRating,
        coffeeRating: review.coffeeRating,
        flavorFamilies: review.flavorFamilies,
        descriptors: review.descriptors,
        personalNotes: review.personalNotes,
        updatedAt,
      })
      transaction.update(evaluationRef, {
        overallPreference: review.overallRating,
        recipeRating: review.recipeRating,
        comment: review.personalNotes,
        updatedAt,
      })
    })
  } catch (error) {
    if (error === accessError) throw error
    await updateCafeLogOnly()
  }
}

export async function listActiveBags(userId: string, includeFinished = false): Promise<ActiveBag[]> {
  const items = docsOf<ActiveBag>(
    await getDocs(query(collection(db, 'activeBags'), where('userId', '==', userId), limit(30))),
  )
  return items
    .filter((item) => includeFinished || item.status !== 'finished')
    .sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? '')))
}

export async function getActiveBag(id: string) {
  const snapshot = await getDoc(doc(db, 'activeBags', id))
  return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as ActiveBag) : null
}

export async function createActiveBag(
  userId: string,
  coffee: Coffee,
  input: { openedAt: string; roastDate: string; initialWeightGrams: number | null },
) {
  const ref = await addDoc(collection(db, 'activeBags'), {
    userId,
    coffeeId: coffee.id,
    coffeeName: coffee.name,
    roasterName: coffee.roasterName,
    country: coffee.country,
    roastedInCountry: coffee.roastedInCountry || '',
    roastMonth: coffee.roastMonth || '',
    process: coffee.process,
    openedAt: input.openedAt || null,
    roastDate: input.roastDate || null,
    initialWeightGrams: input.initialWeightGrams,
    remainingWeightGrams: input.initialWeightGrams,
    status: 'unopened',
    preferredCafeLogId: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateActiveBag(
  userId: string,
  bagId: string,
  changes: { remainingWeightGrams?: number | null; status?: ActiveBagStatus },
) {
  const ref = doc(db, 'activeBags', bagId),
    snapshot = await getDoc(ref)
  if (!snapshot.exists() || snapshot.data().userId !== userId) throw new Error('Café en uso no encontrado.')
  await updateDoc(ref, { ...changes, updatedAt: serverTimestamp() })
}

export async function listBagLogs(activeBagId: string, userId: string): Promise<CafeLog[]> {
  const items = docsOf<CafeLog>(
    await getDocs(
      query(
        collection(db, 'cafeLogs'),
        where('activeBagId', '==', activeBagId),
        where('userId', '==', userId),
        limit(50),
      ),
    ),
  )
  const createdAtMillis = (item: CafeLog) => {
    const value = item.createdAt as unknown as { toMillis?: () => number; toDate?: () => Date }
    return (
      (value?.toMillis?.() ?? value?.toDate?.().getTime() ?? new Date(String(item.createdAt)).getTime()) || 0
    )
  }
  return items.sort(
    (a, b) => String(a.brewedAt).localeCompare(String(b.brewedAt)) || createdAtMillis(a) - createdAtMillis(b),
  )
}

export async function setPreferredRecipe(userId: string, bagId: string, cafeLogId: string) {
  const bagRef = doc(db, 'activeBags', bagId),
    bag = await getDoc(bagRef)
  if (!bag.exists() || bag.data().userId !== userId) throw new Error('Café en uso no encontrado.')
  const batch = writeBatch(db),
    historyRef = doc(collection(db, 'preferredRecipeHistory'))
  batch.update(bagRef, {
    preferredCafeLogId: cafeLogId,
    status: 'recipe_found',
    updatedAt: serverTimestamp(),
  })
  batch.update(doc(db, 'cafeLogs', cafeLogId), { isPreferredRecipe: true, updatedAt: serverTimestamp() })
  if (bag.data().preferredCafeLogId && bag.data().preferredCafeLogId !== cafeLogId)
    batch.update(doc(db, 'cafeLogs', bag.data().preferredCafeLogId), {
      isPreferredRecipe: false,
      updatedAt: serverTimestamp(),
    })
  batch.set(historyRef, {
    userId,
    activeBagId: bagId,
    cafeLogId,
    previousCafeLogId: bag.data().preferredCafeLogId ?? null,
    createdAt: serverTimestamp(),
  })
  await batch.commit()
}

export async function setPreferredRecipeVersion(
  userId: string,
  bagId: string,
  recipeId: string,
  recipeVersionId: string,
) {
  const bagRef = doc(db, 'activeBags', bagId),
    bag = await getDoc(bagRef)
  if (!bag.exists() || bag.data().userId !== userId) throw new Error('Café en uso no encontrado.')
  await updateDoc(bagRef, {
    preferredRecipeId: recipeId,
    preferredRecipeVersionId: recipeVersionId,
    status: 'recipe_found',
    schemaVersion: 2,
    updatedAt: serverTimestamp(),
  })
}

export async function setReaction(
  userId: string,
  targetId: string,
  reactionType: ReactionType,
  active: boolean,
  descriptor: string | null = null,
  targetType: SocialTargetType = 'cafeLog',
) {
  const ref = doc(db, 'reactions', `${userId}_${targetId}_${reactionType}`)
  if (!active) return deleteDoc(ref)
  await runTransaction(db, async (transaction) => {
    const target = await transaction.get(socialTargetRef(targetType, targetId))
    if (!target.exists()) throw new Error('El contenido ya no está disponible.')
    const targetOwnerId = socialTargetOwner(targetType, target.data())
    const notificationRef = targetOwnerId && targetOwnerId !== userId
      ? doc(db, 'notifications', `${targetOwnerId}_reaction_${ref.id}_reaction`)
      : null
    const existingNotification = notificationRef ? await transaction.get(notificationRef) : null
    transaction.set(ref, {
      userId,
      targetId,
      targetType,
      reactionType,
      descriptor,
      createdAt: serverTimestamp(),
    })
    if (notificationRef && !existingNotification?.exists()) {
      transaction.set(notificationRef, {
        recipientId: targetOwnerId,
        actorId: userId,
        type: 'reaction',
        sourceType: 'reaction',
        sourceId: ref.id,
        title: 'Nueva reacción',
        body: 'Alguien reaccionó a tu contenido.',
        route: socialTargetRoute(targetType, targetId),
        createdAt: serverTimestamp(),
        readAt: null,
      })
    }
  })
}

export async function listReactions(
  targetId: string,
  targetType: SocialTargetType = 'cafeLog',
): Promise<Reaction[]> {
  return docsOf<Reaction>(
    await getDocs(
      query(
        collection(db, 'reactions'),
        where('targetType', '==', targetType),
        where('targetId', '==', targetId),
        orderBy('createdAt', 'desc'),
        limit(100),
      ),
    ),
  )
}

const experimentControls: Record<Experiment['type'], string[]> = {
  temperature: ['café', 'dosis', 'agua', 'molienda', 'vertidos'],
  grind: ['café', 'dosis', 'agua', 'temperatura', 'vertidos'],
  ratio: ['café', 'molienda', 'temperatura', 'vertidos'],
  method: ['café', 'dosis', 'agua'],
  agitation: ['café', 'dosis', 'agua', 'molienda', 'temperatura'],
  time: ['café', 'dosis', 'agua', 'molienda', 'temperatura'],
  recipe: ['café'],
}

export async function createExperiment(
  userId: string,
  input: Pick<Experiment, 'coffeeId' | 'activeBagId' | 'type' | 'hypothesis' | 'valueA' | 'valueB'>,
) {
  const ref = await addDoc(collection(db, 'experiments'), {
    userId,
    ...input,
    controlledVariables: experimentControls[input.type],
    changedVariable: input.type,
    cafeLogAId: null,
    cafeLogBId: null,
    preferredOption: null,
    conclusion: null,
    status: 'draft',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function listExperiments(userId: string): Promise<Experiment[]> {
  return docsOf<Experiment>(
    await getDocs(query(collection(db, 'experiments'), where('userId', '==', userId), limit(30))),
  )
}

export async function updateExperiment(
  userId: string,
  experimentId: string,
  changes: Pick<Experiment, 'preferredOption' | 'conclusion'>,
) {
  const ref = doc(db, 'experiments', experimentId),
    snapshot = await getDoc(ref)
  if (!snapshot.exists() || snapshot.data().userId !== userId) throw new Error('Comparación no encontrada.')
  await updateDoc(ref, { ...changes, status: 'completed', updatedAt: serverTimestamp() })
}

export type CommunityCoffeeInput = {
  name: string
  roasterName: string
  country: string
  roastedInCountry: string
  roastMonth: string
  process: string
  imageDataUrl?: string | null
  purchaseUrl: string
  originRegion: string
  farm: string
  producer: string
  lotCode: string
  varieties: string[]
  altitudeMin: number | null
  altitudeMax: number | null
  roasterFlavorNotes: string[]
  packageWeight: number | null
  sourceImagePath?: string | null
  productImagePath?: string | null
  imageVariant?: 'source' | 'processed' | 'none'
}
export type EditableCoffeeInput = Pick<
  CommunityCoffeeInput,
  | 'name'
  | 'roasterName'
  | 'country'
  | 'roastedInCountry'
  | 'roastMonth'
  | 'process'
  | 'imageDataUrl'
  | 'purchaseUrl'
> & {
  originRegion: string
  farm: string
  producer: string
  varieties: string[]
  roastLevel: string
  roasterFlavorNotes: string[]
  description: string
}

export function newCommunityCoffeeId() {
  return doc(collection(db, 'coffees')).id
}

export async function createCommunityCoffee(userId: string, input: CommunityCoffeeInput, reservedId?: string) {
  const normalizedName = normalizeText(input.name),
    normalizedRoaster = normalizeText(input.roasterName)
  const purchaseUrl = normalizePurchaseUrl(input.purchaseUrl)
  // Query directly by nameNormalized + roastMonth instead of loading the full catalogue
  const existingSnap = await getDocs(
    query(
      collection(db, 'coffees'),
      where('nameNormalized', '==', normalizedName),
      where('roastMonth', '==', input.roastMonth || ''),
      where('verificationStatus', 'in', ['verified', 'community', 'pending_review']),
      limit(5),
    ),
  )
  const existing = docsOf<Coffee>(existingSnap).find(
    (coffee) => normalizeText(coffee.roasterName) === normalizedRoaster,
  )
  if (existing) {
    if (existing.createdByUid === userId) {
      const additions = {
        ...(!existing.imageDataUrl && input.imageDataUrl ? { imageDataUrl: input.imageDataUrl } : {}),
        ...(!existing.purchaseUrl && purchaseUrl ? { purchaseUrl } : {}),
      }
      if (Object.keys(additions).length)
        await updateDoc(doc(db, 'coffees', existing.id), { ...additions, updatedAt: serverTimestamp() })
    }
    return existing.id
  }
  const process = input.process.trim() || 'No informado'
  const ref = reservedId ? doc(db, 'coffees', reservedId) : doc(collection(db, 'coffees'))
  await setDoc(ref, {
    ...input,
    imageDataUrl: input.imageDataUrl ?? null,
    purchaseUrl,
    process,
    nameNormalized: normalizedName,
    roasterId: normalizedRoaster.replace(/\s/g, '-'),
    originRegion: input.originRegion.trim(),
    farm: input.farm.trim(),
    producer: input.producer.trim(),
    lotCode: input.lotCode.trim(),
    varieties: [...new Set(input.varieties.map((item) => item.trim()).filter(Boolean))].slice(0, 12),
    altitudeMin: input.altitudeMin,
    altitudeMax: input.altitudeMax,
    harvestYear: null,
    roastLevel: 'No informado',
    roasterFlavorNotes: [...new Set(input.roasterFlavorNotes.map((item) => item.trim()).filter(Boolean))].slice(0, 12),
    description: 'Ficha abierta pendiente de completar.',
    referencePrice: null,
    packageWeight: input.packageWeight,
    availabilityStatus: 'available',
    verificationStatus: 'community',
    createdByUid: userId,
    searchKeywords: searchKeywords(
      input.name,
      input.roasterName,
      input.country,
      input.roastedInCountry,
      input.roastMonth,
      process,
      input.originRegion,
      input.farm,
      input.producer,
      input.lotCode,
      input.varieties.join(' '),
      input.roasterFlavorNotes.join(' '),
    ),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateCommunityCoffee(userId: string, coffeeId: string, input: EditableCoffeeInput) {
  const ref = doc(db, 'coffees', coffeeId),
    snapshot = await getDoc(ref)
  if (!snapshot.exists() || snapshot.data().createdByUid !== userId)
    throw new Error('No puedes editar esta ficha.')
  const name = input.name.trim(),
    roasterName = input.roasterName.trim(),
    process = input.process.trim() || 'No informado'
  const varieties = [...new Set(input.varieties.map((item) => item.trim()).filter(Boolean))].slice(0, 12)
  const roasterFlavorNotes = [
    ...new Set(input.roasterFlavorNotes.map((item) => item.trim()).filter(Boolean)),
  ].slice(0, 12)
  const purchaseUrl = normalizePurchaseUrl(input.purchaseUrl)
  await updateDoc(ref, {
    ...input,
    name,
    roasterName,
    process,
    varieties,
    roasterFlavorNotes,
    purchaseUrl,
    country: input.country.trim(),
    roastedInCountry: input.roastedInCountry.trim(),
    roastMonth: input.roastMonth,
    originRegion: input.originRegion.trim(),
    farm: input.farm.trim(),
    producer: input.producer.trim(),
    roastLevel: input.roastLevel.trim() || 'No informado',
    description: input.description.trim(),
    imageDataUrl: input.imageDataUrl ?? null,
    nameNormalized: normalizeText(name),
    roasterId: normalizeText(roasterName).replace(/\s/g, '-'),
    searchKeywords: searchKeywords(
      name,
      roasterName,
      input.country,
      input.roastedInCountry,
      input.roastMonth,
      process,
      input.originRegion,
      input.farm,
      input.producer,
      varieties.join(' '),
      roasterFlavorNotes.join(' '),
    ),
    updatedAt: serverTimestamp(),
  })
}

export async function saveCoffee(userId: string, coffeeId: string, saved = true) {
  const ref = doc(db, 'savedCoffees', `${userId}_${coffeeId}`)
  return saved ? setDoc(ref, { userId, coffeeId, createdAt: serverTimestamp() }) : deleteDoc(ref)
}

export async function toggleLike(userId: string, cafeLogId: string, liked: boolean) {
  const ref = doc(db, 'likes', `${userId}_${cafeLogId}`)
  return liked ? setDoc(ref, { userId, cafeLogId, createdAt: serverTimestamp() }) : deleteDoc(ref)
}

export async function saveCafeLog(userId: string, cafeLogId: string, saved = true) {
  const ref = doc(db, 'savedCafeLogs', `${userId}_${cafeLogId}`)
  return saved ? setDoc(ref, { userId, cafeLogId, createdAt: serverTimestamp() }) : deleteDoc(ref)
}

export async function follow(userId: string, followingId: string, active: boolean) {
  const ref = doc(db, 'follows', `${userId}_${followingId}`)
  return active
    ? setDoc(ref, { followerId: userId, followingId, createdAt: serverTimestamp() })
    : deleteDoc(ref)
}

export type SocialTargetType = 'cafeLog' | 'brewAttempt' | 'recipe' | 'brewCollaboration'

function socialTargetRef(targetType: SocialTargetType, targetId: string) {
  const collections: Record<SocialTargetType, string> = {
    cafeLog: 'cafeLogs',
    brewAttempt: 'brewAttempts',
    recipe: 'recipes',
    brewCollaboration: 'brewCollaborations',
  }
  return doc(db, collections[targetType], targetId)
}

function socialTargetOwner(targetType: SocialTargetType, data: Record<string, unknown>) {
  const field = targetType === 'recipe' ? 'authorId' : targetType === 'brewCollaboration' ? 'hostId' : 'userId'
  return typeof data[field] === 'string' ? data[field] : null
}

function socialTargetRoute(targetType: SocialTargetType, targetId: string) {
  if (targetType === 'recipe') return `/recetas/${targetId}`
  if (targetType === 'brewCollaboration') return `/sesiones/${targetId}`
  return `/resultados/${targetId}`
}

function isCurrentRateWindow(value: unknown, milliseconds: number) {
  return value instanceof Timestamp && Date.now() < value.toMillis() + milliseconds
}

export async function addSocialComment(
  user: UserProfile,
  targetType: SocialTargetType,
  targetId: string,
  body: string,
  parentId: string | null = null,
) {
  const cleanBody = body.trim().slice(0, 500)
  if (!cleanBody) throw new Error('Escribe un comentario antes de enviarlo.')
  const commentRef = doc(collection(db, 'comments'))
  const rateRef = doc(db, 'socialRateLimits', `${user.uid}_comment`)
  const targetRef = socialTargetRef(targetType, targetId)

  await runTransaction(db, async (transaction) => {
    const [target, rate] = await Promise.all([transaction.get(targetRef), transaction.get(rateRef)])
    if (!target.exists()) throw new Error('El contenido ya no está disponible.')
    const targetOwnerId = socialTargetOwner(targetType, target.data())
    const currentWindow = rate.exists() && isCurrentRateWindow(rate.data().windowStartedAt, 60_000)
    const nextCount = currentWindow ? Number(rate.data().count ?? 0) + 1 : 1
    if (nextCount > 10) throw new Error('Has enviado muchos comentarios. Intenta nuevamente en un minuto.')

    transaction.set(rateRef, {
      uid: user.uid,
      action: 'comment',
      windowStartedAt: currentWindow ? rate.data().windowStartedAt : serverTimestamp(),
      count: nextCount,
      lastOperationId: commentRef.id,
      updatedAt: serverTimestamp(),
    })
    transaction.set(commentRef, {
      userId: user.uid,
      username: user.username,
      userDisplayName: user.displayName,
      ...(targetType === 'cafeLog' ? { cafeLogId: targetId } : {}),
      targetType,
      targetId,
      targetOwnerId,
      parentId,
      body: cleanBody,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      deletedAt: null,
    })
    if (targetOwnerId && targetOwnerId !== user.uid) {
      transaction.set(doc(db, 'notifications', `${targetOwnerId}_comment_${commentRef.id}_comment`), {
        recipientId: targetOwnerId,
        actorId: user.uid,
        type: 'comment',
        sourceType: 'comment',
        sourceId: commentRef.id,
        title: 'Nuevo comentario',
        body: `${user.displayName}: ${cleanBody}`.slice(0, 300),
        route: socialTargetRoute(targetType, targetId),
        createdAt: serverTimestamp(),
        readAt: null,
      })
    }
  })
  return commentRef
}

export function addComment(user: UserProfile, cafeLogId: string, body: string) {
  return addSocialComment(user, 'cafeLog', cafeLogId, body)
}

export async function listSocialComments(targetType: SocialTargetType, targetId: string) {
  return docsOf<{
    id: string
    userId: string
    username: string
    userDisplayName: string
    body: string
    createdAt: unknown
  }>(
    await getDocs(
      query(
        collection(db, 'comments'),
        where('targetType', '==', targetType),
        where('targetId', '==', targetId),
        where('deletedAt', '==', null),
        orderBy('createdAt', 'asc'),
        limit(30),
      ),
    ),
  )
}

export async function getLogSocialCounts(cafeLogId: string) {
  const [likes, comments] = await Promise.all([
    getCountFromServer(query(collection(db, 'likes'), where('cafeLogId', '==', cafeLogId))),
    getCountFromServer(
      query(collection(db, 'comments'), where('cafeLogId', '==', cafeLogId), where('deletedAt', '==', null)),
    ),
  ])
  return { likes: likes.data().count, comments: comments.data().count }
}

export async function getLogSocialState(userId: string, cafeLogId: string) {
  const [like, saved] = await Promise.all([
    getDoc(doc(db, 'likes', `${userId}_${cafeLogId}`)),
    getDoc(doc(db, 'savedCafeLogs', `${userId}_${cafeLogId}`)),
  ])
  return { liked: like.exists(), saved: saved.exists() }
}

export async function listComments(cafeLogId: string) {
  return docsOf<{
    id: string
    userId: string
    username: string
    userDisplayName: string
    body: string
    createdAt: unknown
  }>(
    await getDocs(
      query(
        collection(db, 'comments'),
        where('cafeLogId', '==', cafeLogId),
        where('deletedAt', '==', null),
        orderBy('createdAt', 'asc'),
        limit(30),
      ),
    ),
  )
}

export async function reportContent(
  reporterUid: string,
  targetType: 'cafeLog' | 'comment' | 'coffee',
  targetId: string,
  reason: string,
) {
  const ref = doc(db, 'reports', `${reporterUid}_${targetType}_${targetId}`)
  if ((await getDoc(ref)).exists()) return ref.id
  await setDoc(ref, {
    reporterUid,
    targetType,
    targetId,
    reason,
    description: '',
    status: 'open',
    createdAt: serverTimestamp(),
    reviewedAt: null,
  })
  return ref.id
}

export async function getProfileByUsername(username: string): Promise<UserProfile | null> {
  try {
    const normalized = normalizeText(username)
    const reservation = await getDoc(doc(db, 'usernames', normalized))
    const ownerUid = reservation.data()?.ownerUid
    if (typeof ownerUid === 'string') {
      const snapshot = await getDoc(doc(db, 'users', ownerUid))
      return snapshot.exists() ? ({ uid: snapshot.id, ...snapshot.data() } as UserProfile) : null
    }
    const legacy = await getDocs(
      query(
        collection(db, 'users'),
        where('usernameNormalized', '==', normalized),
        limit(1),
      ),
    )
    return legacy.empty ? null : ({ uid: legacy.docs[0]!.id, ...legacy.docs[0]!.data() } as UserProfile)
  } catch {
    return null
  }
}

export async function getUserPreferences(userId: string): Promise<UserPreferences | null> {
  const snapshot = await getDoc(doc(db, 'userPreferences', userId))
  if (!snapshot.exists()) return null
  const data = snapshot.data()
  const scores = ['sweetness', 'acidity', 'body', 'intensity', 'fermentation'] as const
  if (scores.some((key) => typeof data[key] !== 'number' || !Number.isFinite(data[key]))) return null
  return {
    sweetness: data.sweetness,
    acidity: data.acidity,
    body: data.body,
    intensity: data.intensity,
    fermentation: data.fermentation,
    methods: Array.isArray(data.methods)
      ? data.methods.filter((item): item is string => typeof item === 'string').slice(0, 10)
      : [],
    favoriteFamilies: Array.isArray(data.favoriteFamilies)
      ? data.favoriteFamilies
          .filter((item): item is UserPreferences['favoriteFamilies'][number] => typeof item === 'string')
          .slice(0, 11)
      : [],
  }
}

export async function getSavedCoffeeIds(userId: string) {
  try {
    return docsOf<{ id: string; coffeeId: string }>(
      await getDocs(query(collection(db, 'savedCoffees'), where('userId', '==', userId), limit(100))),
    ).map((item) => item.coffeeId)
  } catch {
    return []
  }
}

export async function isAdmin(userId: string) {
  try {
    return (await getDoc(doc(db, 'admins', userId))).exists()
  } catch {
    return false
  }
}

export async function getAdminQueue(name: 'reports' | 'coffees') {
  const ref =
    name === 'reports'
      ? query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(30))
      : query(
          collection(db, 'coffees'),
          where('verificationStatus', 'in', ['community', 'pending_review']),
          limit(30),
        )
  return docsOf<Record<string, unknown>>(await getDocs(ref))
}

export async function moderateCoffee(adminUid: string, coffeeId: string, status: 'verified' | 'archived') {
  const batch = writeBatch(db)
  batch.update(doc(db, 'coffees', coffeeId), { verificationStatus: status, updatedAt: serverTimestamp() })
  const event = doc(collection(db, 'moderationEvents'))
  batch.set(event, {
    adminUid,
    action: `coffee_${status}`,
    targetType: 'coffee',
    targetId: coffeeId,
    createdAt: serverTimestamp(),
  })
  await batch.commit()
}

export async function resolveReport(
  adminUid: string,
  reportId: string,
  targetType: string,
  targetId: string,
  hide: boolean,
) {
  const batch = writeBatch(db)
  batch.update(doc(db, 'reports', reportId), {
    status: hide ? 'actioned' : 'dismissed',
    reviewedAt: serverTimestamp(),
  })
  if (hide && targetType === 'cafeLog')
    batch.update(doc(db, 'cafeLogs', targetId), { status: 'hidden', updatedAt: serverTimestamp() })
  if (hide && targetType === 'comment')
    batch.update(doc(db, 'comments', targetId), {
      deletedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  const event = doc(collection(db, 'moderationEvents'))
  batch.set(event, {
    adminUid,
    action: hide ? 'content_hidden' : 'report_dismissed',
    targetType,
    targetId,
    reportId,
    createdAt: serverTimestamp(),
  })
  await batch.commit()
}
