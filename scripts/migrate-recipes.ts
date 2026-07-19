import { readFile, writeFile } from 'node:fs/promises'
import { legacyRecipeToRecipe, legacyRecipeToRecipeVersion } from '../src/adapters/legacyRecipe'
import type { CafeLog } from '../src/types'

const inputFlag = process.argv.find((item) => item.startsWith('--input='))
const outputFlag = process.argv.find((item) => item.startsWith('--output='))
const args = new Set(process.argv.slice(2)), dryRun = !args.has('--confirm') || args.has('--dry-run')
if (!inputFlag) throw new Error('Usa --input=<export.json>. Debe contener cafeLogs y opcionalmente recipes/recipeVersions.')
const source = JSON.parse(await readFile(inputFlag.slice(8), 'utf8')) as { cafeLogs: CafeLog[]; recipes?: Array<{ id: string }>; recipeVersions?: Array<{ id: string }> }
const existingRecipes = new Set((source.recipes ?? []).map((item) => item.id)), existingVersions = new Set((source.recipeVersions ?? []).map((item) => item.id))
const records = source.cafeLogs.filter((log) => log.recipeText || log.pours || log.isPreferredRecipe).map((log) => {
  const recipe = legacyRecipeToRecipe(log), version = legacyRecipeToRecipeVersion(log)
  const recipeExists = existingRecipes.has(recipe.id), versionExists = existingVersions.has(version.id)
  return { sourceId: log.id, recipe: recipeExists ? { operation: 'skip', id: recipe.id } : { operation: 'create', id: recipe.id, payload: recipe }, version: versionExists ? { operation: 'skip', id: version.id } : { operation: 'create', id: version.id, payload: version } }
})
const summary = { mode: dryRun ? 'dry-run' : 'confirmed-plan', sources: records.length, recipesToCreate: records.filter((item) => item.recipe.operation === 'create').length, versionsToCreate: records.filter((item) => item.version.operation === 'create').length, originalsDeleted: 0, idempotency: 'Los IDs determinísticos legacy-<cafeLogId> permiten reejecutar sin duplicados.', warning: 'El plan no inventa datos; missingFields identifica ausencias heredadas.' }
const output = outputFlag?.slice(9) || 'recipe-migration-plan.json'
await writeFile(output, `${JSON.stringify({ summary, records }, null, 2)}\n`, 'utf8')
console.log(JSON.stringify(summary, null, 2))
console.log(`Plan escrito en ${output}. No se modificó Firestore ni se eliminaron CafeLogs.`)
