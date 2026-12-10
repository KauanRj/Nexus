export function readLocalCollection(key: string, fallback: unknown[]): unknown[] {
  try {
    const stored = localStorage.getItem(key)
    if (!stored) return fallback
    const parsed: unknown = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

export function writeLocalCollection<T>(key: string, items: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items))
  } catch {
    // Keep the in-memory collection usable if browser storage is unavailable.
  }
}
