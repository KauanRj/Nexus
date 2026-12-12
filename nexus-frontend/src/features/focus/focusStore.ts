import { create } from 'zustand'
import {
  advanceFocusTimer,
  createInitialFocusTimerSnapshot,
  durationSecondsForMode,
  type FocusMode,
  type FocusSessionCompletion,
  type FocusTimerSnapshot,
} from './focusTimer'
import {
  getFocusPersistenceStatus,
  readPersistedFocusSessions,
  readPersistedFocusTimer,
  writePersistedFocusSessions,
  writePersistedFocusTimer,
} from './focusPersistence'
import type { FocusSessionRecord } from './schemas/focusSchemas'

export type { FocusMode, FocusSessionCompletion, FocusTimerStatus } from './focusTimer'

export interface FocusCompletionAnnouncement {
  id: string
  mode: FocusMode
}

interface FocusStoreState extends FocusTimerSnapshot {
  sessions: FocusSessionRecord[]
  hydrationStatus: 'not-hydrated' | 'hydrating' | 'hydrated' | 'failed'
  persistenceError: string | null
  completionAnnouncement: FocusCompletionAnnouncement | null
  hydrate: () => Promise<void>
  start: () => Promise<void>
  pause: () => Promise<void>
  resume: () => Promise<void>
  restart: () => Promise<void>
  switchMode: (mode: FocusMode) => Promise<void>
  synchronize: () => Promise<void>
  synchronizeFromStorage: (includeHistory?: boolean) => Promise<void>
  retryPendingCompletions: () => Promise<void>
}

let hydrationPromise: Promise<void> | null = null
let completionPersistencePromise: Promise<void> | null = null
let fallbackMutationQueue: Promise<void> = Promise.resolve()

const FOCUS_STATE_LOCK = 'nexus-focus-state-v1'

async function withStateLock<Result>(operation: () => Promise<Result>): Promise<Result> {
  if (typeof navigator !== 'undefined' && 'locks' in navigator) {
    let operationStarted = false
    try {
      return await navigator.locks.request(FOCUS_STATE_LOCK, async () => {
        operationStarted = true
        return operation()
      })
    } catch (error) {
      if (operationStarted) throw error
      // The browser exposes Web Locks but rejected acquisition; use the
      // same-tab queue as a best-effort fallback rather than failing actions.
    }
  }
  const result = fallbackMutationQueue.then(operation, operation)
  fallbackMutationQueue = result.then(() => undefined, () => undefined)
  return result
}

async function refreshPersistedState(includeHistory = true): Promise<void> {
  const [snapshot, sessions] = includeHistory
    ? await Promise.all([readPersistedFocusTimer(), readPersistedFocusSessions()])
    : [await readPersistedFocusTimer(), useFocusStore.getState().sessions] as const
  if (!snapshot) return
  useFocusStore.setState({ ...snapshot, sessions: sessions ?? useFocusStore.getState().sessions, hydrationStatus: 'hydrated' })
}

async function refreshPersistedHistory(): Promise<void> {
  const sessions = await readPersistedFocusSessions()
  if (sessions !== null) useFocusStore.setState({ sessions })
}

function reconcileSnapshot(snapshot: FocusTimerSnapshot, now: number): FocusTimerSnapshot {
  const transition = advanceFocusTimer(snapshot, now)
  if (transition.completedMode !== 'focus') return transition.snapshot

  const completion: FocusSessionCompletion = {
    id: crypto.randomUUID(),
    mode: 'focus',
    duration: 25,
    completedAt: new Date(snapshot.deadlineAt ?? now).toISOString(),
  }

  return {
    ...transition.snapshot,
    pendingCompletions: [...snapshot.pendingCompletions, completion],
  }
}

function persistenceErrorMessage(): string | null {
  const status = getFocusPersistenceStatus()
  if (status.timer.lastError) return `focus-persistence-timer-${status.timer.lastError}`
  if (status.sessions.lastError) return `focus-persistence-sessions-${status.sessions.lastError}`
  if (status.timer.reason) return `focus-persistence-timer-${status.timer.reason}`
  if (status.sessions.reason) return `focus-persistence-sessions-${status.sessions.reason}`
  return null
}

function snapshotForPersistence(snapshot: FocusStoreState): FocusTimerSnapshot {
  return {
    mode: snapshot.mode,
    status: snapshot.status,
    remainingSeconds: snapshot.remainingSeconds,
    deadlineAt: snapshot.deadlineAt,
    pendingCompletions: snapshot.pendingCompletions,
  }
}

async function persistTimerSnapshot(snapshot: FocusStoreState): Promise<boolean> {
  const saved = await writePersistedFocusTimer(snapshotForPersistence(snapshot))
  useFocusStore.setState({ persistenceError: persistenceErrorMessage() ?? (saved ? null : 'focus-persistence-timer-write-failed') })
  return saved
}

async function persistPendingCompletions(): Promise<void> {
  const initial = useFocusStore.getState()
  if (initial.pendingCompletions.length === 0) return

  // Durable outbox first: a reload can retry the history write after a crash.
  if (!await persistTimerSnapshot(initial)) return

  for (const completion of useFocusStore.getState().pendingCompletions) {
    const sessions = useFocusStore.getState().sessions
    const alreadyStored = sessions.some(({ id }) => id === completion.id)
    if (!alreadyStored) {
      const nextSessions = [...sessions, completion]
      const historySaved = await writePersistedFocusSessions(nextSessions)
      if (!historySaved) {
        useFocusStore.setState({ persistenceError: persistenceErrorMessage() ?? 'focus-persistence-sessions-write-failed' })
        return
      }
      useFocusStore.setState({ sessions: nextSessions })
    }

    const current = useFocusStore.getState()
    useFocusStore.setState({
      pendingCompletions: current.pendingCompletions.filter(({ id }) => id !== completion.id),
    })
    // If this acknowledgement fails, the persisted outbox remains; hydration
    // sees the existing UUID in history and safely acknowledges it again.
    await persistTimerSnapshot(useFocusStore.getState())
  }
}

function finalizePendingCompletions(): Promise<void> {
  if (completionPersistencePromise) return completionPersistencePromise
  completionPersistencePromise = persistPendingCompletions().finally(() => {
    completionPersistencePromise = null
  })
  return completionPersistencePromise
}

export const useFocusStore = create<FocusStoreState>((set, get) => ({
  ...createInitialFocusTimerSnapshot(),
  sessions: [],
  hydrationStatus: 'not-hydrated',
  persistenceError: null,
  completionAnnouncement: null,

  hydrate: () => {
    if (get().hydrationStatus === 'hydrated') return Promise.resolve()
    if (hydrationPromise) return hydrationPromise

    set({ hydrationStatus: 'hydrating' })
    hydrationPromise = (async () => {
      const [persistedTimer, sessions] = await Promise.all([
        readPersistedFocusTimer(),
        readPersistedFocusSessions(),
      ])
      const snapshot = persistedTimer ?? createInitialFocusTimerSnapshot()
      set({
        ...snapshot,
        sessions: sessions ?? [],
        hydrationStatus: 'hydrated',
        persistenceError: persistenceErrorMessage(),
      })
    })().catch(() => {
      set({ hydrationStatus: 'failed', persistenceError: persistenceErrorMessage() ?? 'focus-persistence-read-failed' })
    }).finally(() => {
      hydrationPromise = null
    })
    return hydrationPromise
  },

  start: async () => withStateLock(async () => {
    await refreshPersistedState()
    const snapshot = get()
    if (snapshot.hydrationStatus !== 'hydrated' || snapshot.status !== 'idle' || snapshot.remainingSeconds === 0) return

    const now = Date.now()
    set({
      status: 'running',
      deadlineAt: now + snapshot.remainingSeconds * 1000,
    })
    if (!await persistTimerSnapshot(get())) {
      set({ status: 'idle', deadlineAt: null, remainingSeconds: snapshot.remainingSeconds })
      return
    }
  }),

  pause: async () => withStateLock(async () => {
    await refreshPersistedState()
    const snapshot = get()
    if (snapshot.hydrationStatus !== 'hydrated' || snapshot.status !== 'running') return

    const reconciled = reconcileSnapshot(snapshot, Date.now())
    if (reconciled.status === 'running') {
      set({ ...reconciled, status: 'paused', deadlineAt: null })
    } else {
      set(reconciled)
    }
    if (reconciled.status === 'running') await persistTimerSnapshot(get())
    else if (reconciled.pendingCompletions.length > snapshot.pendingCompletions.length) await finalizePendingCompletions()
    else await persistTimerSnapshot(get())
  }),

  resume: async () => withStateLock(async () => {
    await refreshPersistedState()
    const snapshot = get()
    if (snapshot.hydrationStatus !== 'hydrated' || snapshot.status !== 'paused' || snapshot.remainingSeconds === 0) return

    const now = Date.now()
    set({
      status: 'running',
      deadlineAt: now + snapshot.remainingSeconds * 1000,
    })
    if (!await persistTimerSnapshot(get())) {
      set({ status: 'paused', deadlineAt: null, remainingSeconds: snapshot.remainingSeconds })
      return
    }
  }),

  restart: async () => withStateLock(async () => {
    await refreshPersistedState()
    if (get().hydrationStatus !== 'hydrated') return
    const snapshot = get()
    const reconciled = snapshot.status === 'running'
      ? reconcileSnapshot(snapshot, Date.now())
      : snapshot
    set({
      ...reconciled,
      status: 'idle',
      remainingSeconds: durationSecondsForMode(reconciled.mode),
      deadlineAt: null,
    })
    if (reconciled.pendingCompletions.length > snapshot.pendingCompletions.length) await finalizePendingCompletions()
    else await persistTimerSnapshot(get())
  }),

  switchMode: async (mode) => withStateLock(async () => {
    await refreshPersistedState()
    if (get().hydrationStatus !== 'hydrated') return
    const snapshot = get()
    const reconciled = snapshot.status === 'running'
      ? reconcileSnapshot(snapshot, Date.now())
      : snapshot
    set({
      ...reconciled,
      mode,
      status: 'idle',
      remainingSeconds: durationSecondsForMode(mode),
      deadlineAt: null,
    })
    if (reconciled.pendingCompletions.length > snapshot.pendingCompletions.length) await finalizePendingCompletions()
    else await persistTimerSnapshot(get())
  }),

  synchronize: async () => withStateLock(async () => {
    // Every tick reads the persisted deadline under the lock. History is only
    // needed when an outbox must be reconciled or a focus session expires.
    await refreshPersistedState(false)
    let snapshot = get()
    if (snapshot.pendingCompletions.length > 0) {
      await refreshPersistedHistory()
      snapshot = get()
    }
    if (snapshot.status !== 'running') {
      if (snapshot.pendingCompletions.length > 0) await finalizePendingCompletions()
      return
    }

    const reconciled = reconcileSnapshot(snapshot, Date.now())
    set(reconciled)
    if (reconciled.status !== 'running') {
      if (reconciled.pendingCompletions.length > snapshot.pendingCompletions.length) {
        await refreshPersistedHistory()
        await finalizePendingCompletions()
      }
      else await persistTimerSnapshot(get())
    }
  }),

  synchronizeFromStorage: (includeHistory = true) => withStateLock(async () => {
    const snapshot = await readPersistedFocusTimer()
    if (!snapshot) return
    const persistedSessions = includeHistory || snapshot.pendingCompletions.length > 0
      ? await readPersistedFocusSessions()
      : null
    const sessions = persistedSessions ?? get().sessions
    const now = Date.now()
    const reconciled = snapshot.status === 'running' && snapshot.deadlineAt !== null && snapshot.deadlineAt > now
      ? advanceFocusTimer(snapshot, now).snapshot
      : snapshot
    set({ ...reconciled, sessions, hydrationStatus: 'hydrated' })
  }),

  retryPendingCompletions: async () => withStateLock(async () => {
    const pendingBeforeRefresh = get().pendingCompletions
    await refreshPersistedState()
    const current = get()
    const pendingById = new Map(current.pendingCompletions.map((completion) => [completion.id, completion]))
    pendingBeforeRefresh.forEach((completion) => {
      if (!pendingById.has(completion.id)) pendingById.set(completion.id, completion)
    })
    if (pendingById.size !== current.pendingCompletions.length) {
      useFocusStore.setState({ pendingCompletions: [...pendingById.values()] })
    }
    await finalizePendingCompletions()
  }),
}))
