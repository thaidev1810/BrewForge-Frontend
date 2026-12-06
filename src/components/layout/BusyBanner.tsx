import { useEffect, useState } from 'react'
import { Hourglass } from 'lucide-react'
import { onBusy, type BusySignal } from '@/services/loadSignal'

const MESSAGES: Record<BusySignal['status'], string> = {
  429: 'Bạn thao tác hơi nhanh, hệ thống đang giới hạn tạm thời.',
  503: 'Hệ thống đang quá tải.',
  504: 'Yêu cầu chạy quá lâu và đã bị dừng.',
}

/** A strip at the top of the page while the API is asking clients to slow down. */
export function BusyBanner() {
  const [signal, setSignal] = useState<BusySignal | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => onBusy(setSignal), [])
  useEffect(() => {
    if (!signal) return
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [signal])

  if (!signal) return null
  const left = Math.ceil((signal.at + signal.retryAfterSeconds * 1000 - now) / 1000)
  if (left < -3) return null

  return (
    <div role="status" aria-live="polite" className="busy-banner">
      <Hourglass className="h-4 w-4 shrink-0" aria-hidden />
      <span>
        {MESSAGES[signal.status]}{' '}
        {signal.status !== 504 && (left > 0 ? `Tự thử lại sau ${left} giây…` : 'Đang thử lại…')}
      </span>
    </div>
  )
}
