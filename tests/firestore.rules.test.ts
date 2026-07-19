import { readFile } from 'node:fs/promises'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  deleteField,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'

let env: RulesTestEnvironment
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-cafelog-rules',
    firestore: { rules: await readFile('firestore.rules', 'utf8') },
  })
})
beforeEach(() => env.clearFirestore())
afterAll(() => env.cleanup())
const profile = (uid: string) => ({
  uid,
  displayName: 'Persona Café',
  username: `user_${uid}`,
  usernameNormalized: `user_${uid}`,
  avatarUrl: null,
  bio: '',
  region: null,
  commune: null,
  experienceLevel: 'Aficionado',
  onboardingCompleted: true,
  profileVisibility: 'public',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
})
const log = (uid: string, overrides: Record<string, unknown> = {}) => ({
  userId: uid,
  username: `user_${uid}`,
  userDisplayName: 'Persona',
  userAvatarUrl: null,
  coffeeId: 'coffee',
  coffeeName: 'Café',
  roasterId: 'roaster',
  roasterName: 'Tostador',
  method: 'V60',
  brewedAt: '2026-07-14',
  activeBagId: null,
  blindTasting: false,
  coffeeDose: 0,
  waterAmount: 0,
  ratio: 0,
  temperature: 0,
  brewTimeSeconds: 0,
  grinder: '',
  grindSetting: '',
  filterType: '',
  waterDescription: '',
  pours: '',
  agitation: '',
  recipeText: '',
  tastingMode: 'simple',
  overallRating: 4,
  repurchase: true,
  sweetness: 4,
  acidity: 3,
  body: 3,
  intensity: 3,
  fermentation: 1,
  aroma: 0,
  balance: 0,
  cleanliness: 0,
  texture: 0,
  aftertaste: 0,
  complexity: 0,
  uniformity: 0,
  score100: null,
  flavorFamilies: ['Frutal'],
  descriptors: ['durazno'],
  defects: [],
  personalNotes: '',
  parentCafeLogId: null,
  rootCafeLogId: null,
  replicationType: null,
  experimentId: null,
  experimentOption: null,
  isPreferredRecipe: false,
  visibility: 'public',
  status: 'published',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...overrides,
})
const bag = (uid: string) => ({
  userId: uid,
  coffeeId: 'coffee',
  coffeeName: 'Café',
  roasterName: 'Tostador',
  country: 'Colombia',
  roastedInCountry: 'Chile',
  roastMonth: '2026-07',
  process: 'Natural',
  openedAt: '2026-07-14',
  roastDate: null,
  initialWeightGrams: 250,
  remainingWeightGrams: 250,
  status: 'unopened',
  preferredCafeLogId: null,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
})
const brewSession = (uid: string, id = 'session', overrides: Record<string, unknown> = {}) => ({
  id,
  userId: uid,
  coffeeId: 'coffee',
  recipeId: 'recipe',
  recipeVersionId: 'v1',
  mode: 'timer_only',
  status: 'created',
  targetDurationSeconds: 180,
  targetTotalWaterGrams: 250,
  measurementSource: 'timer_only',
  protocolSnapshot: {
    id: 'protocol-v1',
    recipeId: 'recipe',
    recipeVersionId: 'v1',
    method: 'V60',
    title: 'Tres vertidos',
    coffeeDoseGrams: 15,
    totalWaterGrams: 250,
    targetDurationSeconds: 180,
    steps: [],
    schemaVersion: 1,
  },
  currentStepIndex: 0,
  accumulatedElapsedMs: 0,
  analysisMethodVersion: 'brewprint-phase1-v1',
  schemaVersion: 1,
  eventCount: 0,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...overrides,
})
const brewEvent = (overrides: Record<string, unknown> = {}) => ({
  id: 'event-1',
  eventIndex: 0,
  type: 'session_started',
  elapsedMs: 0,
  source: 'system_timer',
  createdAtClientIso: '2026-07-15T12:00:00.000Z',
  ...overrides,
})

describe('reglas Firestore', () => {
  it('permite lectura pública del perfil', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users', 'a'), profile('a')))
    await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), 'users', 'a')))
  })
  it('permite crear perfil propio y bloquea el ajeno', async () => {
    const own = env.authenticatedContext('a').firestore()
    const batch = writeBatch(own)
    batch.set(doc(own, 'users', 'a'), profile('a'))
    batch.set(doc(own, 'usernames', 'user_a'), {
      ownerUid: 'a',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    await assertSucceeds(batch.commit())
    await assertFails(setDoc(doc(env.authenticatedContext('a').firestore(), 'users', 'b'), profile('b')))
  })
  it('protege datos privados', async () => {
    await env.withSecurityRulesDisabled((c) =>
      setDoc(doc(c.firestore(), 'userPrivate', 'a'), {
        email: 'a@a.cl',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    )
    await assertSucceeds(getDoc(doc(env.authenticatedContext('a').firestore(), 'userPrivate', 'a')))
    await assertFails(getDoc(doc(env.authenticatedContext('b').firestore(), 'userPrivate', 'a')))
  })
  it('permite leer y editar preferencias propias y bloquea las ajenas', async () => {
    const preferences = {
      sweetness: 4,
      acidity: 3,
      body: 2,
      intensity: 4,
      fermentation: 1,
      methods: ['V60'],
      favoriteFamilies: ['Frutal'],
      updatedAt: serverTimestamp(),
    }
    await assertSucceeds(
      setDoc(doc(env.authenticatedContext('a').firestore(), 'userPreferences', 'a'), preferences),
    )
    await assertSucceeds(getDoc(doc(env.authenticatedContext('a').firestore(), 'userPreferences', 'a')))
    await assertFails(getDoc(doc(env.authenticatedContext('b').firestore(), 'userPreferences', 'a')))
    await assertFails(
      setDoc(doc(env.authenticatedContext('b').firestore(), 'userPreferences', 'a'), preferences),
    )
  })
  it('rechaza preferencias sin método o con campos arbitrarios', async () => {
    const db = env.authenticatedContext('a').firestore()
    const base = {
      sweetness: 4,
      acidity: 3,
      body: 2,
      intensity: 4,
      fermentation: 1,
      favoriteFamilies: ['Frutal'],
      updatedAt: serverTimestamp(),
    }
    await assertFails(setDoc(doc(db, 'userPreferences', 'a'), { ...base, methods: [] }))
    await assertFails(setDoc(doc(db, 'userPreferences', 'a'), { ...base, methods: ['V60'], inventado: true }))
  })
  it('impide que el cliente se haga administrador', async () => {
    await assertFails(setDoc(doc(env.authenticatedContext('a').firestore(), 'admins', 'a'), { active: true }))
  })
  it('permite al autor editar su ficha y foto, pero bloquea a otras cuentas', async () => {
    const db = env.authenticatedContext('a').firestore(),
      coffee = {
        name: '27',
        nameNormalized: '27',
        roasterId: 'we-are-four',
        roasterName: 'We Are Four',
        country: 'Colombia',
        roastedInCountry: 'Chile',
        roastMonth: '2026-07',
        process: 'Lavado',
        verificationStatus: 'community',
        createdByUid: 'a',
        imageDataUrl: 'data:image/webp;base64,AAAA',
        purchaseUrl: 'https://tienda.cl/cafes/27',
        searchKeywords: ['27', 'colombia', 'chile', 'julio'],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    await assertSucceeds(setDoc(doc(db, 'coffees', '27-julio'), coffee))
    await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), 'coffees', '27-julio')))
    await assertSucceeds(
      updateDoc(doc(db, 'coffees', '27-julio'), {
        roastedInCountry: 'Chile',
        roastMonth: '2026-08',
        imageDataUrl: 'data:image/jpeg;base64,BBBB',
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(env.authenticatedContext('b').firestore(), 'coffees', '27-julio'), {
        roastMonth: '2026-09',
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(db, 'coffees', '27-julio'), {
        purchaseUrl: 'http://tienda-insegura.cl/cafe',
        updatedAt: serverTimestamp(),
      }),
    )
  })
  it('rechaza fotos con formato peligroso o demasiado grandes', async () => {
    const db = env.authenticatedContext('a').firestore(),
      base = {
        name: '27',
        nameNormalized: '27',
        roasterId: 'we-are-four',
        roasterName: 'We Are Four',
        country: 'Colombia',
        roastedInCountry: 'Chile',
        roastMonth: '2026-07',
        process: 'Lavado',
        verificationStatus: 'community',
        createdByUid: 'a',
        searchKeywords: ['27'],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    await assertFails(
      setDoc(doc(db, 'coffees', 'html'), { ...base, imageDataUrl: 'data:text/html;base64,AAAA' }),
    )
    await assertFails(
      setDoc(doc(db, 'coffees', 'large'), {
        ...base,
        imageDataUrl: `data:image/webp;base64,${'A'.repeat(100000)}`,
      }),
    )
  })
  it('rechaza rangos sensoriales inválidos', async () => {
    const db = env.authenticatedContext('a').firestore()
    await assertFails(
      setDoc(doc(db, 'cafeLogs', 'x'), {
        userId: 'a',
        visibility: 'public',
        status: 'published',
        method: 'V60',
        coffeeDose: 15,
        waterAmount: 250,
        temperature: 92,
        overallRating: 9,
        sweetness: 3,
        acidity: 3,
        body: 3,
        intensity: 3,
        fermentation: 1,
        descriptors: [],
        flavorFamilies: [],
        personalNotes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    )
  })
  it('permite registro rápido propio y bloquea cambiar su derivación', async () => {
    const db = env.authenticatedContext('a').firestore()
    await assertSucceeds(setDoc(doc(db, 'cafeLogs', 'base'), log('a')))
    await assertFails(
      updateDoc(doc(db, 'cafeLogs', 'base'), { parentCafeLogId: 'otro', updatedAt: serverTimestamp() }),
    )
  })
  it('protege bolsas activas y sus campos de propiedad', async () => {
    const own = env.authenticatedContext('a').firestore(),
      other = env.authenticatedContext('b').firestore()
    await assertSucceeds(setDoc(doc(own, 'activeBags', 'bag-a'), bag('a')))
    await assertSucceeds(getDoc(doc(own, 'activeBags', 'bag-a')))
    await assertFails(getDoc(doc(other, 'activeBags', 'bag-a')))
    await assertSucceeds(
      updateDoc(doc(own, 'activeBags', 'bag-a'), { remainingWeightGrams: 230, updatedAt: serverTimestamp() }),
    )
    await assertFails(
      updateDoc(doc(own, 'activeBags', 'bag-a'), { userId: 'b', updatedAt: serverTimestamp() }),
    )
  })
  it('impide crear una bolsa a nombre de otra persona', async () => {
    await assertFails(
      setDoc(doc(env.authenticatedContext('a').firestore(), 'activeBags', 'foreign'), bag('b')),
    )
  })
  it('acepta reacciones determinísticas y valida el descriptor explícito', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'cafeLogs', 'target'), log('b')))
    const db = env.authenticatedContext('a').firestore()
    const valid = {
      userId: 'a',
      targetId: 'target',
      targetType: 'cafeLog',
      reactionType: 'also_perceived',
      descriptor: 'durazno',
      createdAt: serverTimestamp(),
    }
    await assertSucceeds(setDoc(doc(db, 'reactions', 'a_target_also_perceived'), valid))
    await assertFails(
      setDoc(doc(db, 'reactions', 'a_target_useful'), {
        ...valid,
        reactionType: 'also_perceived',
        descriptor: 'cacao',
      }),
    )
    await assertSucceeds(deleteDoc(doc(db, 'reactions', 'a_target_also_perceived')))
  })
  it('protege comparaciones y solo enlaza CafeLogs participantes', async () => {
    const db = env.authenticatedContext('a').firestore(),
      other = env.authenticatedContext('b').firestore()
    const experiment = {
      userId: 'a',
      coffeeId: 'coffee',
      activeBagId: null,
      type: 'temperature',
      hypothesis: null,
      controlledVariables: ['café', 'dosis'],
      changedVariable: 'temperature',
      valueA: '92',
      valueB: '95',
      cafeLogAId: null,
      cafeLogBId: null,
      preferredOption: null,
      conclusion: null,
      status: 'draft',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    await assertSucceeds(setDoc(doc(db, 'experiments', 'exp'), experiment))
    await assertFails(getDoc(doc(other, 'experiments', 'exp')))
    await assertSucceeds(
      setDoc(doc(db, 'cafeLogs', 'log-a'), log('a', { experimentId: 'exp', experimentOption: 'A' })),
    )
    await assertSucceeds(
      updateDoc(doc(db, 'experiments', 'exp'), {
        cafeLogAId: 'log-a',
        status: 'in_progress',
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(db, 'experiments', 'exp'), { cafeLogBId: 'log-a', updatedAt: serverTimestamp() }),
    )
  })
  it('protege propiedad e inmutabilidad de preparaciones estructuradas', async () => {
    const own = env.authenticatedContext('a').firestore(),
      other = env.authenticatedContext('b').firestore()
    const attempt = {
      userId: 'a',
      coffeeId: 'coffee',
      method: 'V60',
      coffeeDoseGrams: 15,
      waterInputGrams: 250,
      overallPreference: 4,
      flavorFamilies: ['Frutal'],
      descriptors: ['durazno'],
      defects: [],
      visibility: 'public',
      status: 'draft',
      source: 'original',
      dataOrigin: 'native',
      schemaVersion: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    await assertSucceeds(setDoc(doc(own, 'brewAttempts', 'attempt'), attempt))
    await assertFails(
      updateDoc(doc(other, 'brewAttempts', 'attempt'), {
        overallPreference: 5,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertSucceeds(
      updateDoc(doc(own, 'brewAttempts', 'attempt'), { status: 'published', updatedAt: serverTimestamp() }),
    )
    await assertSucceeds(
      updateDoc(doc(own, 'brewAttempts', 'attempt'), {
        overallPreference: 5,
        flavorFamilies: ['Frutal', 'Cítrico'],
        descriptors: ['durazno', 'jazmín'],
        personalNotes: 'Mejoró al enfriarse.',
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(own, 'brewAttempts', 'attempt'), {
        method: 'Aeropress',
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(deleteDoc(doc(own, 'brewAttempts', 'attempt')))
  })
  it('hace inmutables las versiones y evita réplicas en nombre de otro', async () => {
    const own = env.authenticatedContext('a').firestore(),
      other = env.authenticatedContext('b').firestore()
    const recipe = {
      authorId: 'a',
      coffeeId: 'coffee',
      method: 'V60',
      title: 'Receta base',
      objective: 'Mayor dulzor',
      rootRecipeId: 'recipe',
      visibility: 'public',
      status: 'experimental',
      currentVersionId: 'v1',
      schemaVersion: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    await assertSucceeds(setDoc(doc(own, 'recipes', 'recipe'), recipe))
    await assertSucceeds(
      setDoc(doc(own, 'recipeVersions', 'v1'), {
        recipeId: 'recipe',
        versionNumber: 1,
        parameters: { method: 'V60', coffeeDoseGrams: 15, waterInputGrams: 250, ratioWaterPerCoffee: 16.67 },
        changeSummary: 'Versión inicial',
        createdByUserId: 'a',
        schemaVersion: 1,
        createdAt: serverTimestamp(),
      }),
    )
    await assertFails(updateDoc(doc(own, 'recipeVersions', 'v1'), { changeSummary: 'Reescrita' }))
    await assertSucceeds(
      setDoc(doc(own, 'brewAttempts', 'attempt-replica'), {
        userId: 'a',
        coffeeId: 'coffee',
        recipeId: 'recipe',
        recipeVersionId: 'v1',
        method: 'V60',
        flavorFamilies: [],
        descriptors: [],
        defects: [],
        visibility: 'public',
        status: 'published',
        source: 'replication',
        dataOrigin: 'native',
        schemaVersion: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    )
    const replication = {
      recipeId: 'recipe',
      recipeVersionId: 'v1',
      originalAuthorId: 'a',
      replicatingUserId: 'a',
      brewAttemptId: 'attempt-replica',
      replicationType: 'exact',
      comparability: 'high',
      changedFields: [],
      schemaVersion: 1,
      createdAt: serverTimestamp(),
    }
    await assertSucceeds(setDoc(doc(own, 'recipeReplications', 'rep'), replication))
    await assertFails(
      setDoc(doc(other, 'recipeReplications', 'fake'), { ...replication, replicatingUserId: 'a' }),
    )
  })
  it('protege BrewSessions y bloquea cambios de propiedad o reabrir una sesión completada', async () => {
    const own = env.authenticatedContext('a').firestore(),
      other = env.authenticatedContext('b').firestore()
    await assertSucceeds(setDoc(doc(own, 'brewSessions', 'session'), brewSession('a')))
    await assertSucceeds(getDoc(doc(own, 'brewSessions', 'session')))
    await assertFails(getDoc(doc(other, 'brewSessions', 'session')))
    await assertFails(
      updateDoc(doc(own, 'brewSessions', 'session'), { userId: 'b', updatedAt: serverTimestamp() }),
    )
    await assertSucceeds(
      updateDoc(doc(own, 'brewSessions', 'session'), {
        status: 'completed',
        actualDurationSeconds: 180,
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(own, 'brewSessions', 'session'), { status: 'running', updatedAt: serverTimestamp() }),
    )
  })
  it('permite una sola marca de descuento de inventario y mantiene bolsa, dosis y marca inmutables', async () => {
    const own = env.authenticatedContext('a').firestore(),
      marker = Timestamp.fromMillis(1_752_580_800_000)
    await setDoc(doc(own, 'activeBags', 'bag-a'), bag('a'))
    await setDoc(
      doc(own, 'brewSessions', 'session'),
      brewSession('a', 'session', { activeBagId: 'bag-a', status: 'running' }),
    )
    const completion = writeBatch(own)
    completion.update(doc(own, 'activeBags', 'bag-a'), {
      remainingWeightGrams: 235,
      status: 'dialing_in',
      updatedAt: serverTimestamp(),
    })
    completion.update(doc(own, 'brewSessions', 'session'), {
      status: 'completed',
      actualDurationSeconds: 180,
      completedAt: marker,
      inventoryDeductedAt: marker,
      inventoryDeductedDoseGrams: 15,
      updatedAt: serverTimestamp(),
    })
    await assertSucceeds(completion.commit())
    await assertSucceeds(
      updateDoc(doc(own, 'brewSessions', 'session'), {
        inventoryDeductedAt: marker,
        inventoryDeductedDoseGrams: 15,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(own, 'brewSessions', 'session'), {
        inventoryDeductedDoseGrams: 30,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(own, 'brewSessions', 'session'), {
        inventoryDeductedAt: Timestamp.fromMillis(marker.toMillis() + 1),
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(own, 'brewSessions', 'session'), { activeBagId: null, updatedAt: serverTimestamp() }),
    )
  })
  it('valida que el equipo BrewPrint seleccionado pertenezca al usuario', async () => {
    const own = env.authenticatedContext('a').firestore(),
      other = env.authenticatedContext('b').firestore()
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'brewSetups', 'setup-a'), {
        userId: 'a',
        name: 'Casa',
        method: 'V60',
      })
    })
    await assertSucceeds(
      setDoc(
        doc(own, 'brewSessions', 'own-setup'),
        brewSession('a', 'own-setup', { brewSetupId: 'setup-a' }),
      ),
    )
    await assertFails(
      setDoc(
        doc(other, 'brewSessions', 'foreign-setup'),
        brewSession('b', 'foreign-setup', { brewSetupId: 'setup-a' }),
      ),
    )
  })
  it('valida tipos, tiempos, masas y el máximo verificable de 64 slots de eventos', async () => {
    const own = env.authenticatedContext('a').firestore()
    const batch = writeBatch(own)
    batch.set(
      doc(own, 'brewSessions', 'session'),
      brewSession('a', 'session', { status: 'running', eventCount: 1 }),
    )
    batch.set(doc(own, 'brewSessions', 'session', 'events', '0'), brewEvent())
    await assertSucceeds(batch.commit())
    await assertFails(
      setDoc(
        doc(own, 'brewSessions', 'session', 'events', '1'),
        brewEvent({ eventIndex: 1, type: 'audio_detected' }),
      ),
    )
    await assertFails(
      setDoc(doc(own, 'brewSessions', 'session', 'events', '1'), brewEvent({ eventIndex: 1, elapsedMs: -1 })),
    )
    await assertFails(
      setDoc(
        doc(own, 'brewSessions', 'session', 'events', '1'),
        brewEvent({ eventIndex: 1, type: 'mass_checkpoint', actualMassGrams: -2 }),
      ),
    )
    await assertFails(
      setDoc(doc(own, 'brewSessions', 'session', 'events', '64'), brewEvent({ eventIndex: 64 })),
    )
  })
  it('protege inventario de equipo y configuraciones por propietario', async () => {
    const own = env.authenticatedContext('a').firestore(),
      other = env.authenticatedContext('b').firestore()
    await assertSucceeds(
      setDoc(doc(own, 'userEquipment', 'grinder-a'), {
        userId: 'a',
        type: 'grinder',
        brand: 'Timemore',
        model: 'C3',
        grindAdjustmentSystem: 'clicks',
        grindUnit: 'click',
        zeroReference: 'cierre',
        calibrationNotes: '',
        modifications: '',
        isPublic: false,
        schemaVersion: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(getDoc(doc(other, 'userEquipment', 'grinder-a')))
    await assertSucceeds(
      setDoc(doc(own, 'brewSetups', 'home'), {
        userId: 'a',
        name: 'V60 en casa',
        method: 'V60',
        grinderEquipmentId: 'grinder-a',
        additionalEquipmentIds: [],
        isDefaultForMethod: true,
        schemaVersion: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(other, 'brewSetups', 'home'), { name: 'Ajena', updatedAt: serverTimestamp() }),
    )
  })
  it('permite editar y borrar una tetera propia sin dejar referencias en configuraciones', async () => {
    const own = env.authenticatedContext('a').firestore(),
      other = env.authenticatedContext('b').firestore()
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await setDoc(doc(db, 'userEquipment', 'kettle-main'), {
        userId: 'a',
        type: 'kettle',
        brand: 'Hario',
        model: 'Buono',
        nickname: 'Principal',
        isPublic: false,
        schemaVersion: 1,
        createdAt: Timestamp.fromMillis(1000),
        updatedAt: Timestamp.fromMillis(1000),
      })
      await setDoc(doc(db, 'userEquipment', 'kettle-duplicate'), {
        userId: 'a',
        type: 'kettle',
        brand: 'Hario',
        model: 'Buono',
        nickname: 'Duplicada',
        isPublic: false,
        schemaVersion: 1,
        createdAt: Timestamp.fromMillis(1000),
        updatedAt: Timestamp.fromMillis(1000),
      })
      await setDoc(doc(db, 'brewSetups', 'v60-home'), {
        userId: 'a',
        name: 'V60 en casa',
        method: 'V60',
        kettleEquipmentId: 'kettle-duplicate',
        additionalEquipmentIds: ['kettle-main', 'kettle-duplicate'],
        schemaVersion: 1,
        createdAt: Timestamp.fromMillis(1000),
        updatedAt: Timestamp.fromMillis(1000),
      })
    })

    await assertSucceeds(
      updateDoc(doc(own, 'userEquipment', 'kettle-duplicate'), {
        nickname: 'Tetera de respaldo',
        updatedAt: serverTimestamp(),
      }),
    )
    const edited = await getDoc(doc(own, 'userEquipment', 'kettle-duplicate'))
    expect(edited.data()?.nickname).toBe('Tetera de respaldo')
    expect((edited.data()?.createdAt as Timestamp).toMillis()).toBe(1000)
    await assertFails(deleteDoc(doc(other, 'userEquipment', 'kettle-duplicate')))

    const deletion = writeBatch(own)
    deletion.update(doc(own, 'brewSetups', 'v60-home'), {
      kettleEquipmentId: deleteField(),
      additionalEquipmentIds: ['kettle-main'],
      updatedAt: serverTimestamp(),
    })
    deletion.delete(doc(own, 'userEquipment', 'kettle-duplicate'))
    await assertSucceeds(deletion.commit())

    const setup = await getDoc(doc(own, 'brewSetups', 'v60-home'))
    expect(setup.data()?.kettleEquipmentId).toBeUndefined()
    expect(setup.data()?.additionalEquipmentIds).toEqual(['kettle-main'])
    await env.withSecurityRulesDisabled(async (context) => {
      expect((await getDoc(doc(context.firestore(), 'userEquipment', 'kettle-duplicate'))).exists()).toBe(
        false,
      )
    })
  })
  it('limita pasos y mantiene versiones publicadas inmutables', async () => {
    const own = env.authenticatedContext('a').firestore(),
      recipeRef = doc(own, 'recipes', 'structured'),
      versionRef = doc(own, 'recipeVersions', 'structured-v1'),
      batch = writeBatch(own)
    batch.set(recipeRef, {
      coffeeId: 'coffee',
      authorId: 'a',
      title: 'Tres vertidos',
      slug: 'tres-vertidos',
      objective: 'Dulzor',
      description: '',
      method: 'V60',
      rootRecipeId: 'structured',
      parentRecipeId: null,
      forkedFromRecipeId: null,
      forkedFromVersionId: null,
      visibility: 'public',
      status: 'experimental',
      currentVersionId: 'structured-v1',
      schemaVersion: 2,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    batch.set(versionRef, {
      recipeId: 'structured',
      versionNumber: 1,
      versionLabel: '1.0',
      parameters: { method: 'V60', coffeeDoseGrams: 15, waterInputGrams: 250, ratioWaterPerCoffee: 16.67 },
      steps: [],
      equipmentRequirements: [],
      changeSummary: 'Inicial',
      status: 'experimental',
      createdByUserId: 'a',
      schemaVersion: 2,
      createdAt: serverTimestamp(),
    })
    await assertSucceeds(batch.commit())
    await assertFails(updateDoc(versionRef, { changeSummary: 'Sobrescrita' }))
    await assertFails(
      setDoc(doc(own, 'recipeVersions', 'too-many'), {
        recipeId: 'structured',
        versionNumber: 2,
        versionLabel: '1.1',
        parameters: { method: 'V60', coffeeDoseGrams: 15, waterInputGrams: 250, ratioWaterPerCoffee: 16.67 },
        steps: Array.from({ length: 33 }, (_, index) => ({ id: `s${index}` })),
        equipmentRequirements: [],
        changeSummary: 'Demasiados',
        status: 'experimental',
        createdByUserId: 'a',
        schemaVersion: 2,
        createdAt: serverTimestamp(),
      }),
    )
  })
  it('exige BrewAttempt propio y un ID determinístico para evaluar recetas', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await setDoc(doc(db, 'recipes', 'r'), { authorId: 'a', visibility: 'public', currentVersionId: 'v' })
      await setDoc(doc(db, 'brewAttempts', 'attempt'), { userId: 'a', recipeId: 'r', recipeVersionId: 'v' })
    })
    const own = env.authenticatedContext('a').firestore(),
      evaluation = {
        userId: 'a',
        recipeId: 'r',
        recipeVersionId: 'v',
        brewAttemptId: 'attempt',
        achievedObjective: true,
        overallPreference: 4,
        executionEase: 4,
        wouldRepeat: true,
        replicationType: 'exact',
        changedFields: [],
        comment: '',
        schemaVersion: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    await assertFails(setDoc(doc(own, 'recipeEvaluations', 'random'), evaluation))
    await assertSucceeds(setDoc(doc(own, 'recipeEvaluations', 'a_attempt'), evaluation))
    await assertSucceeds(
      updateDoc(doc(own, 'recipeEvaluations', 'a_attempt'), {
        overallPreference: 5,
        comment: 'Mejoró al enfriarse.',
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(own, 'recipeEvaluations', 'a_attempt'), {
        executionEase: 1,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      setDoc(doc(env.authenticatedContext('b').firestore(), 'recipeEvaluations', 'b_attempt'), {
        ...evaluation,
        userId: 'b',
      }),
    )
  })
  it('permite crear attempt, replicación y evaluación en una sola escritura atómica', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'recipes', 'atomic-recipe'), {
        authorId: 'a',
        visibility: 'public',
        currentVersionId: 'atomic-version',
      })
    })
    const own = env.authenticatedContext('a').firestore()
    const batch = writeBatch(own)
    batch.set(doc(own, 'brewAttempts', 'brew-atomic'), {
      userId: 'a',
      coffeeId: 'coffee',
      recipeId: 'atomic-recipe',
      recipeVersionId: 'atomic-version',
      method: 'V60',
      overallPreference: 4,
      achievedObjective: true,
      flavorFamilies: [],
      descriptors: [],
      defects: [],
      personalNotes: '',
      visibility: 'private',
      status: 'published',
      source: 'replication',
      dataOrigin: 'native',
      schemaVersion: 2,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    batch.set(doc(own, 'recipeReplications', 'brew-atomic'), {
      recipeId: 'atomic-recipe',
      recipeVersionId: 'atomic-version',
      originalAuthorId: 'a',
      replicatingUserId: 'a',
      brewAttemptId: 'brew-atomic',
      replicationType: 'exact',
      comparability: 'high',
      changedFields: [],
      notes: '',
      schemaVersion: 2,
      createdAt: serverTimestamp(),
    })
    batch.set(doc(own, 'recipeEvaluations', 'a_brew-atomic'), {
      userId: 'a',
      recipeId: 'atomic-recipe',
      recipeVersionId: 'atomic-version',
      brewAttemptId: 'brew-atomic',
      replicationId: 'brew-atomic',
      achievedObjective: true,
      overallPreference: 4,
      executionEase: 4,
      wouldRepeat: true,
      replicationType: 'exact',
      changedFields: [],
      comment: '',
      schemaVersion: 2,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    await assertSucceeds(batch.commit())
  })
  it('revalida rangos y estado al editar una opinión', async () => {
    const own = env.authenticatedContext('a').firestore()
    await setDoc(doc(own, 'cafeLogs', 'review'), log('a'))
    await assertSucceeds(
      updateDoc(doc(own, 'cafeLogs', 'review'), {
        overallRating: 5,
        personalNotes: 'Mejoró al enfriarse.',
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(own, 'cafeLogs', 'review'), {
        overallRating: 999,
        status: 'nonsense',
        updatedAt: serverTimestamp(),
      }),
    )
  })

  describe('systemRecipes collection', () => {
    it('allows read by anyone', async () => {
      const unauthDb = env.unauthenticatedContext().firestore()
      await assertSucceeds(getDoc(doc(unauthDb, 'systemRecipes', 'sys-v60-kasuya')))
    })

    it('denies write by normal users', async () => {
      const userDb = env.authenticatedContext('user123').firestore()
      await assertFails(setDoc(doc(userDb, 'systemRecipes', 'sys-v60-kasuya'), { title: 'Test' }))
    })
  })
})
