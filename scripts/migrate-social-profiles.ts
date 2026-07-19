import { randomUUID } from 'node:crypto'
import { extname } from 'node:path'
import { readFile, writeFile } from 'node:fs/promises'
import { applicationDefault, deleteApp, initializeApp } from 'firebase-admin/app'
import {
  FieldValue,
  getFirestore,
  type DocumentSnapshot,
  type Firestore,
  type Timestamp,
} from 'firebase-admin/firestore'
import {
  SOCIAL_PROFILE_FIELDS,
  buildSocialProfileMigrationPlan,
  buildSocialProfilePatch,
  capturePreviousFields,
  isInvitationPrivacy,
  normalizedUsername,
  profileMatchesPatch,
  type ExportedUser,
  type MigrationRecord,
  type SocialProfileMigrationSource,
  type SocialProfilePatch,
} from './social-profile-migration-core'

type CliOptions = {
  inputPath: string
  outputPath: string
  rollbackOutputPath: string
  apply: boolean
  projectId?: string
  emulator: boolean
  emulatorHost: string
}

type ApplyConflict = {
  uid: string
  username: string
  stage: 'preflight' | 'transaction'
  reason: string
  resolution: string
}

type PreviousField = { existed: boolean; value: unknown }

type PreparedMutation = {
  uid: string
  username: string
  profilePath: string
  reservationPath: string
  profileUpdateTime: string | null
  reservationUpdateTime: string | null
  profilePatch: SocialProfilePatch
  previousProfileFields: Record<string, PreviousField>
  previousReservation: Record<string, unknown> | null
  profileWriteRequired: boolean
  reservationWillBeCreated: boolean
  state: 'prepared' | 'applied' | 'skipped' | 'failed'
  error?: string
}

type RollbackManifest = {
  schemaVersion: 1
  runId: string
  status: 'dry-run-preview' | 'prepared' | 'applied' | 'partial' | 'blocked'
  authoritative: boolean
  generatedAt: string
  completedAt?: string
  target: {
    projectId: string | null
    emulator: boolean
    emulatorHost: string | null
  }
  instructions: string[]
  conflicts: ApplyConflict[]
  records: PreparedMutation[]
}

const ROLLBACK_PROFILE_FIELDS = [...SOCIAL_PROFILE_FIELDS, 'updatedAt'] as const

function readFlag(args: string[], name: string) {
  const prefix = `--${name}=`
  const inline = args.find((argument) => argument.startsWith(prefix))
  if (inline) return inline.slice(prefix.length)
  const index = args.indexOf(`--${name}`)
  return index >= 0 ? args[index + 1] : undefined
}

function deriveRollbackPath(outputPath: string) {
  const extension = extname(outputPath)
  return extension
    ? `${outputPath.slice(0, -extension.length)}.rollback${extension}`
    : `${outputPath}.rollback.json`
}

function parseOptions(args: string[]): CliOptions {
  const inputPath = readFlag(args, 'input')
  const outputPath = readFlag(args, 'output') ?? 'social-profile-migration-plan.json'
  const rollbackOutputPath = readFlag(args, 'rollback-output') ?? deriveRollbackPath(outputPath)
  const apply = args.includes('--apply')
  const emulator = args.includes('--emulator')
  const emulatorHost = readFlag(args, 'emulator-host') ?? process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080'
  const projectId = readFlag(args, 'project')
  const confirmedProjectId = readFlag(args, 'confirm-project')

  if (!inputPath)
    throw new Error('Usa --input=<export.json>. El archivo debe contener { users: [], usernames?: [] }.')
  if (outputPath === rollbackOutputPath)
    throw new Error('--output y --rollback-output deben apuntar a archivos distintos.')
  if (args.includes('--confirm'))
    throw new Error('--confirm ya no habilita nada. Usa --apply junto con --project y --confirm-project.')
  if (args.includes('--dry-run') && apply) throw new Error('No combines --dry-run con --apply.')
  if (process.env.FIRESTORE_EMULATOR_HOST && !emulator)
    throw new Error('FIRESTORE_EMULATOR_HOST está definido; agrega --emulator para confirmar ese destino.')
  if (apply && (!projectId || !confirmedProjectId))
    throw new Error('--apply exige --project=<id> y --confirm-project=<id>.')
  if (apply && projectId !== confirmedProjectId)
    throw new Error(`Proyecto no confirmado: --project=${projectId} y --confirm-project=${confirmedProjectId}.`)
  if (!apply && confirmedProjectId)
    throw new Error('--confirm-project solo se acepta junto con --apply.')

  return { inputPath, outputPath, rollbackOutputPath, apply, projectId, emulator, emulatorHost }
}

function updateTimeKey(timestamp: Timestamp | undefined) {
  return timestamp ? `${timestamp.seconds}:${timestamp.nanoseconds}` : null
}

function snapshotUpdateTime(snapshot: DocumentSnapshot) {
  return updateTimeKey(snapshot.updateTime)
}

function recordForUser(records: MigrationRecord[], uid: string) {
  return records.find((record) => record.uid === uid && record.operation !== 'conflict')
}

function dryRunRollbackManifest(
  source: SocialProfileMigrationSource,
  records: MigrationRecord[],
  options: CliOptions,
): RollbackManifest {
  const reservations = new Map((source.usernames ?? []).map((item) => [item.id, item]))
  const prepared = source.users.flatMap((user): PreparedMutation[] => {
    const record = recordForUser(records, user.uid)
    if (!record || record.operation !== 'upsert') return []
    const reservation = reservations.get(record.username) ?? null
    return [
      {
        uid: user.uid,
        username: record.username,
        profilePath: `users/${user.uid}`,
        reservationPath: `usernames/${record.username}`,
        profileUpdateTime: null,
        reservationUpdateTime: null,
        profilePatch: record.profilePatch,
        previousProfileFields: capturePreviousFields(
          user as unknown as Record<string, unknown>,
          ROLLBACK_PROFILE_FIELDS,
        ),
        previousReservation: reservation,
        profileWriteRequired: true,
        reservationWillBeCreated: reservation === null,
        state: 'prepared',
      },
    ]
  })
  return {
    schemaVersion: 1,
    runId: randomUUID(),
    status: 'dry-run-preview',
    authoritative: false,
    generatedAt: new Date().toISOString(),
    target: {
      projectId: options.projectId ?? null,
      emulator: options.emulator,
      emulatorHost: options.emulator ? options.emulatorHost : null,
    },
    instructions: [
      'Vista previa basada solo en el export: no usarla para ejecutar un rollback de producción.',
      'Un --apply exitoso reemplaza este contenido con valores previos leídos desde Firestore.',
      'El rollback debe restaurar cada campo con existed=true y eliminar solo el campo con existed=false.',
      'Eliminar únicamente reservas con reservationWillBeCreated=true, tras comprobar ownerUid y ausencia de cambios posteriores.',
    ],
    conflicts: records
      .filter((record) => record.operation === 'conflict')
      .map((record) => ({
        uid: record.uid,
        username: record.username,
        stage: 'preflight',
        reason: record.reason,
        resolution: record.resolution,
      })),
    records: prepared,
  }
}

function liveConflict(uid: string, username: string, reason: string, resolution: string): ApplyConflict {
  return { uid, username, stage: 'preflight', reason, resolution }
}

async function preflight(
  db: Firestore,
  source: SocialProfileMigrationSource,
  records: MigrationRecord[],
): Promise<{ prepared: PreparedMutation[]; conflicts: ApplyConflict[] }> {
  const prepared: PreparedMutation[] = []
  const conflicts: ApplyConflict[] = []

  for (const exportedUser of source.users) {
    const planned = recordForUser(records, exportedUser.uid)
    if (!planned) continue
    const profileRef = db.collection('users').doc(exportedUser.uid)
    const reservationRef = db.collection('usernames').doc(planned.username)
    const [profileSnapshot, reservationSnapshot] = await db.getAll(profileRef, reservationRef)

    if (!profileSnapshot.exists) {
      conflicts.push(
        liveConflict(
          exportedUser.uid,
          planned.username,
          `No existe ${profileRef.path} en el destino.`,
          'Verificar el proyecto y volver a exportar antes de aplicar.',
        ),
      )
      continue
    }

    const liveProfile = profileSnapshot.data() as Record<string, unknown>
    if (liveProfile.displayName !== exportedUser.displayName) {
      conflicts.push(
        liveConflict(
          exportedUser.uid,
          planned.username,
          'displayName cambió desde el export; el snapshot de entrada está obsoleto.',
          'Generar un export nuevo para no sobrescribir datos más recientes.',
        ),
      )
      continue
    }
    if (typeof liveProfile.username !== 'string' || normalizedUsername(liveProfile as ExportedUser) !== planned.username) {
      conflicts.push(
        liveConflict(
          exportedUser.uid,
          planned.username,
          'username cambió desde el export o no es válido en el perfil vivo.',
          'Resolver el username vigente y generar un export nuevo.',
        ),
      )
      continue
    }
    if (liveProfile.invitationPrivacy != null && !isInvitationPrivacy(liveProfile.invitationPrivacy)) {
      conflicts.push(
        liveConflict(
          exportedUser.uid,
          planned.username,
          `invitationPrivacy="${String(liveProfile.invitationPrivacy)}" no es válido en Firestore.`,
          'Elegir manualmente everyone, followers, friends o nobody.',
        ),
      )
      continue
    }

    const previousReservation = reservationSnapshot.exists
      ? (reservationSnapshot.data() as Record<string, unknown>)
      : null
    if (previousReservation && previousReservation.ownerUid !== exportedUser.uid) {
      conflicts.push(
        liveConflict(
          exportedUser.uid,
          planned.username,
          `${reservationRef.path} pertenece a ${String(previousReservation.ownerUid)}.`,
          'No reasignar automáticamente: verificar la identidad de ambos usuarios y resolver manualmente.',
        ),
      )
      continue
    }

    const profilePatch = buildSocialProfilePatch(liveProfile as ExportedUser)
    prepared.push({
      uid: exportedUser.uid,
      username: planned.username,
      profilePath: profileRef.path,
      reservationPath: reservationRef.path,
      profileUpdateTime: snapshotUpdateTime(profileSnapshot),
      reservationUpdateTime: snapshotUpdateTime(reservationSnapshot),
      profilePatch,
      previousProfileFields: capturePreviousFields(liveProfile, ROLLBACK_PROFILE_FIELDS),
      previousReservation,
      profileWriteRequired: !profileMatchesPatch(liveProfile, profilePatch),
      reservationWillBeCreated: !reservationSnapshot.exists,
      state: 'prepared',
    })
  }
  return { prepared, conflicts }
}

async function applyPreparedMutation(db: Firestore, mutation: PreparedMutation) {
  await db.runTransaction(async (transaction) => {
    const profileRef = db.doc(mutation.profilePath)
    const reservationRef = db.doc(mutation.reservationPath)
    const [profileSnapshot, reservationSnapshot] = await transaction.getAll(profileRef, reservationRef)
    if (
      snapshotUpdateTime(profileSnapshot) !== mutation.profileUpdateTime ||
      snapshotUpdateTime(reservationSnapshot) !== mutation.reservationUpdateTime
    )
      throw new Error('Los documentos cambiaron después del preflight; no se escribió este usuario.')
    if (!profileSnapshot.exists) throw new Error('El perfil dejó de existir después del preflight.')
    if (reservationSnapshot.exists && reservationSnapshot.data()?.ownerUid !== mutation.uid)
      throw new Error('La reserva fue adquirida por otro usuario después del preflight.')

    const now = FieldValue.serverTimestamp()
    if (mutation.reservationWillBeCreated)
      transaction.create(reservationRef, { ownerUid: mutation.uid, createdAt: now, updatedAt: now })
    if (mutation.profileWriteRequired)
      transaction.set(profileRef, { ...mutation.profilePatch, updatedAt: now }, { merge: true })
  })
}

async function writeJson(path: string, value: unknown) {
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
}

async function main() {
  const options = parseOptions(process.argv.slice(2))
  const source = JSON.parse(await readFile(options.inputPath, 'utf8')) as SocialProfileMigrationSource
  const plan = buildSocialProfileMigrationPlan(source)
  const planDocument: Record<string, unknown> = { summary: plan.summary, records: plan.records }
  const rollback = dryRunRollbackManifest(source, plan.records, options)
  await writeJson(options.outputPath, planDocument)
  await writeJson(options.rollbackOutputPath, rollback)

  if (!options.apply) {
    console.log(JSON.stringify(plan.summary, null, 2))
    console.log(`Plan escrito en ${options.outputPath}. No se realizaron escrituras en Firestore.`)
    console.log(`Vista previa de rollback escrita en ${options.rollbackOutputPath}.`)
    return
  }
  if (plan.summary.conflicts > 0) {
    rollback.status = 'blocked'
    rollback.conflicts = plan.records
      .filter((record) => record.operation === 'conflict')
      .map((record) => ({
        uid: record.uid,
        username: record.username,
        stage: 'preflight',
        reason: record.reason,
        resolution: record.resolution,
      }))
    await writeJson(options.rollbackOutputPath, rollback)
    planDocument.summary = {
      ...plan.summary,
      mode: 'apply-blocked',
      projectId: options.projectId,
      productionWrites: 0,
    }
    planDocument.application = { status: 'blocked', rollbackManifest: options.rollbackOutputPath }
    await writeJson(options.outputPath, planDocument)
    throw new Error(`Aplicación bloqueada: ${plan.summary.conflicts} conflicto(s) requieren resolución humana.`)
  }

  if (options.emulator) process.env.FIRESTORE_EMULATOR_HOST = options.emulatorHost
  const app = initializeApp(
    options.emulator
      ? { projectId: options.projectId }
      : { projectId: options.projectId, credential: applicationDefault() },
    `social-profile-migration-${process.pid}`,
  )
  const db = getFirestore(app)

  try {
    const check = await preflight(db, source, plan.records)
    rollback.authoritative = true
    rollback.status = check.conflicts.length ? 'blocked' : 'prepared'
    rollback.target.projectId = options.projectId ?? null
    rollback.conflicts = check.conflicts
    rollback.records = check.prepared
    await writeJson(options.rollbackOutputPath, rollback)

    if (check.conflicts.length) {
      planDocument.summary = {
        ...plan.summary,
        mode: 'apply-blocked',
        projectId: options.projectId,
        liveConflicts: check.conflicts.length,
        productionWrites: 0,
      }
      planDocument.application = { status: 'blocked', rollbackManifest: options.rollbackOutputPath }
      await writeJson(options.outputPath, planDocument)
      throw new Error(`Aplicación bloqueada: ${check.conflicts.length} conflicto(s) vivos requieren resolución humana.`)
    }

    let profileWrites = 0
    let reservationWrites = 0
    try {
      for (const mutation of rollback.records) {
        if (!mutation.profileWriteRequired && !mutation.reservationWillBeCreated) {
          mutation.state = 'skipped'
          await writeJson(options.rollbackOutputPath, rollback)
          continue
        }
        await applyPreparedMutation(db, mutation)
        mutation.state = 'applied'
        profileWrites += Number(mutation.profileWriteRequired)
        reservationWrites += Number(mutation.reservationWillBeCreated)
        rollback.status = 'partial'
        await writeJson(options.rollbackOutputPath, rollback)
      }
    } catch (error) {
      const failed = rollback.records.find((mutation) => mutation.state === 'prepared')
      if (failed) {
        failed.state = 'failed'
        failed.error = error instanceof Error ? error.message : String(error)
        rollback.conflicts.push({
          uid: failed.uid,
          username: failed.username,
          stage: 'transaction',
          reason: failed.error,
          resolution: 'Revisar el manifiesto, resolver el cambio concurrente y generar un export nuevo.',
        })
      }
      rollback.status = 'partial'
      await writeJson(options.rollbackOutputPath, rollback)
      const documentWrites = profileWrites + reservationWrites
      planDocument.summary = {
        ...plan.summary,
        mode: 'apply-partial',
        projectId: options.projectId,
        profileWrites,
        reservationWrites,
        productionWrites: options.emulator ? 0 : documentWrites,
      }
      planDocument.application = {
        status: 'partial',
        rollbackManifest: options.rollbackOutputPath,
        error: error instanceof Error ? error.message : String(error),
      }
      await writeJson(options.outputPath, planDocument)
      throw error
    }

    rollback.status = 'applied'
    rollback.completedAt = new Date().toISOString()
    await writeJson(options.rollbackOutputPath, rollback)
    const documentWrites = profileWrites + reservationWrites
    planDocument.summary = {
      ...plan.summary,
      mode: options.emulator ? 'apply-emulator' : 'apply',
      projectId: options.projectId,
      profileWrites,
      reservationWrites,
      productionWrites: options.emulator ? 0 : documentWrites,
    }
    planDocument.application = {
      completedAt: rollback.completedAt,
      rollbackManifest: options.rollbackOutputPath,
    }
    await writeJson(options.outputPath, planDocument)
    console.log(JSON.stringify(planDocument.summary, null, 2))
    console.log(`Migración aplicada en ${options.emulator ? 'el emulador' : `Firebase ${options.projectId}`}.`)
    console.log(`Manifiesto de rollback exacto: ${options.rollbackOutputPath}`)
  } finally {
    await deleteApp(app)
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
