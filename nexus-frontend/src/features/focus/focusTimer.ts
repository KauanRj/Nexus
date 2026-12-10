export type FocusMode = 'focus' | 'shortBreak' | 'longBreak'
export type FocusTimerStatus = 'idle' | 'running' | 'paused'

export const FOCUS_MODE_DURATIONS_MINUTES: Readonly<Record<FocusMode, number>> = {
  focus: 25,
  shortBreak: 5,
  longBreak: 15,
}

export interface FocusSessionCompletion {
  id: string
  mode: 'focus'
  duration: 25
  completedAt: string
}

export interface FocusTimerSnapshot {
  mode: FocusMode
  status: FocusTimerStatus
  remainingSeconds: number
  deadlineAt: number | null
  pendingCompletions: FocusSessionCompletion[]
}

export interface FocusTimerAdvance {
  snapshot: FocusTimerSnapshot
  completedMode: FocusMode | null
}

export function durationSecondsForMode(mode: FocusMode): number {
  return FOCUS_MODE_DURATIONS_MINUTES[mode] * 60
}

export function createInitialFocusTimerSnapshot(): FocusTimerSnapshot {
  return {
    mode: 'focus',
    status: 'idle',
    remainingSeconds: durationSecondsForMode('focus'),
    deadlineAt: null,
    pendingCompletions: [],
  }
}

export function calculateRemainingSeconds(deadlineAt: number, now: number): number {
  return Math.max(0, Math.ceil((deadlineAt - now) / 1000))
}

/**
 * Reconciles a running snapshot against wall-clock time. Timer callbacks may
 * arrive late; the deadline, rather than callback count, determines progress.
 */
export function advanceFocusTimer(snapshot: FocusTimerSnapshot, now: number): FocusTimerAdvance {
  if (snapshot.status !== 'running' || snapshot.deadlineAt === null) {
    return { snapshot, completedMode: null }
  }

  const remainingSeconds = calculateRemainingSeconds(snapshot.deadlineAt, now)
  if (remainingSeconds > 0) {
    return {
      snapshot: { ...snapshot, remainingSeconds },
      completedMode: null,
    }
  }

  return {
    snapshot: {
      ...snapshot,
      status: 'idle',
      remainingSeconds: 0,
      deadlineAt: null,
    },
    completedMode: snapshot.mode,
  }
}
