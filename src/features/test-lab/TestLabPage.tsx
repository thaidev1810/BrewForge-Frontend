import { useCallback, useEffect, useRef, useState } from 'react'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, CheckCircle2, CircleSlash, Cpu, Database, FlaskConical, Gauge, Play, Square, XCircle } from 'lucide-react'
import { useAppSelector } from '@/app/hooks'
import { PageHeader } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { ErrorBox, Field, Select } from '@/components/common/Kit'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { brewforgeApi } from '@/services/brewforgeApi'
import { normalizeApiError } from '@/services/apiError'
import { cn } from '@/utils/cn'
import type { HealthDto, LoadSnapshotDto } from '@/types/backend'
import { runLoad, type LoadReport } from './loadRunner'

const TARGETS = [
  { label: 'Health (nhẹ, không cần đăng nhập)', path: '/system/health' },
  { label: 'Danh sách công thức', path: '/recipes?page=1&size=10' },
  { label: 'Danh sách nguyên liệu', path: '/ingredients?page=1&size=25' },
  { label: 'Xu hướng & gợi ý (nặng)', path: '/trends' },
  { label: 'Tổng quan tài chính 7 ngày (nặng, gọi model)', path: '/intelligence/finance/overview?days=7' },
]

const SMOKE = [
  { label: 'Tình trạng hệ thống', path: '/system/health' },
  { label: 'Bộ đếm tải', path: '/system/load' },
  { label: 'Người dùng', path: '/users?page=1&size=1' },
  { label: 'Chi nhánh', path: '/branches?page=1&size=1' },
  { label: 'Nguyên liệu', path: '/ingredients?page=1&size=1' },
  { label: 'Công thức', path: '/recipes?page=1&size=1' },
  { label: 'Danh mục', path: '/categories?page=1&size=1' },
  { label: 'Xu hướng & gợi ý', path: '/trends' },
  { label: 'Máy chủ model', path: '/intelligence/model-server' },
  { label: 'Tài chính 7 ngày', path: '/intelligence/finance/overview?days=7' },
  { label: 'Phòng thi trực tiếp', path: '/exam-sessions/live' },
]

type SmokeRow = { label: string; path: string; status: number | 'error'; ms: number }

const PART_LABEL: Record<string, string> = { database: 'Cơ sở dữ liệu', modelServer: 'Máy chủ model', load: 'Tải hiện tại' }
const PART_ICON: Record<string, typeof Database> = { database: Database, modelServer: Cpu, load: Gauge }

function partVariant(status: string): 'success' | 'warning' | 'error' | 'neutral' {
  if (status === 'ok') return 'success'
  if (status === 'busy' || status === 'not_configured') return 'warning'
  return 'error'
}

/** Admin page for testing the running system: health, load counters, a load test and a smoke test. */
export function TestLabPage() {
  const token = useAppSelector((state) => state.auth.accessToken)
  const [health, setHealth] = useState<HealthDto | null>(null)
  const [load, setLoad] = useState<LoadSnapshotDto | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [target, setTarget] = useState(TARGETS[0].path)
  const [concurrency, setConcurrency] = useState(10)
  const [duration, setDuration] = useState(10)
  const [report, setReport] = useState<LoadReport | null>(null)
  const [running, setRunning] = useState(false)
  const abort = useRef<AbortController | null>(null)

  const [smoke, setSmoke] = useState<SmokeRow[]>([])
  const [smoking, setSmoking] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const [h, l] = await Promise.all([brewforgeApi.system.health(), brewforgeApi.system.load()])
      setHealth(h)
      setLoad(l)
      setError(null)
    } catch (err) {
      setError(normalizeApiError(err).message)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), running ? 1000 : 3000)
    return () => window.clearInterval(timer)
  }, [refresh, running])

  useEffect(() => () => abort.current?.abort(), [])

  const startLoad = async () => {
    abort.current = new AbortController()
    setRunning(true)
    setReport(null)
    try {
      await runLoad({ path: target, concurrency, durationSeconds: duration, token }, setReport, abort.current.signal)
    } finally {
      setRunning(false)
    }
  }

  const runSmoke = async () => {
    setSmoking(true)
    setSmoke([])
    const base = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api/v1').replace(/\/$/, '')
    for (const item of SMOKE) {
      const t0 = performance.now()
      let status: number | 'error' = 'error'
      try {
        const response = await fetch(`${base}${item.path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: 'no-store' })
        status = response.status
      } catch {
        // The request never got an answer; the row stays "error".
      }
      const row = { ...item, status, ms: Math.round(performance.now() - t0) }
      setSmoke((prev) => [...prev, row])
    }
    setSmoking(false)
  }

  const limited = report ? (report.byStatus['429'] ?? 0) : 0
  const busy = report ? (report.byStatus['503'] ?? 0) : 0
  const okCount = report ? Object.entries(report.byStatus).filter(([k]) => k.startsWith('2')).reduce((a, [, v]) => a + v, 0) : 0
  const smokePassed = smoke.filter((r) => r.status === 200).length

  return (
    <>
      <PageHeader
        title="Khu vực Test"
        description="Kiểm tra hệ thống đang chạy: tình trạng các phần, bộ đếm tải của API, chạy thử tải để xem cơ chế chống quá tải hoạt động, và kiểm tra nhanh các API chính."
        action={<span className="live-pill"><Activity className="h-3.5 w-3.5" aria-hidden /> Tự cập nhật</span>}
      />
      <ErrorBox error={error} />

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        {(health?.parts ?? []).map((part) => {
          const Icon = PART_ICON[part.name] ?? Activity
          return (
            <div key={part.name} className="stat-card">
              <div className="flex items-center justify-between">
                <span className="stat-chip"><Icon className="h-4 w-4" aria-hidden /></span>
                <StatusBadge variant={partVariant(part.status)}>{part.status}</StatusBadge>
              </div>
              <p className="mt-4 font-semibold">{PART_LABEL[part.name] ?? part.name}</p>
              <p className="stat-desc">{part.latencyMs !== null ? `${part.latencyMs} ms · ` : ''}{part.detail ?? '—'}</p>
            </div>
          )
        })}
      </div>

      {load && (
        <Panel title="Bộ đếm tải của API" description={`Từ lúc khởi động ${new Date(load.startedAt).toLocaleString('vi-VN')} · ${load.processorCount} CPU · ${load.managedMemoryMb} MB bộ nhớ quản lý`}>
          <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {[
              ['Đang xử lý', `${load.inFlight}`, `đỉnh ${load.peakInFlight}`],
              ['Yêu cầu/giây', `${load.requestsPerSecond}`, '10 giây gần nhất'],
              ['p50 / p95', `${load.p50Ms} / ${load.p95Ms} ms`, `p99 ${load.p99Ms} ms`],
              ['Tổng yêu cầu', `${load.totalRequests}`, `${load.serverErrors} lỗi 5xx`],
              ['Bị giới hạn (429)', `${load.rejected429}`, 'client gửi quá nhanh'],
              ['Quá tải (503) / quá giờ', `${load.rejected503} / ${load.timedOut}`, 'hàng đợi đầy / quá thời gian'],
            ].map(([label, value, sub]) => (
              <div key={label} className="metric-tile">
                <p className="text-[11px] text-muted-foreground">{label}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
                <p className="text-[11px] text-muted-foreground">{sub}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Giới hạn đang bật: {load.limits.enabled ? 'có' : 'không'} · tối đa {load.limits.maxConcurrentRequests} yêu cầu cùng lúc, hàng đợi {load.limits.queueLimit} ·
            mỗi người {load.limits.perClientPerSecond}/giây (dồn tối đa {load.limits.perClientBurst}) · đăng nhập {load.limits.loginPerMinute}/phút/địa chỉ ·
            mỗi yêu cầu tối đa {load.limits.requestTimeoutSeconds} giây.
          </p>
        </Panel>
      )}

      <Panel
        title="Chạy thử tải"
        description="Trình duyệt này gửi nhiều yêu cầu GET cùng lúc tới API trong một khoảng thời gian, rồi đo tốc độ và mã trả về. Với giới hạn mặc định (20 yêu cầu/giây mỗi người), chạy trên 20 luồng sẽ thấy 429: đó là cơ chế chống quá tải đang làm việc."
        action={<FlaskConical className="h-5 w-5 text-muted-foreground" aria-hidden />}
      >
        <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
          <Field label="API cần thử">
            <Select value={target} onChange={(e) => setTarget(e.target.value)} disabled={running}>
              {TARGETS.map((t) => <option key={t.path} value={t.path}>{t.label}</option>)}
            </Select>
          </Field>
          <Field label={`Số luồng song song: ${concurrency}`}>
            <input type="range" min={1} max={40} value={concurrency} onChange={(e) => setConcurrency(Number(e.target.value))} disabled={running} className="whatif-range" />
          </Field>
          <Field label={`Thời gian: ${duration} giây`}>
            <input type="range" min={5} max={30} value={duration} onChange={(e) => setDuration(Number(e.target.value))} disabled={running} className="whatif-range" />
          </Field>
          {running ? (
            <Button variant="outline" onClick={() => abort.current?.abort()}><Square /> Dừng</Button>
          ) : (
            <Button variant="accent" onClick={() => void startLoad()}><Play /> Chạy</Button>
          )}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Chạy trên máy chủ thật sẽ làm chậm người dùng khác trong lúc thử. Nên chạy ngoài giờ cao điểm, hoặc dùng script <code className="font-mono">scripts/load-test.mjs</code> để thử mức tải lớn hơn.</p>

        {report && (
          <div className="mt-6">
            <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {[
                ['Tổng yêu cầu', `${report.total}`],
                ['Yêu cầu/giây', `${report.rps}`],
                ['p50 / p95', `${report.p50} / ${report.p95} ms`],
                ['p99 / chậm nhất', `${report.p99} / ${report.max} ms`],
                ['Thành công 2xx', `${okCount}`],
                ['429 / 503 / lỗi', `${limited} / ${busy} / ${report.total - okCount - limited - busy}`],
              ].map(([label, value]) => (
                <div key={label} className="metric-tile">
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={report.timeline} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                  <CartesianGrid stroke="rgb(var(--fg-rgb) / .07)" vertical={false} />
                  <XAxis dataKey="second" tick={{ fill: '#a8988c', fontSize: 11 }} tickFormatter={(s) => `${s}s`} />
                  <YAxis yAxisId="n" tick={{ fill: '#a8988c', fontSize: 11 }} />
                  <YAxis yAxisId="ms" orientation="right" tick={{ fill: '#a8988c', fontSize: 11 }} tickFormatter={(v) => `${v}ms`} />
                  <Tooltip contentStyle={{ background: '#1a1410', border: '1px solid rgb(var(--fg-rgb) / .12)', borderRadius: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar yAxisId="n" dataKey="ok" stackId="r" name="2xx" fill="var(--mint)" />
                  <Bar yAxisId="n" dataKey="limited" stackId="r" name="429" fill="var(--butter)" />
                  <Bar yAxisId="n" dataKey="busy" stackId="r" name="503" fill="var(--coral)" />
                  <Bar yAxisId="n" dataKey="failed" stackId="r" name="lỗi khác" fill="#7d6b60" />
                  <Line yAxisId="ms" dataKey="p95" name="p95 (ms)" stroke="var(--latte)" strokeWidth={2} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {running ? 'Đang chạy…' : report.aborted ? 'Đã dừng giữa chừng.' : `Xong sau ${report.elapsedSeconds} giây.`}
              {limited + busy > 0 && ' Các cột vàng/đỏ là yêu cầu bị từ chối có kiểm soát thay vì làm sập máy chủ.'}
            </p>
          </div>
        )}
      </Panel>

      <Panel
        title="Kiểm tra nhanh các API"
        description="Gọi lần lượt các API chính bằng tài khoản quản trị và báo cái nào trả 200."
        action={<Button variant="outline" size="sm" onClick={() => void runSmoke()} disabled={smoking}><Play /> {smoking ? 'Đang chạy…' : 'Chạy kiểm tra'}</Button>}
      >
        {smoke.length === 0 ? (
          <p className="text-sm text-muted-foreground">Bấm “Chạy kiểm tra”.</p>
        ) : (
          <>
            <p className="mb-3 text-sm">{smokePassed}/{SMOKE.length} đạt{smoking ? ' (đang chạy)' : ''}</p>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {smoke.map((row) => {
                const ok = row.status === 200
                const Icon = ok ? CheckCircle2 : row.status === 'error' ? CircleSlash : XCircle
                return (
                  <li key={row.path} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <Icon className={cn('h-4 w-4 shrink-0', ok ? 'text-[var(--mint)]' : 'text-[var(--coral)]')} aria-hidden />
                    <span className="flex-1">{row.label} <code className="ml-2 font-mono text-xs text-muted-foreground">{row.path}</code></span>
                    <span className="w-14 text-right tabular-nums text-muted-foreground">{row.ms} ms</span>
                    <StatusBadge variant={ok ? 'success' : 'error'}>{row.status}</StatusBadge>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Panel>
    </>
  )
}
