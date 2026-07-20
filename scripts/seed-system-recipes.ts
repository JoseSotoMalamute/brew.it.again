import { getApps, initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { systemRecipes, validateSystemRecipes } from '../src/data/systemRecipes'

// Ensure we are in a safe environment or explicitly allowing production
const isEmulator = process.env.FIRESTORE_EMULATOR_HOST !== undefined
const allowProd = process.env.ALLOW_PRODUCTION_SEED === 'true'

if (!isEmulator && !allowProd) {
  console.error('ERROR: You are attempting to run the seed script against a production database without explicitly allowing it.')
  console.error('To run this in production, set ALLOW_PRODUCTION_SEED=true')
  process.exit(1)
}

// Validate recipes before touching DB
try {
  validateSystemRecipes(systemRecipes)
  console.log('✅ Local validation passed: 50 system recipes conform to schema.')
} catch (err) {
  console.error('❌ Validation failed:', err)
  process.exit(1)
}

// Initialize Admin SDK if not already initialized
if (!getApps().length) {
  if (isEmulator) {
    initializeApp({ projectId: 'demo-cafelog' })
  } else {
    // Requires GOOGLE_APPLICATION_CREDENTIALS in env
    initializeApp()
  }
}

const db = getFirestore()

async function seed() {
  console.log('🌱 Starting seed process for systemRecipes...')

  const batch = db.batch()
  const collectionRef = db.collection('systemRecipes')

  let count = 0

  for (const recipe of systemRecipes) {
    // Add timestamps
    const docData = {
      ...recipe,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }

    // Idempotent write using set()
    const docRef = collectionRef.doc(recipe.id)
    batch.set(docRef, docData, { merge: true })
    count++

    // Firestore batch limit is 500, we have 50, so one batch is fine.
  }

  await batch.commit()
  console.log(`✅ Successfully seeded ${count} system recipes.`)
}

seed().catch(err => {
  console.error('❌ Seeding failed:', err)
  process.exit(1)
})
