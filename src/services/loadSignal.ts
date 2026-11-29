/** Tells the page when the API says it is busy (429/503), so a banner can explain the wait. */
export interface BusySignal {
  status: 429 | 503 | 504
  retryAfterSeconds: number
  at: number
}

type Listener = (signal: BusySignal) => void
const listeners = new Set<Listener>()

export function onBusy(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function reportBusy(signal: BusySignal) {
  listeners.forEach((listener) => listener(signal))
}

/** Seconds from a Retry-After header (seconds or HTTP date), clamped to 1-30. */
export function parseRetryAfter(value: unknown, fallback = 2): number {
  if (typeof value !== 'string' && typeof value !== 'number') return fallback
  const seconds = Number(value)
  if (Number.isFinite(seconds)) return Math.min(30, Math.max(1, Math.ceil(seconds)))
  const date = Date.parse(String(value))
  return Number.isFinite(date) ? Math.min(30, Math.max(1, Math.ceil((date - Date.now()) / 1000))) : fallback
}
