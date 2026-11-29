/** A small load generator that runs in the browser, for the Test Lab. Reads only (GET). */

export interface LoadPlan {
  path: string
  concurrency: number
  durationSeconds: number
  token: string | null
}

export interface SecondBucket {
  second: number
  requests: number
  ok: number
  limited: number
  busy: number
  failed: number
  p95: number
}

export interface LoadReport {
  total: number
  elapsedSeconds: number
  rps: number
  p50: number
  p95: number
  p99: number
  max: number
  byStatus: Record<string, number>
  timeline: SecondBucket[]
  aborted: boolean
}

const percentile = (sorted: number[], p: number) =>
  sorted.length === 0 ? 0 : sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1))]

export async function runLoad(
  plan: LoadPlan,
  onProgress: (report: LoadReport) => void,
  signal: AbortSignal,
): Promise<LoadReport> {
  const base = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api/v1'
  const url = `${base.replace(/\/$/, '')}${plan.path}`
  const started = performance.now()
  const deadline = started + plan.durationSeconds * 1000
  const durations: number[] = []
  const byStatus: Record<string, number> = {}
  const buckets = new Map<number, { requests: number; ok: number; limited: number; busy: number; failed: number; times: number[] }>()

  const snapshot = (aborted = false): LoadReport => {
    const sorted = [...durations].sort((a, b) => a - b)
    const elapsed = Math.max(0.001, (Math.min(performance.now(), deadline) - started) / 1000)
    return {
      total: durations.length,
      elapsedSeconds: Math.round(elapsed * 10) / 10,
      rps: Math.round((durations.length / elapsed) * 10) / 10,
      p50: Math.round(percentile(sorted, 0.5)),
      p95: Math.round(percentile(sorted, 0.95)),
      p99: Math.round(percentile(sorted, 0.99)),
      max: Math.round(sorted[sorted.length - 1] ?? 0),
      byStatus: { ...byStatus },
      timeline: [...buckets.entries()].sort(([a], [b]) => a - b).map(([second, b]) => ({
        second,
        requests: b.requests,
        ok: b.ok,
        limited: b.limited,
        busy: b.busy,
        failed: b.failed,
        p95: Math.round(percentile([...b.times].sort((x, y) => x - y), 0.95)),
      })),
      aborted,
    }
  }

  const worker = async () => {
    while (performance.now() < deadline && !signal.aborted) {
      const t0 = performance.now()
      let status = 'error'
      try {
        const response = await fetch(url, {
          headers: plan.token ? { Authorization: `Bearer ${plan.token}`, Accept: 'application/json' } : { Accept: 'application/json' },
          signal,
          cache: 'no-store',
        })
        await response.arrayBuffer()
        status = String(response.status)
      } catch {
        if (signal.aborted) break
      }
      const ms = performance.now() - t0
      durations.push(ms)
      byStatus[status] = (byStatus[status] ?? 0) + 1
      const second = Math.floor((performance.now() - started) / 1000)
      const bucket = buckets.get(second) ?? { requests: 0, ok: 0, limited: 0, busy: 0, failed: 0, times: [] }
      bucket.requests++
      bucket.times.push(ms)
      if (status.startsWith('2')) bucket.ok++
      else if (status === '429') bucket.limited++
      else if (status === '503') bucket.busy++
      else bucket.failed++
      buckets.set(second, bucket)
    }
  }

  const ticker = window.setInterval(() => onProgress(snapshot()), 500)
  try {
    await Promise.all(Array.from({ length: plan.concurrency }, worker))
  } finally {
    window.clearInterval(ticker)
  }
  const final = snapshot(signal.aborted)
  onProgress(final)
  return final
}
