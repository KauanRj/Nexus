import { useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useFocusStore } from './focusStore'
import { FOCUS_SESSIONS_STORAGE_KEY, FOCUS_TIMER_STORAGE_KEY } from './focusPersistence'

const LEASE_KEY = 'nexus_focus_runtime_lease'
const LOCK_NAME = 'nexus-focus-runtime-v1'
const TICK_MS = 1000
const LEASE_MS = 5000

interface Lease {
  owner: string
  expiresAt: number
}

function readLease(): Lease | null {
  try {
    const raw = localStorage.getItem(LEASE_KEY)
    if (!raw) return null
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null || !('owner' in value) || !('expiresAt' in value)) return null
    if (typeof value.owner !== 'string' || typeof value.expiresAt !== 'number') return null
    return { owner: value.owner, expiresAt: value.expiresAt }
  } catch {
    return null
  }
}

/** Keeps one time coordinator alive for the authenticated route tree. */
export function FocusRuntime() {
  const completionAnnouncement = useFocusStore((state) => state.completionAnnouncement)
  const lastAnnouncementId = useRef<string | null>(null)
  const [announcementText, setAnnouncementText] = useState('')

  useEffect(() => {
    if (!completionAnnouncement || completionAnnouncement.id === lastAnnouncementId.current) return
    lastAnnouncementId.current = completionAnnouncement.id
    setAnnouncementText(completionAnnouncement.mode === 'focus'
      ? 'Sessão de foco concluída.'
      : completionAnnouncement.mode === 'shortBreak'
        ? 'Pausa curta concluída.'
        : 'Pausa longa concluída.')
  }, [completionAnnouncement])

  useEffect(() => () => {
    const current = useFocusStore.getState().completionAnnouncement
    if (current?.id === lastAnnouncementId.current) useFocusStore.setState({ completionAnnouncement: null })
  }, [])

  useEffect(() => {
    let disposed = false
    let leader = false
    let tick: ReturnType<typeof setInterval> | null = null
    let retry: ReturnType<typeof setInterval> | null = null
    let stopLock: (() => void) | null = null
    let lockAttempt = false
    let lastLeaseRenewal = 0
    let webLocksUsable = 'locks' in navigator
    const owner = crypto.randomUUID()

    const updateFromStorage = () => {
      void useFocusStore.getState().synchronizeFromStorage()
    }

    const setLeadership = (next: boolean) => {
      if (disposed || leader === next) return
      leader = next
      if (next) void useFocusStore.getState().synchronize()
    }

    const unsubscribeFromCompletions = useFocusStore.subscribe((state, previousState) => {
      const expiredDeadline = previousState.status === 'running'
        && previousState.deadlineAt !== null
        && previousState.deadlineAt <= Date.now()
        && (state.status !== 'running' || state.deadlineAt !== previousState.deadlineAt)
      if (!leader || !expiredDeadline) return

      useFocusStore.setState({ completionAnnouncement: {
        id: crypto.randomUUID(),
        mode: previousState.mode,
      } })
    })

    const onTick = () => {
      if (leader) void useFocusStore.getState().synchronize()
      else void useFocusStore.getState().synchronizeFromStorage(false)
      if (leader && !webLocksUsable && Date.now() - lastLeaseRenewal >= LEASE_MS / 2) {
        try {
          localStorage.setItem(LEASE_KEY, JSON.stringify({ owner, expiresAt: Date.now() + LEASE_MS } satisfies Lease))
          lastLeaseRenewal = Date.now()
        } catch {
          // A storage failure disables the fallback lease; Web Locks remains preferred.
        }
      }
    }

    const tryWebLock = async () => {
      if (disposed || lockAttempt || !webLocksUsable) return
      lockAttempt = true
      try {
        await navigator.locks.request(LOCK_NAME, { ifAvailable: true }, async (lock) => {
          if (!lock || disposed) return
          await new Promise<void>((resolve) => {
            stopLock = resolve
            if (disposed) resolve()
            else setLeadership(true)
          })
          setLeadership(false)
        })
      } catch {
        webLocksUsable = false
        tryLease()
      } finally {
        lockAttempt = false
      }
    }

    const tryLease = () => {
      if (disposed || webLocksUsable) return
      const lease = readLease()
      if (lease && lease.owner !== owner && lease.expiresAt > Date.now()) {
        setLeadership(false)
        return
      }
      try {
        localStorage.setItem(LEASE_KEY, JSON.stringify({ owner, expiresAt: Date.now() + LEASE_MS } satisfies Lease))
        setLeadership(readLease()?.owner === owner)
      } catch {
        setLeadership(false)
      }
    }

    const synchronizeWhenActive = () => {
      if (document.visibilityState === 'visible') {
        if (leader) void useFocusStore.getState().synchronize()
        else updateFromStorage()
      }
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === FOCUS_TIMER_STORAGE_KEY || event.key === FOCUS_SESSIONS_STORAGE_KEY) updateFromStorage()
      if (event.key === LEASE_KEY && !webLocksUsable) tryLease()
    }

    void useFocusStore.getState().hydrate().then(() => {
      if (disposed) return
      tick = setInterval(onTick, TICK_MS)
      if (webLocksUsable) {
        void tryWebLock()
      } else {
        tryLease()
      }
      retry = setInterval(() => {
        if (webLocksUsable) void tryWebLock()
        else tryLease()
      }, webLocksUsable ? LEASE_MS : Math.floor(LEASE_MS / 2))
    })
    window.addEventListener('focus', synchronizeWhenActive)
    window.addEventListener('pageshow', synchronizeWhenActive)
    document.addEventListener('visibilitychange', synchronizeWhenActive)
    window.addEventListener('storage', onStorage)

    return () => {
      disposed = true
      unsubscribeFromCompletions()
      if (tick !== null) clearInterval(tick)
      if (retry !== null) clearInterval(retry)
      stopLock?.()
      if (!webLocksUsable && readLease()?.owner === owner) {
        try { localStorage.removeItem(LEASE_KEY) } catch { /* best effort */ }
      }
      window.removeEventListener('focus', synchronizeWhenActive)
      window.removeEventListener('pageshow', synchronizeWhenActive)
      document.removeEventListener('visibilitychange', synchronizeWhenActive)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return <>
    <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcementText}</p>
    <Outlet />
  </>
}
