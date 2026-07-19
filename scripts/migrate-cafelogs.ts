import { readFile, writeFile } from 'node:fs/promises'
import { legacyCafeLogToBrewAttempt } from '../src/adapters/legacyCafeLogToBrewAttempt'
import type { CafeLog } from '../src/types'

type ExportDocument = CafeLog & { id: string }
type MigrationRecord = {
  operation: 'create' | 'skip'
  sourceId: string
  targetId: string
  payload?: ReturnType<typeof legacyCafeLogToBrewAttempt>
  reason?: string
}

const args = new Set(process.argv.slice(2))
const inputFlag = process.argv.find((item) => item.startsWith('--input='))
const outputFlag = process.argv.find((item) => item.startsWith('--output='))
const confirmed = args.has('--confirm')
const dryRun = !confirmed || args.has('--dry-run')
const emulator = args.has('--emulator')
const inputPath = inputFlag?.slice('--input='.length)
const outputPath = outputFlag?.slice('--output='.length) ?? 'migration-plan.json'

if (!inputPath)
  throw new Error('Usa --input=<export.json>. El archivo debe contener { cafeLogs: [], brewAttempts?: [] }.')

const source = JSON.parse(await readFile(inputPath, 'utf8')) as {
  cafeLogs: ExportDocument[]
  brewAttempts?: Array<{ id: string; legacyCafeLogId?: string }>
}
const existingIds = new Set(
  (source.brewAttempts ?? []).flatMap((item) => [item.id, item.legacyCafeLogId].filter(Boolean) as string[]),
)
const records: MigrationRecord[] = source.cafeLogs.map((log) =>
  existingIds.has(log.id)
    ? {
        operation: 'skip',
        sourceId: log.id,
        targetId: log.id,
        reason: 'Ya existe un destino para este CafeLog.',
      }
    : { operation: 'create', sourceId: log.id, targetId: log.id, payload: legacyCafeLogToBrewAttempt(log) },
)

const summary = {
  mode: dryRun ? 'dry-run' : 'confirmed-plan',
  emulator,
  sourceCount: source.cafeLogs.length,
  creates: records.filter((item) => item.operation === 'create').length,
  skips: records.filter((item) => item.operation === 'skip').length,
  originalsDeleted: 0,
  rollback:
    'Eliminar únicamente los brewAttempts cuyo legacyCafeLogId figure en este plan; los cafeLogs originales no se modifican.',
}

await writeFile(outputPath, `${JSON.stringify({ summary, records }, null, 2)}\n`, 'utf8')
console.log(JSON.stringify(summary, null, 2))
console.log(
  `Plan escrito en ${outputPath}. Este script no escribe Firestore: el plan confirmado es el respaldo lógico auditable previo a una importación.`,
)
