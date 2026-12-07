import { useEffect, useState } from 'react'
import { Hourglass, WifiOff } from 'lucide-react'
import { onBusy, type BusySignal } from '@/services/loadSignal'
import { useLang } from '@/i18n/LanguageContext'

/** System-state strip under the header: server busy (429/503/504) and offline (Playbook §7, shared states). Text follows the chosen language. */
export function BusyBanner() {
  const { t } = useLang()
  const [signal, setSignal] = useState<BusySignal | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))

  useEffect(() => onBusy(setSignal), [])
  useEffect(() => {
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  useEffect(() => {
    if (!signal) return
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [signal])

  if (!online) {
    return (
      <div role="status" aria-live="polite" className="busy-banner is-offline">
        <WifiOff className="h-4 w-4 shrink-0" aria-hidden />
        <span>{t('Đang ngoại tuyến. Tiến độ sẽ được lưu khi có mạng trở lại.', 'You are offline. Progress will save when the connection is back.')}</span>
      </div>
    )
  }

  if (!signal) return null
  const left = Math.ceil((signal.at + signal.retryAfterSeconds * 1000 - now) / 1000)
  if (left < -3) return null

  const message: Record<BusySignal['status'], string> = {
    429: t('Bạn thao tác hơi nhanh, hệ thống đang giới hạn tạm thời.', 'You are going a little fast; the system is pacing requests.'),
    503: t('Hệ thống đang bận.', 'The system is busy.'),
    504: t('Yêu cầu chạy quá lâu và đã bị dừng. Hãy thử lại sau ít phút.', 'The request took too long and was stopped. Try again in a moment.'),
  }

  return (
    <div role="status" aria-live="polite" className="busy-banner">
      <Hourglass className="h-4 w-4 shrink-0" aria-hidden />
      <span>
        {message[signal.status]}{' '}
        {signal.status !== 504 && (left > 0 ? t(`Tự thử lại sau ${left} giây…`, `Retrying in ${left}s…`) : t('Đang thử lại…', 'Retrying…'))}
      </span>
    </div>
  )
}
