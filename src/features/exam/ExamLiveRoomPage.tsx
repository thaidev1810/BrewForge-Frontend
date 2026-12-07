import { useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, CircleDot, Clock, Eye, Users } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { ErrorBox } from '@/components/common/Kit'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Drawer } from '@/components/common/Drawer'
import { Button } from '@/components/ui/button'
import { brewforgeApi } from '@/services/brewforgeApi'
import { normalizeApiError } from '@/services/apiError'
import { cn } from '@/utils/cn'
import type { ExamSessionDto, LiveExamDto } from '@/types/backend'

const EVENT_TEXT: Record<string, string> = {
  TAB_HIDDEN: 'Rời tab', TAB_VISIBLE: 'Quay lại tab', WINDOW_BLUR: 'Chuyển cửa sổ', FOCUS: 'Quay lại cửa sổ',
  FULLSCREEN_EXIT: 'Thoát toàn màn hình', FULLSCREEN_ENTER: 'Vào toàn màn hình', COPY: 'Sao chép', CUT: 'Cắt',
  PASTE: 'Dán', CONTEXT_MENU: 'Chuột phải', DEVTOOLS: 'Công cụ nhà phát triển', PRINT_SCREEN: 'Chụp màn hình',
  RELOAD: 'Tải lại trang', MULTIPLE_SCREENS: 'Nhiều màn hình', NETWORK_OFFLINE: 'Mất mạng', NETWORK_ONLINE: 'Có mạng lại',
}

const STATUS: Record<LiveExamDto['status'], { label: string; variant: 'success' | 'warning' | 'error' | 'neutral' }> = {
  ACTIVE: { label: 'Đang thi', variant: 'warning' },
  SUBMITTED: { label: 'Đã nộp', variant: 'success' },
  EXPIRED: { label: 'Hết giờ', variant: 'neutral' },
  TERMINATED: { label: 'Bị dừng', variant: 'error' },
}

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

/** The supervisor's live view of every exam in progress, refreshed every five seconds. */
export function ExamLiveRoomPage() {
  const [rows, setRows] = useState<LiveExamDto[]>([])
  const [error, setError] = useState<string | null>(null)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [selected, setSelected] = useState<LiveExamDto | null>(null)
  const [history, setHistory] = useState<ExamSessionDto[] | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let alive = true
    const load = () =>
      brewforgeApi.exams.live()
        .then((data) => { if (alive) { setRows(data); setUpdatedAt(new Date()); setError(null) } })
        .catch((err) => { if (alive) setError(normalizeApiError(err).message) })
    void load()
    const poll = window.setInterval(load, 5000)
    const second = window.setInterval(() => setNow(Date.now()), 1000)
    return () => { alive = false; window.clearInterval(poll); window.clearInterval(second) }
  }, [])

  useEffect(() => {
    if (!selected) { setHistory(null); return }
    brewforgeApi.exams.history(selected.enrollmentId).then(setHistory).catch((err) => setError(normalizeApiError(err).message))
  }, [selected])

  const active = rows.filter((r) => r.status === 'ACTIVE')
  const flagged = rows.filter((r) => r.violationCount > 0)
  const since = updatedAt ? Math.max(0, Math.floor((now - updatedAt.getTime()) / 1000)) : 0
  const session = useMemo(() => history?.find((h) => h.id === selected?.id) ?? null, [history, selected])

  return (
    <>
      <PageHeader
        title="Phòng thi trực tiếp"
        description="Theo dõi học viên đang thi ở chế độ khóa: thời gian còn lại, số câu đã làm, vi phạm và tình trạng kết nối. Tự cập nhật mỗi 5 giây."
        action={<span className="live-pill"><CircleDot className="h-3.5 w-3.5" aria-hidden /> Trực tiếp · {since}s trước</span>}
      />
      <ErrorBox error={error} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="stat-card"><Users className="h-5 w-5 text-[var(--latte)]" aria-hidden /><p className="stat-value">{active.length}</p><p className="stat-desc">đang thi</p></div>
        <div className="stat-card"><Activity className="h-5 w-5 text-[var(--mint)]" aria-hidden /><p className="stat-value">{active.filter((r) => r.online).length}</p><p className="stat-desc">đang kết nối (tín hiệu trong 30 giây)</p></div>
        <div className="stat-card"><AlertTriangle className="h-5 w-5 text-[var(--coral)]" aria-hidden /><p className="stat-value">{flagged.length}</p><p className="stat-desc">bài có vi phạm (3 giờ gần nhất)</p></div>
      </div>

      <Panel title="Các lượt thi" description="Đang thi ở trên; bài đã kết thúc trong 3 giờ gần nhất ở dưới.">
        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed border-input p-8 text-center text-sm text-muted-foreground">Chưa có ai thi lúc này.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {rows.map((r) => {
              const left = r.status === 'ACTIVE' ? Math.max(0, Math.floor((new Date(r.expiresAt).getTime() - now) / 1000)) : 0
              const status = STATUS[r.status]
              return (
                <article key={r.id} className={cn('live-card', r.violationCount >= 2 && 'is-risk')}>
                  <header className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-semibold">
                        <span className={cn('live-dot', r.status === 'ACTIVE' && r.online && 'on')} aria-label={r.online ? 'Đang kết nối' : 'Không có tín hiệu'} />
                        <span className="truncate">{r.traineeName}</span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">@{r.username} · {r.courseTitle}</p>
                    </div>
                    <StatusBadge variant={status.variant}>{status.label}</StatusBadge>
                  </header>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-muted-foreground">Đã làm</p>
                      <p className="text-lg font-semibold tabular-nums">{r.answered}/{r.total}</p>
                    </div>
                    {r.status === 'ACTIVE' ? (
                      <p className={cn('flex items-center gap-1.5 font-mono text-lg font-semibold tabular-nums', left < 60 && 'text-[var(--coral)]')}><Clock className="h-4 w-4" aria-hidden />{clock(left)}</p>
                    ) : r.score !== null ? (
                      <p className={cn('text-lg font-semibold tabular-nums', r.passed ? 'text-[var(--mint)]' : 'text-[var(--coral)]')}>{r.score} điểm</p>
                    ) : null}
                    <div className="text-right">
                      <p className="text-[11px] text-muted-foreground">Vi phạm</p>
                      <p className={cn('text-lg font-semibold tabular-nums', r.violationCount > 0 && 'text-[var(--coral)]')}>{r.violationCount}/3</p>
                    </div>
                  </div>
                  <div className="progress mt-3" aria-hidden><span style={{ width: `${r.total ? (r.answered / r.total) * 100 : 0}%` }} /></div>
                  <footer className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="truncate">{r.lastEvent ? `${new Date(r.lastEvent.at).toLocaleTimeString('vi-VN')} · ${EVENT_TEXT[r.lastEvent.type] ?? r.lastEvent.type}` : 'Chưa có sự kiện'}</span>
                    <Button size="sm" variant="ghost" onClick={() => setSelected(r)}><Eye /> Nhật ký</Button>
                  </footer>
                </article>
              )
            })}
          </div>
        )}
      </Panel>

      <Drawer open={selected !== null} title={selected ? `Nhật ký thi · ${selected.traineeName}` : ''} description={selected?.courseTitle} onClose={() => setSelected(null)}>
        {!session ? (
          <p className="text-sm text-muted-foreground">Đang tải…</p>
        ) : (
          <>
            <p className="text-sm">Bắt đầu {new Date(session.startedAt).toLocaleString('vi-VN')} · hạn {new Date(session.expiresAt).toLocaleTimeString('vi-VN')}</p>
            <ol className="event-log mt-4">
              {session.events.length === 0 && <li className="text-muted-foreground">Không có sự kiện nào.</li>}
              {session.events.map((e) => (
                <li key={`${e.type}-${e.at}`} className={e.violation ? 'is-violation' : ''}>
                  <span className="tabular-nums">{new Date(e.at).toLocaleTimeString('vi-VN')}</span>
                  <span>{EVENT_TEXT[e.type] ?? e.type}{e.detail ? ` · ${e.detail}` : ''}</span>
                  {e.violation && <StatusBadge variant="error">vi phạm</StatusBadge>}
                </li>
              ))}
            </ol>
          </>
        )}
      </Drawer>
    </>
  )
}
