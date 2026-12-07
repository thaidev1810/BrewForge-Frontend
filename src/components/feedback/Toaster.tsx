import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useLang } from '@/i18n/LanguageContext'
import { dismissToast, subscribeToasts, type ToastItem, type ToastTone } from './toastStore'

const ICONS: Record<ToastTone, typeof Info> = { success: CheckCircle2, info: Info, warning: AlertTriangle, error: XCircle }

function ToastCard({ item }: { item: ToastItem }) {
  const { t } = useLang()
  const [leaving, setLeaving] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const remaining = useRef(item.duration)
  const startedAt = useRef(0)
  const Icon = ICONS[item.tone]

  const close = () => {
    setLeaving(true)
    window.setTimeout(() => dismissToast(item.id), 180)
  }
  const start = () => {
    if (!remaining.current) return
    startedAt.current = Date.now()
    timer.current = window.setTimeout(close, remaining.current)
  }
  // Hovering or focusing a toast pauses its clock, so nobody loses a message while reading it.
  const pause = () => {
    if (!timer.current) return
    window.clearTimeout(timer.current)
    timer.current = undefined
    remaining.current = Math.max(800, remaining.current - (Date.now() - startedAt.current))
  }

  useEffect(() => {
    start()
    return () => window.clearTimeout(timer.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <li
      className={`toast toast-${item.tone}${leaving ? ' is-leaving' : ''}`}
      style={{ ['--toast-life' as string]: `${item.duration}ms` }}
      onMouseEnter={pause}
      onMouseLeave={start}
      onFocus={pause}
      onBlur={start}
    >
      <span className="toast-ico" aria-hidden="true"><Icon className="size-[18px]" /></span>
      <div className="min-w-0 flex-1">
        <p className="toast-title">{item.title}</p>
        {item.description && <p className="toast-desc">{item.description}</p>}
        {item.action && (
          <button type="button" className="toast-action" onClick={() => { item.action?.onClick(); close() }}>
            {item.action.label}
          </button>
        )}
      </div>
      <button type="button" className="toast-close" onClick={close} aria-label={t('Đóng thông báo', 'Dismiss notification')}>
        <X className="size-4" aria-hidden="true" />
      </button>
      {item.duration > 0 && <span className="toast-life" aria-hidden="true" />}
    </li>
  )
}

/** Bottom-right stack, at most three (Playbook §5). Polite region for confirmations, assertive for errors. */
export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([])
  const { t } = useLang()
  useEffect(() => subscribeToasts(setItems), [])
  const calm = items.filter((item) => item.tone !== 'error')
  const urgent = items.filter((item) => item.tone === 'error')
  return (
    <div className="toaster" aria-label={t('Thông báo', 'Notifications')}>
      <ol role="status" aria-live="polite" className="toaster-list">
        {calm.map((item) => <ToastCard key={item.id} item={item} />)}
      </ol>
      <ol role="alert" aria-live="assertive" className="toaster-list">
        {urgent.map((item) => <ToastCard key={item.id} item={item} />)}
      </ol>
    </div>
  )
}
