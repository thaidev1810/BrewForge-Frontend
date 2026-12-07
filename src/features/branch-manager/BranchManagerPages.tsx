import { Drawer } from '@/components/common/Drawer'
import { useCallback, useMemo, useState } from 'react'
import { Award, CheckCircle2, Coffee, TrendingUp, Users, AlertTriangle } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAppSelector } from '@/app/hooks'
import { PageHeader } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { StatCard } from '@/components/common/StatCard'
import { Button } from '@/components/ui/button'
import {
  DataTable,
  ErrorBox,
  Field,
  Loading,
  Pager,
  Select,
  StateBadge,
  SuccessBox,
  TextInput,
  fmtDate,
  today,
  useAction,
} from '@/components/common/Kit'
import { useAsyncLoad } from '@/hooks/useAsyncLoad'
import { brewforgeApi } from '@/services/brewforgeApi'
import { BranchAuditsPage, CorrectiveActionsPage } from '@/features/quality-auditor/QualityAuditorPages'
import type {
  BranchLaunchStatusDto,
  EmployeeSkillSummaryDto,
  PosImportResultDto,
  SalesRecordDto,
  SellableDrinkDto,
  TrainingProgressRowDto,
} from '@/types/backend'

const PAGE_SIZE = 20

// ------------------------------------------------------------------ Staff Readiness

export function BranchStaffReadinessPage() {
  const employeesLoader = useCallback(() => brewforgeApi.dashboards.employees(), [])
  const employees = useAsyncLoad(employeesLoader, [] as EmployeeSkillSummaryDto[])

  const progressLoader = useCallback(() => brewforgeApi.dashboards.trainingProgress(), [])
  const progress = useAsyncLoad(progressLoader, [] as TrainingProgressRowDto[])

  const stats = useMemo(() => {
    const list = employees.data
    const totalCertified = list.reduce((a, e) => a + e.certifiedSkills, 0)
    const totalRequired = list.reduce((a, e) => a + Math.max(e.requiredSkills, 1), 0)
    const totalInTraining = list.reduce((a, e) => a + e.inTraining, 0)
    const totalOverdue = list.reduce((a, e) => a + e.overdue, 0)
    const readinessPct = list.length > 0 ? Math.min(100, Math.round((totalCertified / Math.max(totalRequired, 1)) * 100)) : 0
    const chartData = list.slice(0, 10).map((e) => ({
      name: e.fullName.split(' ').slice(-1)[0] || `#${e.userId}`,
      certified: e.certifiedSkills,
      inTraining: e.inTraining,
      overdue: e.overdue,
    }))
    return { totalCertified, totalRequired, totalInTraining, totalOverdue, readinessPct, chartData }
  }, [employees.data])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Độ Sẵn Sàng Đội Ngũ Chi Nhánh (Branch Team Readiness)"
        description="Theo dõi trực quan năng lực chứng chỉ Barista, tỷ lệ đáp ứng kỹ năng bắt buộc và tiến độ đào tạo tại chi nhánh."
      />
      <ErrorBox error={employees.error ?? progress.error} />

      {!employees.loading && employees.data.length > 0 && (
        <>
          <div className="stat-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Độ Sẵn Sàng Chi Nhánh" value={`${stats.readinessPct}%`} description={`${stats.totalCertified}/${stats.totalRequired} kỹ năng đạt chuẩn`} icon={Award} trend="Readiness" accent="success" />
            <StatCard title="Tổng Nhân Sự Quầy Bar" value={employees.data.length} description="Nhân viên thuộc phạm vi chi nhánh" icon={Users} trend="Active Staff" />
            <StatCard title="Đang Huấn Luyện" value={stats.totalInTraining} description="Khóa học đang tiến hành tại quầy" icon={TrendingUp} trend="In Progress" />
            <StatCard title="Khóa Quá Hạn" value={stats.totalOverdue} description={stats.totalOverdue === 0 ? 'Không có khóa nào quá hạn' : 'Cần nhắc nhở hoàn thành sớm'} icon={AlertTriangle} accent={stats.totalOverdue > 0 ? 'danger' : 'success'} />
          </div>

          <section className="dash-panel p-6">
            <p className="kicker">STAFF SKILL COVERAGE</p>
            <h3 className="mt-0.5 text-base font-bold text-foreground">Biểu Đồ Chứng Chỉ &amp; Đào Tạo Theo Nhân Viên</h3>
            <div className="mt-4 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.chartData} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--fg-rgb) / 0.08)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--popover)', border: '1px solid rgb(var(--brand-rgb) / 0.35)', borderRadius: '12px', fontSize: '12px', color: 'var(--foreground)' }} />
                  <Bar dataKey="certified" name="Kỹ năng đạt chuẩn" fill="var(--mint)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="inTraining" name="Đang học" fill="var(--latte)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="overdue" name="Quá hạn" fill="var(--coral)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}

      <Panel title="Hộ Chiếu Kỹ Năng Nhân Sự (Branch Employee Skill Passports)">
        <Loading show={employees.loading} />
        <DataTable
          rows={employees.data}
          rowKey={(e) => e.userId}
          empty="No employee records found for your branch scope."
          columns={[
            { header: 'Nhân viên', cell: (e) => <span className="font-semibold">{e.fullName}</span> },
            { header: 'Chi nhánh', cell: (e) => <span className="font-mono text-brand">{e.branchCode ?? 'HQ'}</span> },
            {
              header: 'Tỷ lệ kỹ năng đạt',
              cell: (e) => {
                const pct = Math.min(100, Math.round((e.certifiedSkills / Math.max(e.requiredSkills, 1)) * 100))
                return (
                  <div className="min-w-[140px]">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="font-bold text-foreground">{e.certifiedSkills}/{e.requiredSkills}</span>
                      <span className="text-[var(--mint)]">{pct}%</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-[var(--mint)]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              },
            },
            { header: 'Đang học', cell: (e) => e.inTraining },
            { header: 'Quá hạn', cell: (e) => (e.overdue > 0 ? <span className="font-bold text-destructive">{e.overdue} quá hạn</span> : '0') },
            { header: 'Trạng thái', cell: (e) => <StateBadge value={e.status} /> },
          ]}
        />
      </Panel>

      <Panel title="Tiến Độ Khóa Học Chi Nhánh (Branch Course Progress Overview)">
        <Loading show={progress.loading} />
        <DataTable
          rows={progress.data}
          rowKey={(p) => `${p.branchId}-${p.courseId}`}
          empty="No course progress records."
          columns={[
            { header: 'Khóa học', cell: (p) => <span className="font-medium">{p.courseTitle}</span> },
            { header: 'Đã gán', cell: (p) => p.assigned },
            { header: 'Đang học', cell: (p) => p.inProgress },
            { header: 'Đủ ĐK thi', cell: (p) => p.eligible },
            { header: 'Đã đạt', cell: (p) => p.passed },
            { header: 'Chứng chỉ hiệu lực', cell: (p) => <span className="font-mono font-bold text-[var(--mint)]">{p.certifiedValid}</span> },
            { header: 'Cần tái cấp', cell: (p) => (p.needsRecertification > 0 ? <span className="font-mono text-[var(--butter)]">{p.needsRecertification}</span> : '0') },
          ]}
        />
      </Panel>
    </div>
  )
}

// ------------------------------------------------------------------ Launches

export function BranchLaunchesPage() {
  const launchesLoader = useCallback(() => brewforgeApi.pilots.listBranchLaunchStatus(), [])
  const launches = useAsyncLoad(launchesLoader, [] as BranchLaunchStatusDto[])
  const action = useAction()

  return (
    <>
      <PageHeader
        title="Drink Launches & Branch Pilot Status"
        description="Track menu launches at your branch, confirm branch readiness (BR-45), and monitor live/suspended status."
      />
      <ErrorBox error={launches.error ?? action.error} />
      <SuccessBox message={action.message} />

      <Panel title="Branch Launch Status Registry">
        <Loading show={launches.loading} />
        <DataTable
          rows={launches.data}
          rowKey={(l) => l.id}
          empty="No launch items tracked."
          columns={[
            { header: 'Drink', cell: (l) => `${l.recipeCode} · ${l.recipeName}` },
            { header: 'Version', cell: (l) => (l.versionNo ? `v${l.versionNo}` : '—') },
            { header: 'Origin', cell: (l) => l.origin ?? '—' },
            { header: 'Launch Status', cell: (l) => <StateBadge value={l.status} /> },
            { header: 'Certified Baristas', cell: (l) => `${l.certifiedCount} / ${l.minCertifiedStaff}` },
            { header: 'Coverage Met', cell: (l) => (l.coverageMet ? <span className="text-green-700 font-semibold">MET</span> : <span className="text-destructive font-semibold">SHORTFALL ({l.shortfall})</span>) },
            { header: 'Live Since', cell: (l) => fmtDate(l.liveSince) },
            {
              header: 'Readiness Gate',
              cell: (l) =>
                l.branchConfirmedAt && l.status !== 'LIVE' && l.status !== 'SUSPENDED' ? (
                  <span className="text-xs font-semibold text-emerald-400">Confirmed · {fmtDate(l.branchConfirmedAt)}</span>
                ) : l.status === 'READY' || (l.status === 'PREPARING' && l.coverageMet) ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={action.busy}
                    onClick={() =>
                      void action.run(
                        () => brewforgeApi.pilots.confirmBranchReadiness(l.id),
                        `Confirmed branch readiness for ${l.recipeCode}.`,
                        () => launches.reload(),
                      )
                    }
                  >
                    Confirm Readiness
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">{l.status === 'LIVE' ? 'Live' : l.status === 'SUSPENDED' ? 'Suspended (Audit)' : '—'}</span>
                ),
            },
          ]}
        />
      </Panel>
    </>
  )
}

// ------------------------------------------------------------------ Sales & POS Import

export function BranchSalesPage() {
  const { user } = useAppSelector((s) => s.auth)
  const [page, setPage] = useState(1)
  const loader = useCallback(() => brewforgeApi.sales.list({ page, size: PAGE_SIZE }), [page])
  const sales = useAsyncLoad(loader, { items: [] as SalesRecordDto[], page: 1, size: PAGE_SIZE, total: 0 })

  const drinksLoader = useCallback(() => brewforgeApi.sales.sellableDrinks(), [])
  const drinks = useAsyncLoad(drinksLoader, [] as SellableDrinkDto[])

  const action = useAction()

  // Manual record form
  const [selectedRecipeId, setSelectedRecipeId] = useState('')
  const [tradingDate, setTradingDate] = useState(today())
  const [cupsSold, setCupsSold] = useState('')

  // Correction form
  const [editingSale, setEditingSale] = useState<SalesRecordDto | null>(null)
  const [correctionCount, setCorrectionCount] = useState('')

  // POS Import
  const [posFile, setPosFile] = useState<File | null>(null)
  const [importResult, setImportResult] = useState<PosImportResultDto | null>(null)

  const handleManualSale = () => {
    const callerBranchId = user?.numericBranchId ?? (user?.branchId ? Number(user.branchId) : 0)
    void action.run(
      () =>
        brewforgeApi.sales.create({
          branchId: callerBranchId,
          recipeId: Number(selectedRecipeId),
          tradingDate,
          cupsSold: Number(cupsSold),
        }),
      'Daily sales count recorded.',
      () => {
        sales.reload()
        setCupsSold('')
      },
    )
  }

  const handleCorrectSale = () => {
    if (!editingSale) return
    void action.run(
      () => brewforgeApi.sales.correct(editingSale.id, Number(correctionCount)),
      `Sales record #${editingSale.id} corrected.`,
      () => {
        sales.reload()
        setEditingSale(null)
      },
    )
  }

  const handleImportPos = () => {
    if (!posFile) return
    void action.run(
      () => brewforgeApi.sales.importPos(posFile),
      (res) => `POS Import complete! ${res.accepted} accepted, ${res.rejected} rejected, ${res.replaced} replaced.`,
      (res) => {
        setImportResult(res)
        setPosFile(null)
        sales.reload()
      },
    )
  }

  const salesTrendData = useMemo(() => {
    const byDate = new Map<string, number>()
    for (const s of sales.data.items) {
      byDate.set(s.tradingDate, (byDate.get(s.tradingDate) ?? 0) + s.cupsSold)
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, cups]) => ({ date: date.slice(5), cups }))
  }, [sales.data.items])

  const totalPageCups = useMemo(
    () => sales.data.items.reduce((acc, s) => acc + s.cupsSold, 0),
    [sales.data.items],
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Doanh Số Chi Nhánh & Nhập Liệu POS (Branch Sales & POS Import)"
        description="Theo dõi biểu đồ xu hướng ly bán hàng ngày, nhập dữ liệu bán lẻ hoặc đồng bộ hàng loạt từ hệ thống POS (CSV/XLSX)."
      />
      <ErrorBox error={action.error ?? sales.error ?? drinks.error} />
      <SuccessBox message={action.message} />

      {!sales.loading && salesTrendData.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <section className="dash-panel p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="kicker">DAILY SALES PULSE</p>
                <h3 className="mt-0.5 text-base font-bold text-foreground">Xu Hướng Sản Lượng Ly Bán Gần Đây</h3>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background/60 px-2.5 py-1 font-mono text-xs text-brand">
                <Coffee className="size-3.5" /> {totalPageCups.toLocaleString()} ly
              </span>
            </div>
            <div className="mt-4 h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesTrendData} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                  <defs>
                    <linearGradient id="branchSalesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--latte)" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="var(--latte)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--fg-rgb) / 0.08)" vertical={false} />
                  <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--popover)', border: '1px solid rgb(var(--brand-rgb) / 0.35)', borderRadius: '12px', fontSize: '12px', color: 'var(--foreground)' }} />
                  <Area type="monotone" dataKey="cups" name="Số ly bán" stroke="var(--latte)" strokeWidth={2.5} fill="url(#branchSalesGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid gap-4">
            <StatCard
              title="Món Đủ Điều Kiện Bán (BR-24)"
              value={`${drinks.data.filter((d) => d.coverageMet).length}/${drinks.data.length}`}
              description="Các món đã đạt đủ định biên nhân sự có chứng chỉ"
              icon={CheckCircle2}
              accent="success"
            />
            <StatCard
              title="Tổng Bản Ghi Bán Hàng"
              value={sales.data.total}
              description="Bao gồm dữ liệu nhập tay và đồng bộ POS tự động"
              icon={TrendingUp}
            />
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Record Daily Drink Sales (Manual)">
          <div className="space-y-3">
            <Field label="Sellable Drink (Coverage Met Required - BR-24)">
              <Select value={selectedRecipeId} onChange={(e) => setSelectedRecipeId(e.target.value)}>
                <option value="">— select drink —</option>
                {drinks.data.map((d) => (
                  <option key={d.recipeId} value={d.recipeId} disabled={!d.coverageMet}>
                    {d.recipeCode} · {d.name} {d.coverageMet ? '' : '(Coverage Not Met)'}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Trading Date">
                <TextInput type="date" value={tradingDate} onChange={(e) => setTradingDate(e.target.value)} />
              </Field>
              <Field label="Cups Sold">
                <TextInput type="number" value={cupsSold} onChange={(e) => setCupsSold(e.target.value)} placeholder="e.g. 142" />
              </Field>
            </div>
            <Button
              size="sm"
              disabled={action.busy || !selectedRecipeId || !cupsSold}
              onClick={handleManualSale}
            >
              Record Daily Sales
            </Button>
          </div>
        </Panel>

        <Panel title="Automated POS Import (CSV / XLSX)">
          <p className="text-xs text-muted-foreground mb-3">
            Expected headers: <code>branch_code, drink_code, trading_date, quantity</code> (Sample in <code>samples/pos-import-sample.csv</code>).
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input type="file" accept=".csv,.xlsx" onChange={(e) => setPosFile(e.target.files?.[0] ?? null)} className="text-xs" />
            <Button size="sm" disabled={action.busy || !posFile} onClick={handleImportPos}>
              Import File
            </Button>
          </div>

          {importResult && (
            <div className="mt-4 rounded border bg-muted/40 p-3 text-xs">
              <p className="font-semibold">Import Result: Job {importResult.jobId}</p>
              <p className="mt-1">
                Accepted: <strong>{importResult.accepted}</strong> · Rejected: <strong>{importResult.rejected}</strong> · Replaced: <strong>{importResult.replaced}</strong>
              </p>
              {importResult.errors.length > 0 && (
                <div className="mt-2 text-destructive">
                  <p className="font-semibold">Errors ({importResult.errors.length}):</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {importResult.errors.map((err, i) => (
                      <li key={i}>Row {err.row}: [{err.code}] {err.message}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Sales Journal">
        <Loading show={sales.loading} />
        <DataTable
          rows={sales.data.items}
          rowKey={(s) => s.id}
          columns={[
            { header: 'ID', cell: (s) => `#${s.id}` },
            { header: 'Date', cell: (s) => s.tradingDate },
            { header: 'Drink', cell: (s) => `${s.recipeCode} · ${s.recipeName}` },
            { header: 'Version', cell: (s) => (s.versionNo ? `v${s.versionNo}` : '—') },
            { header: 'Cups Sold', cell: (s) => <span className="font-bold">{s.cupsSold}</span> },
            { header: 'Source', cell: (s) => s.source },
            { header: 'Recorded', cell: (s) => fmtDate(s.recordedAt) },
            {
              header: 'Action',
              cell: (s) => (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditingSale(s)
                    setCorrectionCount(String(s.cupsSold))
                  }}
                >
                  Correct Count
                </Button>
              ),
            },
          ]}
        />
        <Pager page={page} size={PAGE_SIZE} total={sales.data.total} onPage={setPage} />
      </Panel>

      <Drawer
        open={editingSale !== null}
        title={editingSale ? `Sửa doanh số #${editingSale.id} · ${editingSale.recipeCode}` : ''}
        description={editingSale ? `Ngày bán ${editingSale.tradingDate}. Số cũ: ${editingSale.cupsSold} ly.` : undefined}
        onClose={() => setEditingSale(null)}
        footer={
          <>
            <Button size="sm" variant="outline" onClick={() => setEditingSale(null)}>Hủy</Button>
            <Button size="sm" disabled={action.busy} onClick={handleCorrectSale}>Lưu số đã sửa</Button>
          </>
        }
      >
        <Field label="Số ly bán đúng">
          <TextInput type="number" min={0} value={correctionCount} onChange={(e) => setCorrectionCount(e.target.value)} />
        </Field>
      </Drawer>
    </div>
  )
}

// ------------------------------------------------------------------ Quality

export function BranchQualityPage() {
  return (
    <>
      <PageHeader
        title="Branch Quality & Audits"
        description="Inspect branch quality audit results and manage corrective action follow-ups."
      />
      <BranchAuditsPage embedded />
      <CorrectiveActionsPage embedded />
    </>
  )
}
