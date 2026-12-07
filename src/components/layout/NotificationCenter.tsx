import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bell, CheckCheck, ChevronRight, RefreshCw, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { isDemoMode } from '@/constants/config'
import { roleConfig } from '@/constants/roles'
import { useLang } from '@/i18n/LanguageContext'
import { brewforgeApi } from '@/services/brewforgeApi'
import { openNotificationStream } from '@/services/notificationStream'
import { normalizeApiError } from '@/services/apiError'
import type { MyNotificationDto } from '@/types/backend'
import { toast } from '@/components/feedback/toastStore'
import { describeNotification, isToday, loadReadIds, relativeTime, saveReadIds, type NotificationView } from './notificationModel'

/** Fallback only: how often the bell checks while the live stream is down and the tab is visible. */
const POLL_MS = 60_000
const LIST_SIZE = 20

/**
 * The bell: unread badge ("9+"), Today / Earlier groups, an Unread filter, mark-all-read,
 * and each item opens the screen it is about. Items that arrive while the app is open also raise a toast.
 * Read state, category and the link come from the server (Playbook §5); new items arrive over the live
 * stream (SSE), with the 60 s poll and the browser-kept read state only as fallbacks for an older backend.
 */
export function NotificationCenter({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const user = useAppSelector((state) => state.auth.user)
  const { lang, t } = useLang()
  const navigate = useNavigate()
  const [items, setItems] = useState<MyNotificationDto[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [readIds, setReadIds] = useState<Set<number>>(() => (user ? loadReadIds(user.id) : new Set()))
  /** The server's unread count, when the backend has the inbox API; null means count locally. */
  const [serverUnread, setServerUnread] = useState<number | null>(null)
  const [live, setLive] = useState(false)
  const seen = useRef<Set<number> | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const nav = useMemo(() => (user ? roleConfig[user.role].nav : []), [user])

  const announce = useCallback((fresh: MyNotificationDto[]) => {
    fresh.slice(0, 2).forEach((n) => {
      const view = describeNotification(n, nav, readIds)
      const severity = (n.severity ?? '').toUpperCase()
      toast({
        tone: severity === 'DANGER' || severity === 'WARNING' || view.kind === 'alert' ? 'warning' : severity === 'SUCCESS' ? 'success' : 'info',
        title: n.subject,
        description: n.message,
        action: view.to ? { label: t('Mở', 'Open'), onClick: () => navigate(view.to as string) } : undefined,
      })
    })
  }, [nav, readIds, t, navigate])

  const load = useCallback(async (quiet = false) => {
    if (isDemoMode || !user) return
    if (!quiet) setLoading(true)
    try {
      const [paged, count] = await Promise.all([
        brewforgeApi.notifications.myNotifications({ page: 1, size: LIST_SIZE }),
        // An older backend has no count endpoint: the bell then counts from the list and the browser's read state.
        brewforgeApi.notifications.count().catch(() => null),
      ])
      setItems(paged.items)
      setServerUnread(count ? count.unread : null)
      setError(null)
      // Anything new since the last check, while the person is here, gets a short toast that opens it.
      if (seen.current) announce(paged.items.filter((n) => !seen.current?.has(n.id)))
      seen.current = new Set(paged.items.map((n) => n.id))
      return paged.items[0]?.id ?? count?.latestId ?? 0
    } catch (err) {
      if (!quiet) setError(normalizeApiError(err).message)
      return null
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [user, announce])

  // First load, then the live stream. While the stream is down the bell falls back to a quiet 60 s poll.
  const handlers = useRef({ announce })
  useEffect(() => {
    handlers.current.announce = announce
  }, [announce])
  useEffect(() => {
    if (isDemoMode || !user) return
    let close: () => void = () => undefined
    let cancelled = false
    void load(true).then((latest) => {
      if (cancelled) return
      close = openNotificationStream(latest ?? null, {
        onNotification: (item) => {
          if (seen.current?.has(item.id)) return
          seen.current = new Set([...(seen.current ?? []), item.id])
          setItems((current) => [item, ...current.filter((n) => n.id !== item.id)].slice(0, LIST_SIZE))
          handlers.current.announce([item])
        },
        onUnread: (count) => setServerUnread(count.unread),
        onLive: setLive,
      })
    })
    return () => {
      cancelled = true
      close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  useEffect(() => {
    if (isDemoMode || !user || live) return
    const tick = () => {
      if (document.visibilityState === 'visible') void load(true)
    }
    const id = window.setInterval(tick, POLL_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, live])

  useEffect(() => {
    if (open) void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Escape and a click outside close the panel; focus goes back to the bell.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false)
        buttonRef.current?.focus()
      }
    }
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) onOpenChange(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    panelRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open, onOpenChange])

  const views = useMemo(() => items.map((n) => describeNotification(n, nav, readIds)), [items, nav, readIds])
  const unreadCount = serverUnread ?? views.filter((v) => v.unread).length
  const shown = filter === 'unread' ? views.filter((v) => v.unread) : views
  const today = shown.filter((v) => isToday(v.item.createdAt))
  const earlier = shown.filter((v) => !isToday(v.item.createdAt))

  /** Marks read at once on screen, then on the server; the browser copy is kept for an older backend. */
  const markRead = (ids: number[], all = false) => {
    if (!user || ids.length === 0) return
    const next = new Set(readIds)
    ids.forEach((id) => next.add(id))
    setReadIds(next)
    saveReadIds(user.id, next)
    const now = new Date().toISOString()
    const wasUnread = items.filter((n) => ids.includes(n.id) && !n.readAt).length
    setItems((current) => current.map((n) => (ids.includes(n.id) && !n.readAt ? { ...n, readAt: now } : n)))
    if (serverUnread === null || isDemoMode) return
    setServerUnread(all ? 0 : Math.max(0, serverUnread - wasUnread))
    const request = all
      ? brewforgeApi.notifications.markAllRead(Math.max(...ids)).then((count) => setServerUnread(count.unread))
      : brewforgeApi.notifications.markRead(ids[0]).then(() => undefined)
    request.catch((err) => {
      toast({ tone: 'warning', title: t('Chưa lưu được trạng thái đã đọc', 'Could not save read state'), description: normalizeApiError(err).message })
      void load(true)
    })
  }

  const openItem = (view: NotificationView) => {
    markRead([view.item.id])
    if (view.to) {
      onOpenChange(false)
      navigate(view.to)
    }
  }

  const badge = unreadCount > 9 ? '9+' : String(unreadCount)

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        className="icon-btn relative"
        onClick={() => onOpenChange(!open)}
        aria-label={unreadCount > 0 ? t(`Thông báo, ${unreadCount} chưa đọc`, `Notifications, ${unreadCount} unread`) : t('Thông báo', 'Notifications')}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Bell className={`size-[17px]${unreadCount > 0 ? ' bell-ring' : ''}`} aria-hidden="true" />
        {unreadCount > 0 && <span className="bell-badge" aria-hidden="true">{badge}</span>}
      </button>

      {open && (
        <div ref={panelRef} className="popover-panel notif-panel" role="dialog" aria-label={t('Trung tâm thông báo', 'Notification centre')}>
          <div className="popover-head">
            <div>
              <p className="kicker">{t('Trung tâm thông báo', 'Notification centre')}</p>
              <h2 className="mt-0.5 text-[17px] font-semibold tracking-[-0.01em]">
                {unreadCount > 0 ? t(`${unreadCount} mục chưa đọc`, `${unreadCount} unread`) : t('Bạn đã xem hết', 'You are all caught up')}
              </h2>
            </div>
            <div className="flex items-center gap-1">
              {!isDemoMode && (
                <button type="button" className="icon-btn is-sm" onClick={() => void load()} aria-label={t('Tải lại', 'Refresh')}>
                  <RefreshCw className={`size-4${loading ? ' animate-spin' : ''}`} aria-hidden="true" />
                </button>
              )}
              <button type="button" className="icon-btn is-sm" onClick={() => onOpenChange(false)} aria-label={t('Đóng', 'Close')}>
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="notif-tools">
            <div className="seg" role="tablist" aria-label={t('Lọc thông báo', 'Filter notifications')}>
              <button type="button" role="tab" aria-selected={filter === 'all'} data-autofocus onClick={() => setFilter('all')}>{t('Tất cả', 'All')}</button>
              <button type="button" role="tab" aria-selected={filter === 'unread'} onClick={() => setFilter('unread')}>
                {t('Chưa đọc', 'Unread')} {unreadCount > 0 && <span className="seg-count">{badge}</span>}
              </button>
            </div>
            <button type="button" className="link-btn" disabled={unreadCount === 0} onClick={() => markRead(views.map((v) => v.item.id), true)}>
              <CheckCheck className="size-4" aria-hidden="true" /> {t('Đánh dấu đã đọc hết', 'Mark all read')}
            </button>
          </div>

          <div className="notif-scroll">
            {error && (
              <div className="note note-error m-3">
                <span className="flex-1">{error}</span>
                <button type="button" className="link-btn" onClick={() => void load()}>{t('Thử lại', 'Retry')}</button>
              </div>
            )}
            {loading && items.length === 0 ? (
              <ul className="space-y-2 p-3" aria-label={t('Đang tải', 'Loading')}>
                {[0, 1, 2].map((i) => <li key={i} className="skeleton h-[64px]" />)}
              </ul>
            ) : shown.length === 0 && !error ? (
              <div className="notif-empty">
                <span className="notif-empty-ico"><Bell className="size-5" aria-hidden="true" /></span>
                <p className="font-semibold text-foreground">{filter === 'unread' ? t('Không còn gì chưa đọc', 'Nothing unread') : t('Chưa có thông báo', 'No notifications yet')}</p>
                <p className="mt-1">{isDemoMode
                  ? t('Chế độ demo không gửi thông báo thật.', 'Demo mode does not send real notifications.')
                  : t('Khi được giao khóa, đổi lịch hay cấp chứng chỉ, bạn sẽ thấy ở đây.', 'Course assignments, schedule changes and certificates will show up here.')}</p>
              </div>
            ) : (
              <>
                {[{ label: t('Hôm nay', 'Today'), list: today }, { label: t('Trước đó', 'Earlier'), list: earlier }].map((group) =>
                  group.list.length > 0 ? (
                    <section key={group.label} aria-label={group.label}>
                      <h3 className="notif-group">{group.label}</h3>
                      <ul>
                        {group.list.map((view) => {
                          const Icon = view.icon
                          return (
                            <li key={view.item.id}>
                              <button type="button" className={`notif-item kind-${view.kind}${view.unread ? ' is-unread' : ''}`} onClick={() => openItem(view)}>
                                <span className="notif-ico" aria-hidden="true"><Icon className="size-4" /></span>
                                <span className="min-w-0 flex-1 text-left">
                                  <span className="notif-subject">{view.item.subject}</span>
                                  <span className="notif-message">{view.item.message}</span>
                                  <time className="notif-time" dateTime={view.item.createdAt}>{relativeTime(view.item.createdAt, lang)}</time>
                                </span>
                                {view.unread && <span className="notif-dot"><span className="sr-only">{t('Chưa đọc', 'Unread')}</span></span>}
                                {view.to && <ChevronRight className="notif-go size-4" aria-hidden="true" />}
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </section>
                  ) : null,
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
