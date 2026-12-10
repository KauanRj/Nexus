import type { PersistStorage } from 'zustand/middleware'
import { z } from 'zod'
import { safeParseCollection, type RejectedCollectionRecord } from './safeParseCollection'
import {
  PERSISTENCE_MIGRATION_REGISTRY,
  runSequentialMigrations,
  type PersistenceMigrationPlan,
} from './persistenceMigrations'

export type LegacyStorageFormat = 'array' | 'zustand'

export interface PersistenceStatus {
  writeBlocked: boolean
  lastError?: 'read-failed' | 'write-failed' | 'recovery-failed' | 'migration-failed'
  reason?: RecoveryReason
}

export interface ValidatedPersistAdapter<TState extends object> {
  storage: PersistStorage<TState>
  currentVersion: number
  getStatus: () => PersistenceStatus
}

interface ValidatedPersistStorageOptions<TRecord> {
  schema: z.ZodType<TRecord>
  legacySchema?: z.ZodType<TRecord>
  minimumRecords?: number
  maximumRecords?: number
  /** Retain the pre-existing serialized format for this key when writing. */
  writeFormat: LegacyStorageFormat
  migrationPlan?: PersistenceMigrationPlan
}

const RECOVERY_PREFIX = 'nexus_recovery_'
const VERSION_PREFIX = 'nexus_version_'
type RecoveryReason = 'invalid-json' | 'incompatible-format' | 'invalid-records' | 'migration' | 'future-version' | 'write-failed'

const recoveryEntrySchema = z.object({
  sourceKey: z.string(),
  capturedAt: z.string(),
  sourceVersion: z.number().optional(),
  reason: z.enum(['invalid-json', 'incompatible-format', 'invalid-records', 'migration', 'future-version', 'write-failed']),
  rawValue: z.string(),
  rejected: z.array(z.object({
    index: z.number(),
    value: z.unknown(),
    issues: z.array(z.unknown()),
  })).optional(),
})

export type PersistenceRecoveryEntry = z.infer<typeof recoveryEntrySchema>

export function getPersistenceRecoveryKey(storageKey: string) {
  return `${RECOVERY_PREFIX}${storageKey}`
}

export function getPersistenceVersionKey(storageKey: string) {
  return `${VERSION_PREFIX}${storageKey}`
}

export function readPersistenceRecovery(storageKey: string): PersistenceRecoveryEntry[] | null {
  try {
    const stored = localStorage.getItem(getPersistenceRecoveryKey(storageKey))
    if (!stored) return []

    const result = z.array(recoveryEntrySchema).safeParse(JSON.parse(stored))
    return result.success ? result.data : null
  } catch {
    return null
  }
}

function readVersionMarker(storageKey: string): { success: true; version: number } | { success: false } {
  try {
    const marker = localStorage.getItem(getPersistenceVersionKey(storageKey))
    if (marker === null) return { success: true, version: 0 }

    if (!/^(0|[1-9]\d*)$/.test(marker)) return { success: false }
    const version = Number(marker)
    return Number.isSafeInteger(version) && version >= 0
      ? { success: true, version }
      : { success: false }
  } catch {
    return { success: false }
  }
}

/**
 * Shared Zustand storage. It accepts raw arrays, Zustand envelopes, and direct
 * partial states, then applies versioned, schema-checked collection migrations.
 */
export function createValidatedPersistStorage<TState extends object, TRecord>(
  storageKey: string,
  options: ValidatedPersistStorageOptions<TRecord>,
): ValidatedPersistAdapter<TState> {
  const plan = options.migrationPlan
    ?? Object.entries(PERSISTENCE_MIGRATION_REGISTRY)
      .find(([registeredKey]) => registeredKey === storageKey)?.[1]
  if (!plan) throw new Error(`Não há plano de persistência registrado para ${storageKey}.`)
  const activePlan = plan

  let status: PersistenceStatus = { writeBlocked: false }

  function blockWrites(reason: RecoveryReason) {
    status = { ...status, writeBlocked: true, reason }
  }

  function archive(
    rawValue: string,
    reason: RecoveryReason,
    sourceVersion?: number,
    rejected?: RejectedCollectionRecord[],
  ) {
    try {
      const recoveryKey = getPersistenceRecoveryKey(storageKey)
      const current = localStorage.getItem(recoveryKey)
      let entries: PersistenceRecoveryEntry[] = []

      if (current !== null) {
        const parsed = z.array(recoveryEntrySchema).safeParse(JSON.parse(current))
        if (!parsed.success) {
          status = { ...status, lastError: 'recovery-failed' }
          return false
        }
        entries = parsed.data
      }

      if (entries.some((entry) => entry.rawValue === rawValue && entry.reason === reason)) return true

      entries.push({
        sourceKey: storageKey,
        capturedAt: new Date().toISOString(),
        sourceVersion,
        reason,
        rawValue,
        rejected,
      })
      localStorage.setItem(recoveryKey, JSON.stringify(entries))
      return true
    } catch {
      status = { ...status, lastError: 'recovery-failed' }
      return false
    }
  }

  function incompatible(rawValue: string, reason: RecoveryReason, sourceVersion?: number) {
    archive(rawValue, reason, sourceVersion)
    blockWrites(reason)
  }

  function validateState(state: unknown) {
    if (typeof state !== 'object' || state === null) {
      return { success: false as const, error: new Error('O estado persistido não é um objeto.') }
    }

    const collection: unknown = Object.getOwnPropertyDescriptor(state, activePlan.dataKey)?.value
    if (!Array.isArray(collection)) {
      return { success: false as const, error: new Error('A coleção persistida não é um array.') }
    }
    if (
      (options.minimumRecords !== undefined && collection.length < options.minimumRecords)
      || (options.maximumRecords !== undefined && collection.length > options.maximumRecords)
    ) {
      return { success: false as const, error: new Error('A coleção persistida está fora dos limites permitidos.') }
    }

    const result = safeParseCollection(options.schema, collection, options.legacySchema)
    return {
      success: true as const,
      data: { [activePlan.dataKey]: result.records },
      rejected: result.rejected,
    }
  }

  const storage: PersistStorage<TState> = {
    getItem(name) {
      let rawValue: string | null
      try {
        rawValue = localStorage.getItem(name)
      } catch {
        status = { writeBlocked: true, lastError: 'read-failed' }
        return null
      }
      if (rawValue === null) return null

      let parsed: unknown
      try {
        parsed = JSON.parse(rawValue)
      } catch {
        incompatible(rawValue, 'invalid-json')
        return null
      }

      let sourceState: unknown
      let sourceVersion: number
      if (Array.isArray(parsed)) {
        sourceState = { [activePlan.dataKey]: parsed }
        const marker = readVersionMarker(name)
        if (!marker.success) {
          status = { writeBlocked: true, lastError: 'read-failed' }
          return null
        }
        sourceVersion = marker.version
      } else if (typeof parsed === 'object' && parsed !== null && 'state' in parsed) {
        const envelopeState: unknown = Object.getOwnPropertyDescriptor(parsed, 'state')?.value
        const envelopeVersion: unknown = Object.getOwnPropertyDescriptor(parsed, 'version')?.value
        sourceState = envelopeState
        sourceVersion = envelopeVersion === undefined
          ? 0
          : typeof envelopeVersion === 'number' ? envelopeVersion : Number.NaN
      } else if (typeof parsed === 'object' && parsed !== null) {
        sourceState = parsed
        const marker = readVersionMarker(name)
        if (!marker.success) {
          status = { writeBlocked: true, lastError: 'read-failed' }
          return null
        }
        sourceVersion = marker.version
      } else {
        incompatible(rawValue, 'incompatible-format')
        return null
      }

      if (!Number.isSafeInteger(sourceVersion) || sourceVersion < 0) {
        incompatible(rawValue, 'incompatible-format')
        return null
      }
      if (sourceVersion > activePlan.currentVersion) {
        incompatible(rawValue, 'future-version', sourceVersion)
        return null
      }

      const initialValidation = validateState(sourceState)
      if (!initialValidation.success) {
        incompatible(rawValue, 'incompatible-format', sourceVersion)
        return null
      }

      let validatedState = initialValidation.data
      const rejectedBeforeMigration = initialValidation.rejected

      if (sourceVersion < activePlan.currentVersion) {
        const archived = archive(rawValue, 'migration', sourceVersion, rejectedBeforeMigration)
        if (!archived) blockWrites('migration')

        const migrated = runSequentialMigrations(
          sourceState,
          sourceVersion,
          activePlan,
          (candidate) => {
            const validation = validateState(candidate)
            return validation.success
              ? { success: true, data: validation.data }
              : { success: false, error: validation.error }
          },
        )

        if (!migrated.success) {
          status = { ...status, writeBlocked: true, lastError: 'migration-failed', reason: 'migration' }
        } else {
          validatedState = migrated.data as typeof validatedState
        }
      } else if (rejectedBeforeMigration.length > 0) {
        const archived = archive(rawValue, 'invalid-records', sourceVersion, rejectedBeforeMigration)
        if (!archived) blockWrites('invalid-records')
      }

      return { state: validatedState as TState, version: activePlan.currentVersion }
    },

    setItem(name, value) {
      if (status.writeBlocked) return

      let previousValue: string | null = null
      let previousVersion: string | null = null
      if (options.writeFormat === 'array') {
        try {
          previousValue = localStorage.getItem(name)
          previousVersion = localStorage.getItem(getPersistenceVersionKey(name))
        } catch {
          status = { ...status, writeBlocked: true, lastError: 'read-failed' }
          return
        }
      }

      try {
        const storedItems: unknown = Object.getOwnPropertyDescriptor(value.state, activePlan.dataKey)?.value
        const persistedState = { [activePlan.dataKey]: storedItems }
        const serialized = options.writeFormat === 'array'
          ? storedItems
          : { state: persistedState, version: activePlan.currentVersion }
        const serializedValue = JSON.stringify(serialized)
        localStorage.setItem(name, serializedValue)

        if (options.writeFormat === 'array') {
          try {
            localStorage.setItem(getPersistenceVersionKey(name), String(activePlan.currentVersion))
          } catch {
            let rollbackComplete = true
            try {
              if (previousValue === null) localStorage.removeItem(name)
              else localStorage.setItem(name, previousValue)
            } catch {
              rollbackComplete = false
            }
            try {
              if (previousVersion === null) localStorage.removeItem(getPersistenceVersionKey(name))
              else localStorage.setItem(getPersistenceVersionKey(name), previousVersion)
            } catch {
              rollbackComplete = false
            }
            const recoverySaved = rollbackComplete || previousValue === null
              ? true
              : archive(
                  previousValue,
                  'write-failed',
                  previousVersion !== null && /^(0|[1-9]\d*)$/.test(previousVersion)
                    ? Number(previousVersion)
                    : undefined,
                )
            status = {
              ...status,
              writeBlocked: !rollbackComplete,
              lastError: recoverySaved ? 'write-failed' : 'recovery-failed',
            }
            return
          }
        }

        status = { ...status, lastError: undefined }
      } catch {
        status = { ...status, lastError: 'write-failed' }
      }
    },

    removeItem(name) {
      try {
        localStorage.removeItem(name)
        if (options.writeFormat === 'array') localStorage.removeItem(getPersistenceVersionKey(name))
      } catch {
        status = { ...status, lastError: 'write-failed' }
      }
    },
  }

  return { storage, currentVersion: activePlan.currentVersion, getStatus: () => status }
}
