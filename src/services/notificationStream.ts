import { currentAccessToken } from './apiClient'
import type { MyNotificationDto, NotificationCountDto } from '@/types/backend'

export interface NotificationStreamHandlers {
  onNotification: (item: MyNotificationDto) => void
  onUnread: (count: NotificationCountDto) => void
  /** true while the stream is open; false while it is down and the caller should poll instead. */
  onLive: (live: boolean) => void
}

const MAX_BACKOFF_MS = 60_000

/**
 * Follows GET /me/notifications/stream (Server-Sent Events) with fetch, so the Bearer token goes in the
 * header and never in the URL. Reconnects with backoff and resumes after the last id it saw, so nothing is
 * missed. Returns a function that closes it.
 */
export function openNotificationStream(afterId: number | null, handlers: NotificationStreamHandlers): () => void {
  const base = import.meta.env.VITE_API_BASE_URL as string | undefined
  if (!base || typeof ReadableStream === 'undefined') {
    handlers.onLive(false)
    return () => undefined
  }

  let lastId = afterId
  let stopped = false
  let controller: AbortController | null = null
  let retryTimer: number | undefined
  let failures = 0

  const dispatch = (event: string, data: string, id: string | null) => {
    if (id && /^\d+$/.test(id)) lastId = Number(id)
    try {
      if (event === 'notification') handlers.onNotification(JSON.parse(data) as MyNotificationDto)
      else if (event === 'unread') handlers.onUnread(JSON.parse(data) as NotificationCountDto)
    } catch {
      // A malformed frame is skipped; the next one carries the full state again.
    }
  }

  const connect = async (forceRefresh = false) => {
    if (stopped) return
    controller = new AbortController()
    try {
      const token = await currentAccessToken(forceRefresh)
      if (!token) throw new Error('signed out')
      const url = new URL(`${base.replace(/\/$/, '')}/me/notifications/stream`, window.location.origin)
      if (lastId !== null) url.searchParams.set('after', String(lastId))
      const response = await fetch(url, {
        headers: { Accept: 'text/event-stream', Authorization: `Bearer ${token}` },
        signal: controller.signal,
        cache: 'no-store',
      })
      if (response.status === 401 && !forceRefresh) return void connect(true)
      if (!response.ok || !response.body) throw new Error(`stream ${response.status}`)

      failures = 0
      handlers.onLive(true)
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
      let buffer = ''
      let event = 'message'
      let data: string[] = []
      let id: string | null = null
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += value
        let newline: number
        while ((newline = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, newline).replace(/\r$/, '')
          buffer = buffer.slice(newline + 1)
          if (line === '') {
            if (data.length > 0) dispatch(event, data.join('\n'), id)
            event = 'message'
            data = []
            id = null
          } else if (!line.startsWith(':')) {
            const colon = line.indexOf(':')
            const field = colon < 0 ? line : line.slice(0, colon)
            const text = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '')
            if (field === 'event') event = text
            else if (field === 'data') data.push(text)
            else if (field === 'id') id = text
          }
        }
      }
      // The server closes the stream every 30 minutes; come straight back.
      schedule(1000)
    } catch {
      if (stopped) return
      failures += 1
      handlers.onLive(false)
      schedule(Math.min(MAX_BACKOFF_MS, 2000 * 2 ** Math.min(failures, 5)) + Math.random() * 1000)
    }
  }

  const schedule = (ms: number) => {
    if (stopped) return
    window.clearTimeout(retryTimer)
    retryTimer = window.setTimeout(() => void connect(), ms)
  }

  void connect()

  return () => {
    stopped = true
    window.clearTimeout(retryTimer)
    controller?.abort()
  }
}
