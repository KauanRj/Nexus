import { useEffect } from 'react'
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
  useEffect(() => {
    let disposed = false
    let leader = false
    let tick: ReturnType<typeof setInterval> | null = null
    let retry: ReturnType<typeof setInterval> | null = null
    let stopLock: (() => void) | null = null
    let lockAttempt = false
    let lastLeaseRenewal = 0
    const owner = crypto.randomUUID()

    const updateFromStorage = () => {
      void useFocusStore.getState().synchronizeFromStorage()
    }

    const setLeadership = (next: boolean) => {
      if (disposed || leader === next) return
      leader = next
      if (next) void useFocusStore.getState().synchronize()
    }

    const onTick = () => {
      if (leader) void useFocusStore.getState().synchronize()
      else void useFocusStore.getState().synchronizeFromStorage()
      if (leader && !('locks' in navigator) && Date.now() - lastLeaseRenewal >= LEASE_MS / 2) {
        try {
          localStorage.setItem(LEASE_KEY, JSON.stringify({ owner, expiresAt: Date.now() + LEASE_MS } satisfies Lease))
          lastLeaseRenewal = Date.now()
        } catch {
          // A storage failure disables the fallback lease; Web Locks remains preferred.
        }
      }
    }

    const tryWebLock = async () => {
      if (disposed || lockAttempt || !('locks' in navigator)) return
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
        // Fall back to a short localStorage lease when Web Locks is unavailable.
      } finally {
        lockAttempt = false
      }
    }

    const tryLease = () => {
      if (disposed || 'locks' in navigator) return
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
      if (event.key === LEASE_KEY && !('locks' in navigator)) tryLease()
    }

    void useFocusStore.getState().hydrate().then(() => {
      if (disposed) return
      tick = setInterval(onTick, TICK_MS)
      if ('locks' in navigator) {
        void tryWebLock()
        retry = setInterval(() => void tryWebLock(), LEASE_MS)
      } else {
        tryLease()
        retry = setInterval(tryLease, Math.floor(LEASE_MS / 2))
      }
    })
    window.addEventListener('focus', synchronizeWhenActive)
    window.addEventListener('pageshow', synchronizeWhenActive)
    document.addEventListener('visibilitychange', synchronizeWhenActive)
    window.addEventListener('storage', onStorage)

    return () => {
      disposed = true
      if (tick !== null) clearInterval(tick)
      if (retry !== null) clearInterval(retry)
      stopLock?.()
      if (!('locks' in navigator) && readLease()?.owner === owner) {
        try { localStorage.removeItem(LEASE_KEY) } catch { /* best effort */ }
      }
      window.removeEventListener('focus', synchronizeWhenActive)
      window.removeEventListener('pageshow', synchronizeWhenActive)
      document.removeEventListener('visibilitychange', synchronizeWhenActive)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return <Outlet />
}
