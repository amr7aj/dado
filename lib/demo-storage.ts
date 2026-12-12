export function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function readList<T>(key: string): T[] {
  const stored = readLocal<unknown>(key, [])
  return Array.isArray(stored) ? stored : []
}
