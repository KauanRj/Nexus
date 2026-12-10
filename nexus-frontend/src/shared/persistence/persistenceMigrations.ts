export type CollectionState = Record<string, unknown>

export type CollectionMigration = (state: unknown) => unknown

export interface PersistenceMigrationPlan {
  dataKey: string
  currentVersion: number
  migrations: Record<number, CollectionMigration>
}

export type MigrationValidation =
  | { success: true; data: unknown }
  | { success: false; error: unknown }

export interface MigrationRunResult {
  success: boolean
  version: number
  data: unknown
  error?: 'future-version' | 'missing-step' | 'migration-failed' | 'validation-failed'
}

export const CURRENT_PERSISTENCE_VERSION = 1

function normalizeCollectionState(dataKey: string): CollectionMigration {
  return (state) => {
    if (typeof state !== 'object' || state === null) {
      throw new Error('O estado persistido não contém uma coleção.')
    }

    const collection: unknown = Object.getOwnPropertyDescriptor(state, dataKey)?.value
    if (!Array.isArray(collection)) {
      throw new Error('A coleção persistida não é um array.')
    }

    // The first versioned shape stores only the validated collection field.
    return { [dataKey]: collection }
  }
}

export function createCollectionMigrationPlan(dataKey: string, currentVersion = CURRENT_PERSISTENCE_VERSION): PersistenceMigrationPlan {
  return {
    dataKey,
    currentVersion,
    migrations: {
      0: normalizeCollectionState(dataKey),
    },
  }
}

export const PERSISTENCE_MIGRATION_REGISTRY = {
  nexus_tasks: createCollectionMigrationPlan('tasks'),
  nexus_habits: createCollectionMigrationPlan('habits'),
  nexus_agenda: createCollectionMigrationPlan('events'),
  nexus_notes: createCollectionMigrationPlan('notes'),
  nexus_projects: createCollectionMigrationPlan('projects'),
  nexus_dashboard_preferences: createCollectionMigrationPlan('widgets'),
  nexus_focus_timer_v1: createCollectionMigrationPlan('timers'),
  nexus_focus_sessions: createCollectionMigrationPlan('sessions'),
} satisfies Record<string, PersistenceMigrationPlan>

export function runSequentialMigrations(
  initialData: unknown,
  fromVersion: number,
  plan: PersistenceMigrationPlan,
  validate: (data: unknown) => MigrationValidation,
): MigrationRunResult {
  if (fromVersion > plan.currentVersion) {
    return { success: false, version: fromVersion, data: initialData, error: 'future-version' }
  }

  let data = initialData
  let version = fromVersion

  while (version < plan.currentVersion) {
    const migration = plan.migrations[version]
    if (!migration) return { success: false, version, data, error: 'missing-step' }

    try {
      data = migration(data)
    } catch {
      return { success: false, version, data, error: 'migration-failed' }
    }

    const validation = validate(data)
    if (!validation.success) {
      return { success: false, version, data, error: 'validation-failed' }
    }

    data = validation.data
    version += 1
  }

  if (fromVersion === plan.currentVersion) {
    const validation = validate(data)
    if (!validation.success) {
      return { success: false, version, data, error: 'validation-failed' }
    }
    data = validation.data
  }

  return { success: true, version, data }
}
