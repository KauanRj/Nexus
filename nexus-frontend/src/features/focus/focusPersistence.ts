import type { PersistStorage } from 'zustand/middleware'
import { createCollectionMigrationPlan } from '../../shared/persistence/persistenceMigrations'
import {
  createValidatedPersistStorage,
  type PersistenceStatus,
} from '../../shared/persistence/validatedPersistStorage'
import {
  focusTimerSnapshotSchema,
  focusSessionSchema,
  legacyFocusSessionSchema,
  type FocusSessionRecord,
  type FocusTimerSnapshotRecord,
} from './schemas/focusSchemas'

export const FOCUS_TIMER_STORAGE_KEY = 'nexus_focus_timer_v1'
export const FOCUS_SESSIONS_STORAGE_KEY = 'nexus_focus_sessions'

interface PersistedTimerState {
  timers: FocusTimerSnapshotRecord[]
}

interface PersistedSessionsState {
  sessions: FocusSessionRecord[]
}

export interface FocusPersistenceStatus {
  timer: PersistenceStatus
  sessions: PersistenceStatus
}

const timerAdapter = createValidatedPersistStorage<PersistedTimerState, FocusTimerSnapshotRecord>(
  FOCUS_TIMER_STORAGE_KEY,
  {
    schema: focusTimerSnapshotSchema,
    minimumRecords: 1,
    maximumRecords: 1,
    writeFormat: 'zustand',
    migrationPlan: createCollectionMigrationPlan('timers', 1),
  },
)

const sessionsAdapter = createValidatedPersistStorage<PersistedSessionsState, FocusSessionRecord>(
  FOCUS_SESSIONS_STORAGE_KEY,
  {
    schema: focusSessionSchema,
    legacySchema: legacyFocusSessionSchema,
    writeFormat: 'array',
    migrationPlan: createCollectionMigrationPlan('sessions', 1),
  },
)

type StorageValue<State> = Exclude<Awaited<ReturnType<PersistStorage<State>['getItem']>>, null>

async function readState<State extends object>(
  adapter: PersistStorage<State>,
  key: string,
): Promise<StorageValue<State> | null> {
  return await adapter.getItem(key)
}

export async function readPersistedFocusTimer(): Promise<FocusTimerSnapshotRecord | null> {
  const stored = await readState(timerAdapter.storage, FOCUS_TIMER_STORAGE_KEY)
  // The validated storage adapter checks the timer records and the migration
  // plan enforces the single-record collection boundary.
  return stored?.state.timers[0] ?? null
}

export async function readPersistedFocusSessions(): Promise<FocusSessionRecord[] | null> {
  const stored = await readState(sessionsAdapter.storage, FOCUS_SESSIONS_STORAGE_KEY)
  return stored?.state.sessions ?? null
}

export async function writePersistedFocusTimer(snapshot: FocusTimerSnapshotRecord): Promise<boolean> {
  if (timerAdapter.getStatus().writeBlocked) return false
  try {
    await timerAdapter.storage.setItem(FOCUS_TIMER_STORAGE_KEY, {
      state: { timers: [snapshot] },
      version: timerAdapter.currentVersion,
    })
    return !timerAdapter.getStatus().writeBlocked && timerAdapter.getStatus().lastError === undefined
  } catch {
    return false
  }
}

export async function writePersistedFocusSessions(sessions: FocusSessionRecord[]): Promise<boolean> {
  if (sessionsAdapter.getStatus().writeBlocked) return false
  try {
    await sessionsAdapter.storage.setItem(FOCUS_SESSIONS_STORAGE_KEY, {
      state: { sessions },
      version: sessionsAdapter.currentVersion,
    })
    return !sessionsAdapter.getStatus().writeBlocked && sessionsAdapter.getStatus().lastError === undefined
  } catch {
    return false
  }
}

export function getFocusPersistenceStatus(): FocusPersistenceStatus {
  return {
    timer: timerAdapter.getStatus(),
    sessions: sessionsAdapter.getStatus(),
  }
}
