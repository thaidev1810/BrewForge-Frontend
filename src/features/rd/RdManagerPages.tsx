import { EditSurface } from '@/components/common/Drawer'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  Coffee,
  Flame,
  Gauge,
  Store,
  TrendingUp,
  Users,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PageHeader } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { StatCard } from '@/components/common/StatCard'
import { Button } from '@/components/ui/button'
import {
  DataTable,
  ErrorBox,
  Field,
  JsonView,
  Loading,
  Select,
  StateBadge,
  SuccessBox,
  TextArea,
  TextInput,
  Toolbar,
  addDays,
  fmtDate,
  today,
  useAction,
} from '@/components/common/Kit'
import { useAsyncLoad } from '@/hooks/useAsyncLoad'
import { brewforgeApi } from '@/services/brewforgeApi'
import { useLang } from '@/i18n/LanguageContext'
import { AuditLogPanel } from '@/features/admin/AdminPages'
import type {
  BranchDto,
  BranchLaunchStatusDto,
  CriterionType,
  ImpactAnalysisDto,
  ImpactEntityType,
  LaunchDecisionType,
  PilotCriterion,
  PilotDto,
  PilotEvaluation,
  PilotReadinessDto,
  RecipeDto,
  SalesAggregateDto,
  SalesGrouping,
  VersionTraceDto,
} from '@/types/backend'

function useLookups() {
  const loader = useCallback(async () => {
    const [b, r] = await Promise.all([brewforgeApi.branches.list({ page: 1, size: 100 }), brewforgeApi.recipes.list({ page: 1, size: 100 })])
    return { branches: b.items, recipes: r.items }
  }, [])
  return useAsyncLoad(loader, { branches: [] as BranchDto[], recipes: [] as RecipeDto[] })
}

// ------------------------------------------------------------------ pilots

const emptyPilot = {
  recipeVersionId: '',
  name: '',
  startDate: addDays(1),
  endDate: addDays(29),
  minCertifiedStaff: 2,
  branchIds: [] as number[],
  criteria: [{ type: 'ABSOLUTE' as CriterionType, cupsPerDayPerBranch: 20 }] as PilotCriterion[],
}

export function PilotsPage() {
  const { t } = useLang()
  const lookups = useLookups()
  const [stateFilter, setStateFilter] = useState('')
  const loader = useCallback(async () => (await brewforgeApi.pilots.list({ page: 1, size: 100, state: stateFilter || undefined })).items, [stateFilter])
  const pilots = useAsyncLoad<PilotDto[]>(loader, [])
  const launchesLoader = useCallback(() => brewforgeApi.pilots.listBranchLaunchStatus(), [])
  const launches = useAsyncLoad<BranchLaunchStatusDto[]>(launchesLoader, [])
  const action = useAction()
  const [form, setForm] = useState(emptyPilot)
  const [editing, setEditing] = useState<PilotDto | null>(null)
  const [selected, setSelected] = useState<PilotDto | null>(null)
  const [readiness, setReadiness] = useState<PilotReadinessDto | null>(null)
  const [evaluation, setEvaluation] = useState<PilotEvaluation | null>(null)
  const [decision, setDecision] = useState<{ type: LaunchDecisionType; note: string }>({ type: 'ROLLOUT', note: '' })

  const releasedRecipes = lookups.data.recipes.filter((r) => r.releasedVersionId)
  const branchCode = (id: number) => lookups.data.branches.find((b) => b.id === id)?.branchCode ?? `#${id}`

  const select = async (p: PilotDto) => {
    setSelected(p)
    setEvaluation(null)
    setReadiness(null)
    try {
      setReadiness(await brewforgeApi.pilots.readiness(p.id))
    } catch {
      /* shown on demand */
    }
  }

  const afterChange = (p: PilotDto) => {
    pilots.reload()
    launches.reload()
    void select(p)
  }

  const body = () => ({ ...form, recipeVersionId: Number(form.recipeVersionId) })

  const setCriterion = (i: number, patch: Partial<PilotCriterion>) =>
    setForm({ ...form, criteria: form.criteria.map((c, idx) => (idx === i ? { ...c, ...patch } : c)) })

  return (
    <>
      <PageHeader
        title={t('Thử nghiệm & Mở bán chi nhánh', 'Pilots & Launches')}
        description={t(
          'Lập kế hoạch pilot, kiểm tra độ phủ chứng chỉ & xác nhận chi nhánh (G-13), mở bán (Go Live), đánh giá doanh số và quyết định ROLLOUT/REVISE/DISCONTINUE.',
          'Plan a pilot, check readiness (certified staff coverage & branch confirmation), go live, evaluate sales, decide ROLLOUT/REVISE/DISCONTINUE, and manage branch launches.',
        )}
      />
      <ErrorBox error={action.error ?? pilots.error ?? lookups.error} />
      <SuccessBox message={action.message} />

      <EditSurface editing={Boolean(editing)} editTitle={`Edit pilot #${editing?.id ?? ""} (DRAFT only)`} createTitle={'Plan a pilot'} onClose={() => { setEditing(null); setForm(emptyPilot) }}>
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Released recipe version">
            <Select value={form.recipeVersionId} onChange={(e) => setForm({ ...form, recipeVersionId: e.target.value })}>
              <option value="">—</option>
              {releasedRecipes.map((r) => <option key={r.id} value={r.releasedVersionId ?? ''}>{r.recipeCode} · {r.name} · v{r.releasedVersionNo} (#{r.releasedVersionId})</option>)}
            </Select>
          </Field>
          <Field label="Name"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Min certified staff per branch"><TextInput type="number" value={form.minCertifiedStaff} onChange={(e) => setForm({ ...form, minCertifiedStaff: Number(e.target.value) })} /></Field>
          <Field label="Start date"><TextInput type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
          <Field label="End date"><TextInput type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field>
          <Field label="Pilot branches">
            <div className="flex flex-wrap gap-3 pt-2">
              {lookups.data.branches.map((b) => (
                <label key={b.id} className="flex items-center gap-1 text-sm">
                  <input type="checkbox" checked={form.branchIds.includes(b.id)} onChange={(e) => setForm({ ...form, branchIds: e.target.checked ? [...form.branchIds, b.id] : form.branchIds.filter((x) => x !== b.id) })} />
                  {b.branchCode}
                </label>
              ))}
            </div>
          </Field>
        </div>
        <div className="mt-3 space-y-2">
          <p className="text-xs font-medium">Success criteria</p>
          {form.criteria.map((c, i) => (
            <div key={i} className="grid gap-2 md:grid-cols-6">
              <Select value={c.type} onChange={(e) => setCriterion(i, { type: e.target.value as CriterionType })}>
                <option>ABSOLUTE</option><option>RELATIVE</option><option>RETENTION</option>
              </Select>
              {c.type === 'ABSOLUTE' && <TextInput type="number" placeholder="cups/day/branch" value={c.cupsPerDayPerBranch ?? ''} onChange={(e) => setCriterion(i, { cupsPerDayPerBranch: Number(e.target.value) })} />}
              {c.type === 'RELATIVE' && (
                <>
                  <Select value={c.controlRecipeId ?? ''} onChange={(e) => setCriterion(i, { controlRecipeId: Number(e.target.value) })}>
                    <option value="">control recipe…</option>
                    {lookups.data.recipes.map((r) => <option key={r.id} value={r.id}>{r.recipeCode}</option>)}
                  </Select>
                  <TextInput type="number" placeholder="min % of control" value={c.minPercentOfControl ?? ''} onChange={(e) => setCriterion(i, { minPercentOfControl: Number(e.target.value) })} />
                </>
              )}
              {c.type === 'RETENTION' && <TextInput type="number" placeholder="max drop % 2nd half" value={c.maxDropSecondHalfPct ?? ''} onChange={(e) => setCriterion(i, { maxDropSecondHalfPct: Number(e.target.value) })} />}
              <Button size="sm" variant="outline" onClick={() => setForm({ ...form, criteria: form.criteria.filter((_, idx) => idx !== i) })}>Remove</Button>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={() => setForm({ ...form, criteria: [...form.criteria, { type: 'RETENTION', maxDropSecondHalfPct: 30 }] })}>+ Criterion</Button>
        </div>
        <div className="mt-3 flex gap-2">
          <Button size="sm" disabled={action.busy} onClick={() => void action.run(() => (editing ? brewforgeApi.pilots.update(editing.id, body()) : brewforgeApi.pilots.create(body())), (p) => `Pilot #${p.id} saved.`, (p) => { setEditing(null); setForm(emptyPilot); afterChange(p) })}>
            {editing ? 'Save pilot' : 'Create pilot'}
          </Button>
          {editing && <Button size="sm" variant="outline" onClick={() => { setEditing(null); setForm(emptyPilot) }}>Cancel</Button>}
        </div>
      </EditSurface>

      <Panel title="Pilots">
        <Toolbar>
          <Field label="State">
            <Select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
              <option value="">All</option><option>DRAFT</option><option>RUNNING</option><option>ENDED</option><option>CANCELLED</option>
            </Select>
          </Field>
        </Toolbar>
        <Loading show={pilots.loading} />
        <DataTable
          rows={pilots.data}
          rowKey={(p) => p.id}
          selectedKey={selected?.id}
          onRowClick={(p) => void select(p)}
          columns={[
            { header: 'ID', cell: (p) => p.id },
            { header: 'Name', cell: (p) => p.name },
            { header: 'Recipe', cell: (p) => `${p.recipeCode} v${p.versionNo}` },
            { header: 'Period', cell: (p) => `${p.startDate} → ${p.endDate}` },
            { header: 'Branches', cell: (p) => p.branches.map((b) => `${b.branchCode}:${b.readinessState}`).join(', ') },
            { header: 'State', cell: (p) => <StateBadge value={p.state} /> },
            { header: 'Decision', cell: (p) => p.decision?.decision ?? '—' },
          ]}
        />
      </Panel>

      {selected && (
        <Panel title={`Pilot #${selected.id} · ${selected.name}`} description={`${selected.recipeCode} v${selected.versionNo} · min certified staff ${selected.minCertifiedStaff}`}>
          <div className="mb-3 flex flex-wrap gap-2">
            {selected.state === 'DRAFT' && (
              <>
                <Button size="sm" variant="outline" onClick={() => { setEditing(selected); setForm({ recipeVersionId: String(selected.recipeVersionId), name: selected.name, startDate: selected.startDate, endDate: selected.endDate, minCertifiedStaff: selected.minCertifiedStaff, branchIds: selected.branches.map((b) => b.branchId), criteria: selected.criteria }) }}>Edit</Button>
                <Button size="sm" disabled={action.busy} onClick={() => void action.run(() => brewforgeApi.pilots.start(selected.id), 'Pilot started.', afterChange)}>Start pilot</Button>
              </>
            )}
            {(selected.state === 'DRAFT' || selected.state === 'RUNNING') && (
              <Button size="sm" variant="outline" disabled={action.busy} onClick={() => void action.run(() => brewforgeApi.pilots.cancel(selected.id), 'Pilot cancelled.', afterChange)}>Cancel pilot</Button>
            )}
            <Button size="sm" variant="outline" disabled={action.busy} onClick={() => void action.run(() => brewforgeApi.pilots.readiness(selected.id), 'Readiness refreshed.', setReadiness)}>Refresh readiness</Button>
            <Button size="sm" variant="outline" disabled={action.busy} onClick={() => void action.run(() => brewforgeApi.pilots.evaluation(selected.id), 'Evaluation computed.', setEvaluation)}>Evaluate sales</Button>
          </div>

          {readiness && (
            <DataTable
              rows={readiness.branches}
              rowKey={(b) => b.branchId}
              columns={[
                { header: 'Branch', cell: (b) => b.branchCode ?? b.branchId },
                { header: 'Readiness', cell: (b) => <StateBadge value={b.readinessState} /> },
                { header: 'Certified', cell: (b) => `${b.certifiedCount}/${b.minCertifiedStaff}` },
                { header: 'Coverage', cell: (b) => (b.coverageMet ? 'met' : 'not met') },
                { header: 'Launch', cell: (b) => <StateBadge value={b.launchStatus} /> },
                { header: 'Live since', cell: (b) => fmtDate(b.wentLiveAt) },
                {
                  header: '',
                  cell: (b) =>
                    b.readinessState !== 'LIVE' && b.launchStatus !== 'LIVE' ? (
                      <Button size="sm" disabled={action.busy} onClick={() => void action.run(() => brewforgeApi.pilots.goLive(selected.id, b.branchId), `${b.branchCode} is live.`, afterChange)}>Go live</Button>
                    ) : null,
                },
              ]}
            />
          )}

          {evaluation && (
            <div className="mt-4 space-y-2">
              <p className="text-sm">
                Overall: <StateBadge value={evaluation.overall} /> · {evaluation.from} → {evaluation.to} · coverage {evaluation.coverageComplete ? 'complete' : 'incomplete'}
              </p>
              <DataTable
                rows={evaluation.criteria}
                rowKey={(c) => c.type}
                columns={[
                  { header: 'Criterion', cell: (c) => c.type },
                  { header: 'Target', cell: (c) => c.target },
                  { header: 'Actual', cell: (c) => c.actual ?? '—' },
                  { header: 'Verdict', cell: (c) => <StateBadge value={c.verdict} /> },
                ]}
              />
              <DataTable
                rows={evaluation.byBranch}
                rowKey={(b) => b.branchId}
                columns={[
                  { header: 'Branch', cell: (b) => branchCode(b.branchId) },
                  { header: 'Days', cell: (b) => `${b.tradingDays}/${b.expectedDays}` },
                  { header: 'Cups', cell: (b) => b.cupsTotal },
                  { header: 'Cups/day', cell: (b) => b.cupsPerDay },
                  { header: 'Verdict', cell: (b) => <StateBadge value={b.verdict} /> },
                ]}
              />
              <DataTable
                rows={evaluation.byWeek}
                rowKey={(w) => w.week}
                columns={[
                  { header: 'Week', cell: (w) => w.week },
                  { header: 'Range', cell: (w) => `${w.from} → ${w.to}` },
                  { header: 'Cups', cell: (w) => w.cups },
                ]}
              />
            </div>
          )}

          {(selected.state === 'ENDED' || selected.state === 'RUNNING') && !selected.decision && (
            <div className="mt-4 grid gap-2 md:grid-cols-4">
              <Field label="Decision">
                <Select value={decision.type} onChange={(e) => setDecision({ ...decision, type: e.target.value as LaunchDecisionType })}>
                  <option>ROLLOUT</option><option>REVISE</option><option>DISCONTINUE</option>
                </Select>
              </Field>
              <Field label="Note" className="md:col-span-2"><TextInput value={decision.note} onChange={(e) => setDecision({ ...decision, note: e.target.value })} /></Field>
              <div className="flex items-end">
                <Button size="sm" disabled={action.busy} onClick={() => void action.run(() => brewforgeApi.pilots.decide(selected.id, decision.type, decision.note), `Decision ${decision.type} recorded.`, afterChange)}>Record decision</Button>
              </div>
            </div>
          )}
          {selected.decision && (
            <div className="mt-4">
              <p className="text-sm">Decision: <strong>{selected.decision.decision}</strong> at {fmtDate(selected.decision.decidedAt)} by #{selected.decision.decidedBy}</p>
              <JsonView value={selected.decision.evaluated} />
            </div>
          )}
        </Panel>
      )}

      <Panel title="Branch launch status" description="Rollout branches are PREPARING until enough staff are certified; withdraw a live drink here.">
        <ErrorBox error={launches.error} />
        <DataTable
          rows={launches.data}
          rowKey={(l) => l.id}
          columns={[
            { header: 'Branch', cell: (l) => l.branchCode },
            { header: 'Recipe', cell: (l) => `${l.recipeCode} ${l.versionNo ? `v${l.versionNo}` : ''}` },
            { header: 'Origin', cell: (l) => l.origin ?? '—' },
            { header: 'Status', cell: (l) => <StateBadge value={l.status} /> },
            { header: 'Certified', cell: (l) => `${l.certifiedCount}/${l.minCertifiedStaff}${l.shortfall > 0 ? ` (short ${l.shortfall})` : ''}` },
            { header: 'Live since', cell: (l) => fmtDate(l.liveSince) },
            {
              header: '',
              cell: (l) =>
                l.status === 'LIVE' ? (
                  <Button size="sm" variant="outline" disabled={action.busy} onClick={() => void action.run(() => brewforgeApi.pilots.withdrawBranchLaunch(l.id), `Withdrawn at ${l.branchCode}.`, launches.reload)}>Withdraw</Button>
                ) : null,
            },
          ]}
        />
      </Panel>
    </>
  )
}

// ------------------------------------------------------------------ impact analysis

export function ImpactAnalysisPage() {
  const action = useAction()
  const [entityType, setEntityType] = useState<ImpactEntityType>('Ingredient')
  const [entityId, setEntityId] = useState('')
  const [runId, setRunId] = useState('')
  const [result, setResult] = useState<ImpactAnalysisDto | null>(null)
  const optionsLoader = useCallback(async () => {
    const [i, e] = await Promise.all([brewforgeApi.ingredients.list({ page: 1, size: 100 }), brewforgeApi.equipment.list({ page: 1, size: 100 })])
    return { ingredients: i.items, equipment: e.items }
  }, [])
  const options = useAsyncLoad(optionsLoader, { ingredients: [] as Awaited<ReturnType<typeof brewforgeApi.ingredients.list>>['items'], equipment: [] as Awaited<ReturnType<typeof brewforgeApi.equipment.list>>['items'] })

  return (
    <>
      <PageHeader title="Impact Analysis" description="What-if a master-data item or recipe version changes. Commit marks courses OUT_OF_DATE and certificates NEEDS_RECERT." />
      <ErrorBox error={action.error ?? options.error} />
      <SuccessBox message={action.message} />
      <Panel title="Run analysis">
        <Toolbar>
          <Field label="Entity type">
            <Select value={entityType} onChange={(e) => { setEntityType(e.target.value as ImpactEntityType); setEntityId('') }}>
              <option>Ingredient</option><option>StandardEquipment</option><option>RecipeVersion</option>
            </Select>
          </Field>
          <Field label="Entity">
            {entityType === 'Ingredient' ? (
              <Select value={entityId} onChange={(e) => setEntityId(e.target.value)}>
                <option value="">—</option>
                {options.data.ingredients.map((i) => <option key={i.id} value={i.id}>{i.ingredientCode} · {i.name}</option>)}
              </Select>
            ) : entityType === 'StandardEquipment' ? (
              <Select value={entityId} onChange={(e) => setEntityId(e.target.value)}>
                <option value="">—</option>
                {options.data.equipment.map((i) => <option key={i.id} value={i.id}>{i.equipmentCode} · {i.equipmentClass}</option>)}
              </Select>
            ) : (
              <TextInput placeholder="recipe version id" value={entityId} onChange={(e) => setEntityId(e.target.value)} />
            )}
          </Field>
          <Button size="sm" disabled={action.busy || !entityId} onClick={() => void action.run(() => brewforgeApi.impact.analyze(entityType, Number(entityId)), (r) => `Run ${r.runId} computed.`, (r) => { setResult(r); setRunId(r.runId) })}>Analyze (what-if)</Button>
        </Toolbar>
        <Toolbar>
          <Field label="Existing run ID"><TextInput value={runId} onChange={(e) => setRunId(e.target.value)} /></Field>
          <Button size="sm" variant="outline" disabled={!runId} onClick={() => void action.run(() => brewforgeApi.impact.get(runId), 'Run loaded.', setResult)}>Load run</Button>
        </Toolbar>
      </Panel>
      {result && (
        <Panel
          title={`Run ${result.runId}`}
          description={`${result.trigger.entityType} #${result.trigger.entityId} · ${result.committed ? 'COMMITTED' : 'what-if only'}`}
          action={!result.committed && <Button size="sm" disabled={action.busy} onClick={() => void action.run(() => brewforgeApi.impact.commit(result.runId), 'Impact committed.', setResult)}>Commit impact</Button>}
        >
          {result.warning && <p className="mb-3 text-sm text-amber-800">[{result.warning.code}] {result.warning.message}</p>}
          <p className="mb-2 text-sm">Affected recipe versions: {result.affected.recipeVersions.join(', ') || 'none'}</p>
          <h3 className="mt-3 text-sm font-semibold">Courses</h3>
          <DataTable rows={result.affected.courses} rowKey={(c) => c.id} columns={[{ header: 'Course', cell: (c) => `#${c.id} ${c.title ?? ''}` }, { header: 'Impact', cell: (c) => c.impact }, { header: 'State', cell: (c) => <StateBadge value={c.state} /> }]} />
          <h3 className="mt-3 text-sm font-semibold">Certificates</h3>
          <DataTable rows={result.affected.certificates} rowKey={(c) => c.id} columns={[{ header: 'Cert', cell: (c) => `#${c.id}` }, { header: 'Holder', cell: (c) => c.fullName ?? c.userId }, { header: 'Impact', cell: (c) => c.impact }, { header: 'Status', cell: (c) => <StateBadge value={c.status} /> }]} />
          <h3 className="mt-3 text-sm font-semibold">Live branches</h3>
          <DataTable rows={result.affected.liveBranches} rowKey={(b) => `${b.branchId}-${b.recipeId}`} columns={[{ header: 'Branch', cell: (b) => b.branchCode ?? b.branchId }, { header: 'Recipe', cell: (b) => b.recipeId }, { header: 'Version', cell: (b) => b.recipeVersionId ?? '—' }, { header: 'Impact', cell: (b) => b.impact }]} />
        </Panel>
      )}
    </>
  )
}

// ------------------------------------------------------------------ sales & analytics (RD manager + training manager)

const CHART_PALETTE = ['var(--latte)', 'var(--brick)', 'var(--mint)', 'var(--butter)', 'var(--sky)', 'var(--coral)', 'var(--gold)', '#8ab89c']

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--popover)',
  border: '1px solid rgb(var(--brand-rgb) / 0.35)',
  borderRadius: '12px',
  fontSize: '12px',
  color: 'var(--foreground)',
}

export function SalesAggregatePanel() {
  const lookups = useLookups()
  const action = useAction()
  const [params, setParams] = useState({ recipeId: '', groupBy: 'BRANCH' as SalesGrouping, branchId: '', from: addDays(-60), to: today(), controlRecipeId: '' })
  const [result, setResult] = useState<SalesAggregateDto | null>(null)
  const [autoLoaded, setAutoLoaded] = useState(false)

  // Auto-select first released recipe & load chart immediately so page is never blank!
  useEffect(() => {
    if (!autoLoaded && lookups.data.recipes.length > 0 && !params.recipeId) {
      const first = lookups.data.recipes.find((r) => r.releasedVersionId != null) ?? lookups.data.recipes[0]
      if (first) {
        const nextId = String(first.id)
        setParams((p) => ({ ...p, recipeId: nextId }))
        setAutoLoaded(true)
        void brewforgeApi.sales
          .aggregate({
            recipeId: first.id,
            groupBy: 'BRANCH',
            from: addDays(-60),
            to: today(),
          })
          .then(setResult)
          .catch(() => {
            // silent fallback if no sales yet
          })
      }
    }
  }, [autoLoaded, lookups.data.recipes, params.recipeId])

  const chartData = useMemo(
    () =>
      (result?.groups ?? []).map((g, i) => ({
        name: g.branchCode ?? g.key,
        cups: g.cups,
        cupsPerDay: Number(g.cupsPerDay) || 0,
        color: CHART_PALETTE[i % CHART_PALETTE.length],
      })),
    [result],
  )

  return (
    <Panel
      title="Phân Tích Sản Lượng Bán Hàng (Sales Aggregate & Trend)"
      description="Biểu đồ trực quan sản lượng ly bán theo chi nhánh, ngày hoặc tuần kèm so sánh công thức đối chứng."
    >
      <ErrorBox error={action.error ?? lookups.error} />
      <Toolbar>
        <Field label="Công thức (Recipe)">
          <Select value={params.recipeId} onChange={(e) => setParams({ ...params, recipeId: e.target.value })}>
            <option value="">— chọn món —</option>
            {lookups.data.recipes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.recipeCode} · {r.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Nhóm theo">
          <Select value={params.groupBy} onChange={(e) => setParams({ ...params, groupBy: e.target.value as SalesGrouping })}>
            <option value="BRANCH">Chi nhánh (BRANCH)</option>
            <option value="DAY">Theo ngày (DAY)</option>
            <option value="WEEK">Theo tuần (WEEK)</option>
          </Select>
        </Field>
        <Field label="Chi nhánh">
          <Select value={params.branchId} onChange={(e) => setParams({ ...params, branchId: e.target.value })}>
            <option value="">Tất cả</option>
            {lookups.data.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.branchCode}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Từ ngày">
          <TextInput type="date" value={params.from} onChange={(e) => setParams({ ...params, from: e.target.value })} />
        </Field>
        <Field label="Đến ngày">
          <TextInput type="date" value={params.to} onChange={(e) => setParams({ ...params, to: e.target.value })} />
        </Field>
        <Field label="Món đối chứng (Control)">
          <Select value={params.controlRecipeId} onChange={(e) => setParams({ ...params, controlRecipeId: e.target.value })}>
            <option value="">— không —</option>
            {lookups.data.recipes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.recipeCode}
              </option>
            ))}
          </Select>
        </Field>
        <Button
          size="sm"
          disabled={action.busy || !params.recipeId}
          onClick={() =>
            void action.run(
              () =>
                brewforgeApi.sales.aggregate({
                  recipeId: Number(params.recipeId),
                  groupBy: params.groupBy,
                  branchId: params.branchId ? Number(params.branchId) : undefined,
                  from: params.from || undefined,
                  to: params.to || undefined,
                  controlRecipeId: params.controlRecipeId ? Number(params.controlRecipeId) : undefined,
                }),
              undefined,
              setResult,
            )
          }
        >
          Phân tích biểu đồ
        </Button>
      </Toolbar>

      {result && (
        <div className="mt-4 space-y-5">
          {/* KPI Strip for selected recipe */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-brand/30 bg-brand/10 p-4">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-brand">MÓN ĐANG PHÂN TÍCH</p>
              <p className="mt-1.5 text-xl font-bold text-foreground">{result.recipeCode}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{result.tradingDays} ngày giao dịch có phát sinh</p>
            </div>
            <div className="rounded-2xl border border-border bg-background/60 p-4">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">TỔNG SẢN LƯỢNG</p>
              <p className="mt-1.5 text-2xl font-bold text-foreground tabular-nums">{result.totalCups.toLocaleString()} <span className="text-xs font-normal text-muted-foreground">ly</span></p>
              <p className="mt-0.5 text-xs text-muted-foreground">Tổng lượng bán trong kỳ lọc</p>
            </div>
            <div className="rounded-2xl border border-border bg-background/60 p-4">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">TỐC ĐỘ BÁN / NGÀY</p>
              <p className="mt-1.5 text-2xl font-bold text-[var(--mint)] tabular-nums">{result.cupsPerDay} <span className="text-xs font-normal text-muted-foreground">ly/ngày</span></p>
              <p className="mt-0.5 text-xs text-muted-foreground">Trung bình toàn bộ điểm bán</p>
            </div>
            <div className="rounded-2xl border border-border bg-background/60 p-4">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">SO VỚI MÓN ĐỐI CHỨNG</p>
              <p className="mt-1.5 text-2xl font-bold text-brand tabular-nums">
                {result.controlRecipeCode ? `${result.percentOfControl ?? '—'}%` : 'Độc lập'}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {result.controlRecipeCode ? `${result.controlRecipeCode}: ${result.controlCups} ly` : 'Chưa chọn món đối chứng'}
              </p>
            </div>
          </div>

          {/* Chart Visualization */}
          {chartData.length > 0 && (
            <div className="rounded-2xl border border-border bg-background/50 p-4">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">
                  Biểu đồ sản lượng theo {params.groupBy === 'BRANCH' ? 'Chi nhánh' : params.groupBy === 'DAY' ? 'Ngày' : 'Tuần'}
                </span>
                <span className="font-mono text-muted-foreground">Tổng {chartData.length} nhóm dữ liệu</span>
              </div>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {params.groupBy === 'DAY' || params.groupBy === 'WEEK' ? (
                    <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--latte)" stopOpacity={0.5} />
                          <stop offset="95%" stopColor="var(--latte)" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--fg-rgb) / 0.08)" vertical={false} />
                      <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Area type="monotone" dataKey="cups" name="Số ly bán" stroke="var(--latte)" strokeWidth={2.5} fill="url(#salesAreaGrad)" />
                    </AreaChart>
                  ) : (
                    <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }} barGap={8}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--fg-rgb) / 0.08)" vertical={false} />
                      <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip cursor={{ fill: 'rgb(var(--fg-rgb) / 0.04)' }} contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="cups" name="Tổng ly bán" radius={[8, 8, 2, 2]} maxBarSize={48}>
                        {chartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <DataTable
            rows={result.groups}
            rowKey={(g) => g.key}
            columns={[
              { header: 'Nhóm / Chi nhánh', cell: (g) => <span className="font-semibold">{g.branchCode ?? g.key}</span> },
              { header: 'Khoảng thời gian', cell: (g) => <span className="font-mono text-xs text-muted-foreground">{g.from} → {g.to}</span> },
              { header: 'Tổng ly bán', cell: (g) => <span className="font-mono font-bold text-brand">{g.cups.toLocaleString()}</span> },
              { header: 'Số ngày', cell: (g) => g.tradingDays },
              { header: 'Ly / ngày', cell: (g) => <span className="font-mono font-semibold text-[var(--mint)]">{g.cupsPerDay}</span> },
              { header: 'Tăng trưởng %', cell: (g) => g.changePct != null ? `${g.changePct}%` : '—' },
              { header: '% đối chứng', cell: (g) => g.percentOfControl != null ? `${g.percentOfControl}%` : '—' },
            ]}
          />
        </div>
      )}
    </Panel>
  )
}

export function BranchPerformancePanel() {
  const [range, setRange] = useState({ from: addDays(-30), to: today() })
  const loader = useCallback(() => brewforgeApi.dashboards.branchPerformance({ from: range.from || undefined, to: range.to || undefined }), [range])
  const perf = useAsyncLoad(loader, { from: '', to: '', rows: [] })

  const summary = useMemo(() => {
    const rows = perf.data.rows
    const totalCups = rows.reduce((acc, r) => acc + (r.cupsTotal || 0), 0)
    const avgCupsPerDay = rows.length > 0 ? Math.round((rows.reduce((acc, r) => acc + (Number(r.cupsPerDay) || 0), 0) / rows.length) * 10) / 10 : 0
    const liveCount = rows.filter((r) => r.status === 'LIVE').length
    const coverageMetCount = rows.filter((r) => r.certifiedCount >= r.minCertifiedStaff).length
    const topDrink = [...rows].sort((a, b) => b.cupsTotal - a.cupsTotal)[0]

    // Group by recipe for horizontal leaderboard chart
    const byRecipeMap = new Map<string, { recipe: string; cups: number; cupsPerDay: number }>()
    const byBranchMap = new Map<string, { branch: string; cups: number; drinks: number }>()

    for (const r of rows) {
      const recKey = r.recipeCode ?? `#${r.recipeId}`
      const curR = byRecipeMap.get(recKey) ?? { recipe: recKey, cups: 0, cupsPerDay: 0 }
      curR.cups += r.cupsTotal || 0
      curR.cupsPerDay = Math.round((curR.cupsPerDay + (Number(r.cupsPerDay) || 0)) * 10) / 10
      byRecipeMap.set(recKey, curR)

      const brKey = r.branchCode ?? `B#${r.branchId}`
      const curB = byBranchMap.get(brKey) ?? { branch: brKey, cups: 0, drinks: 0 }
      curB.cups += r.cupsTotal || 0
      curB.drinks += 1
      byBranchMap.set(brKey, curB)
    }

    const recipeRanking = Array.from(byRecipeMap.values())
      .sort((a, b) => b.cups - a.cups)
      .slice(0, 10)
    const branchDistribution = Array.from(byBranchMap.values()).sort((a, b) => b.cups - a.cups)
    const maxCups = Math.max(...rows.map((r) => r.cupsTotal || 0), 1)

    return {
      totalCups,
      avgCupsPerDay,
      liveCount,
      coverageMetCount,
      topDrink,
      recipeRanking,
      branchDistribution,
      maxCups,
    }
  }, [perf.data.rows])

  return (
    <div className="space-y-6">
      {/* Executive KPI Summary Row */}
      {!perf.loading && perf.data.rows.length > 0 && (
        <div className="stat-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Tổng Ly Bán Trong Kỳ"
            value={summary.totalCups}
            description={`Ghi nhận trên ${perf.data.rows.length} dòng sản phẩm đang theo dõi`}
            icon={Coffee}
            trend={`${summary.avgCupsPerDay} ly/ngày TB`}
            accent="default"
          />
          <StatCard
            title="Món Bán Chạy Nhất"
            value={summary.topDrink?.recipeCode ?? '—'}
            description={summary.topDrink ? `${summary.topDrink.cupsTotal.toLocaleString()} ly · ${summary.topDrink.cupsPerDay} ly/ngày (${summary.topDrink.branchCode ?? 'Branch'})` : 'Chưa có dữ liệu'}
            icon={Flame}
            trend="Top Seller"
            accent="success"
          />
          <StatCard
            title="Độ Phủ Nhân Sự Đạt Chuẩn"
            value={`${Math.round((summary.coverageMetCount / Math.max(perf.data.rows.length, 1)) * 100)}%`}
            description={`${summary.coverageMetCount}/${perf.data.rows.length} món đạt đủ định biên Barista có chứng chỉ`}
            icon={Award}
            trend="BR-24 Met"
            accent="success"
          />
          <StatCard
            title="Điểm Bán Đang LIVE"
            value={summary.liveCount}
            description={`Phân bổ trên ${summary.branchDistribution.length} chi nhánh đang hoạt động`}
            icon={Store}
            trend="Live Menu"
            accent="default"
          />
        </div>
      )}

      {/* Dual Visual Analytics Charts: Top Drinks BarChart + Branch Share Donut */}
      {!perf.loading && summary.recipeRanking.length > 0 && (
        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <section className="dash-panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="kicker">PRODUCT LEADERBOARD</p>
                <h3 className="mt-0.5 text-base font-bold text-foreground">
                  Xếp Hạng Sản Lượng Bán Theo Công Thức (Top Drinks)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Tổng số ly bán tích lũy của từng công thức trong khoảng {range.from} → {range.to}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background/60 px-2.5 py-1 font-mono text-[11px] text-brand">
                <BarChart3 className="size-3.5" /> {summary.recipeRanking.length} công thức
              </span>
            </div>

            <div className="mt-5 h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.recipeRanking} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--fg-rgb) / 0.08)" vertical={false} />
                  <XAxis dataKey="recipe" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: 'rgb(var(--fg-rgb) / 0.04)' }} contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="cups" name="Tổng ly bán" radius={[8, 8, 2, 2]} maxBarSize={42}>
                    {summary.recipeRanking.map((_, idx) => (
                      <Cell key={idx} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="dash-panel flex flex-col justify-between p-6">
            <div>
              <p className="kicker">BRANCH CONTRIBUTION</p>
              <h3 className="mt-0.5 text-base font-bold text-foreground">
                Tỷ Trọng Sản Lượng Theo Chi Nhánh
              </h3>
              <p className="text-xs text-muted-foreground">
                So sánh đóng góp tổng số ly bán và số món LIVE giữa các điểm bán
              </p>
            </div>

            <div className="mt-4 grid items-center gap-4 sm:grid-cols-[160px_1fr]">
              <div className="h-[180px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.branchDistribution}
                      dataKey="cups"
                      nameKey="branch"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {summary.branchDistribution.map((_, idx) => (
                        <Cell key={idx} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5">
                {summary.branchDistribution.map((b, idx) => {
                  const share = Math.round((b.cups / Math.max(summary.totalCups, 1)) * 100)
                  return (
                    <div key={b.branch} className="rounded-xl border border-border bg-background/50 p-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 font-semibold text-foreground">
                          <span
                            className="inline-block size-2.5 rounded-full"
                            style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }}
                          />
                          {b.branch}
                        </span>
                        <span className="font-mono font-bold text-brand">{share}%</span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                        {b.cups.toLocaleString()} ly · {b.drinks} món LIVE
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Detailed Branch Performance Table with Inline Progress Bars */}
      <Panel
        title="Bảng Chi Tiết Hiệu Suất Chi Nhánh (Branch Performance Matrix)"
        description="Chi tiết từng món đang bán tại mỗi chi nhánh kèm thanh trực quan tỷ trọng sản lượng và độ phủ Barista."
      >
        <ErrorBox error={perf.error} />
        <Toolbar>
          <Field label="Từ ngày">
            <TextInput type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
          </Field>
          <Field label="Đến ngày">
            <TextInput type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
          </Field>
        </Toolbar>
        <Loading show={perf.loading} />
        <DataTable
          rows={perf.data.rows}
          rowKey={(r) => `${r.branchId}-${r.recipeId}`}
          columns={[
            { header: 'Chi nhánh', cell: (r) => <span className="font-mono font-semibold text-brand">{r.branchCode}</span> },
            { header: 'Công thức', cell: (r) => <span className="font-semibold">{r.recipeCode} <span className="font-mono text-xs text-muted-foreground">v{r.versionNo ?? '—'}</span></span> },
            { header: 'Trạng thái', cell: (r) => <StateBadge value={r.status} /> },
            {
              header: 'Nhân sự đạt chuẩn',
              cell: (r) => {
                const ok = r.certifiedCount >= r.minCertifiedStaff
                return (
                  <span className={`inline-flex items-center gap-1 font-mono text-xs font-semibold ${ok ? 'text-[var(--mint)]' : 'text-[var(--coral)]'}`}>
                    {ok ? <CheckCircle2 className="size-3.5" /> : <AlertTriangle className="size-3.5" />}
                    {r.certifiedCount}/{r.minCertifiedStaff}
                  </span>
                )
              },
            },
            {
              header: 'Tổng sản lượng (Cups)',
              cell: (r) => {
                const pct = Math.min(100, Math.round(((r.cupsTotal || 0) / summary.maxCups) * 100))
                return (
                  <div className="min-w-[140px]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-foreground">{r.cupsTotal.toLocaleString()}</span>
                      <span className="font-mono text-[10.5px] text-muted-foreground">{pct}%</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              },
            },
            { header: 'Tốc độ / ngày', cell: (r) => <span className="font-mono font-semibold text-[var(--mint)]">{r.cupsPerDay} ly/ngày</span> },
            { header: 'Ngày bán gần nhất', cell: (r) => <span className="font-mono text-xs text-muted-foreground">{r.lastTradingDate ?? '—'}</span> },
          ]}
        />
      </Panel>
    </div>
  )
}

export function TrainingProgressPanel() {
  const loader = useCallback(() => brewforgeApi.dashboards.trainingProgress(), [])
  const progress = useAsyncLoad(loader, [])

  const chartData = useMemo(
    () =>
      progress.data.slice(0, 10).map((r) => ({
        name: r.courseTitle.length > 18 ? `${r.courseTitle.slice(0, 18)}…` : r.courseTitle,
        passed: r.passed,
        inProgress: r.inProgress,
        overdue: r.overdue,
      })),
    [progress.data],
  )

  return (
    <Panel
      title="Tiến Độ Đào Tạo Toàn Chuỗi (Training Progress)"
      description="Biểu đồ so sánh tỷ lệ học viên đã đạt, đang học và quá hạn theo từng khóa học và chi nhánh."
    >
      <ErrorBox error={progress.error} />
      <Loading show={progress.loading} />

      {!progress.loading && chartData.length > 0 && (
        <div className="mb-6 rounded-2xl border border-border bg-background/50 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-foreground">Phân bổ học viên theo khóa học</span>
            <div className="flex items-center gap-3 font-mono text-[11px]">
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[var(--mint)]" /> Đã đạt</span>
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[var(--latte)]" /> Đang học</span>
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[var(--coral)]" /> Quá hạn</span>
            </div>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--fg-rgb) / 0.08)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={10.5} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'rgb(var(--fg-rgb) / 0.04)' }} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="passed" name="Đã đạt" stackId="a" fill="var(--mint)" radius={[0, 0, 0, 0]} maxBarSize={36} />
                <Bar dataKey="inProgress" name="Đang học" stackId="a" fill="var(--latte)" maxBarSize={36} />
                <Bar dataKey="overdue" name="Quá hạn" stackId="a" fill="var(--coral)" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <DataTable
        rows={progress.data}
        rowKey={(r) => `${r.branchId}-${r.courseId}`}
        columns={[
          { header: 'Chi nhánh', cell: (r) => <span className="font-mono font-semibold text-brand">{r.branchCode ?? 'HQ'}</span> },
          { header: 'Khóa học', cell: (r) => <span className="font-medium">{r.courseTitle}</span> },
          { header: 'Đã gán', cell: (r) => r.assigned },
          { header: 'Đang học', cell: (r) => r.inProgress },
          { header: 'Đủ ĐK thi', cell: (r) => r.eligible },
          { header: 'Đã đạt', cell: (r) => <span className="font-mono font-bold text-[var(--mint)]">{r.passed}</span> },
          { header: 'Quá hạn', cell: (r) => (r.overdue > 0 ? <span className="font-mono font-bold text-[var(--coral)]">{r.overdue}</span> : '0') },
          { header: 'Chứng chỉ hiệu lực', cell: (r) => <span className="font-mono font-semibold">{r.certifiedValid}</span> },
          { header: 'Cần tái cấp', cell: (r) => (r.needsRecertification > 0 ? <span className="font-mono text-[var(--butter)]">{r.needsRecertification}</span> : '0') },
        ]}
      />
    </Panel>
  )
}

export function CourseEffectivenessPanel() {
  const loader = useCallback(() => brewforgeApi.dashboards.courseEffectiveness(), [])
  const data = useAsyncLoad(loader, [])

  const summary = useMemo(() => {
    const list = data.data
    const totalEnrollments = list.reduce((a, c) => a + c.enrollments, 0)
    const totalPassed = list.reduce((a, c) => a + c.passed, 0)
    const totalCups = list.reduce((a, c) => a + c.cupsSold, 0)
    const validPassRates = list.filter((c) => c.firstAttemptPassRatePct != null)
    const avgFirstPass =
      validPassRates.length > 0
        ? Math.round(validPassRates.reduce((a, c) => a + (c.firstAttemptPassRatePct ?? 0), 0) / validPassRates.length)
        : 0
    const chartData = list.slice(0, 8).map((c) => ({
      name: c.courseTitle.length > 16 ? `${c.courseTitle.slice(0, 16)}…` : c.courseTitle,
      passRate: c.firstAttemptPassRatePct ?? 0,
      attendance: c.attendanceRatePct ?? 0,
    }))
    return { totalEnrollments, totalPassed, totalCups, avgFirstPass, chartData }
  }, [data.data])

  return (
    <Panel
      title="Hiệu Quả Đào Tạo & Điểm Nghẽn Học Phần (Course Effectiveness)"
      description="Phân tích tỷ lệ đỗ ngay lần đầu, tỷ lệ chuyên cần, thời gian nhận chứng chỉ và khoanh vùng học phần yếu."
    >
      <ErrorBox error={data.error} />
      <Loading show={data.loading} />

      {!data.loading && data.data.length > 0 && (
        <div className="mb-6 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-brand/30 bg-brand/10 p-4">
              <div className="flex items-center justify-between text-xs text-brand">
                <span className="font-mono uppercase">ĐỖ LẦN ĐẦU TRUNG BÌNH</span>
                <Gauge className="size-4" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground tabular-nums">{summary.avgFirstPass}%</p>
            </div>
            <div className="rounded-2xl border border-border bg-background/60 p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono uppercase">TỔNG LƯỢT GHI DANH</span>
                <Users className="size-4 text-brand" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground tabular-nums">{summary.totalEnrollments}</p>
            </div>
            <div className="rounded-2xl border border-border bg-background/60 p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono uppercase">ĐÃ HOÀN THÀNH ĐẠT</span>
                <CheckCircle2 className="size-4 text-[var(--mint)]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--mint)] tabular-nums">{summary.totalPassed}</p>
            </div>
            <div className="rounded-2xl border border-border bg-background/60 p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono uppercase">SẢN LƯỢNG SAU ĐÀO TẠO</span>
                <TrendingUp className="size-4 text-brand" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground tabular-nums">{summary.totalCups.toLocaleString()} ly</p>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-background/50 p-4">
            <p className="mb-3 text-xs font-semibold text-foreground">
              So sánh Tỷ lệ Đỗ Lần Đầu (%) và Chuyên Cần (%) theo Khóa Học
            </p>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.chartData} margin={{ top: 8, right: 12, left: -14, bottom: 0 }} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--fg-rgb) / 0.08)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={10.5} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} domain={[0, 100]} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: 'rgb(var(--fg-rgb) / 0.04)' }} contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="passRate" name="Đỗ lần đầu (%)" fill="var(--latte)" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="attendance" name="Chuyên cần (%)" fill="var(--mint)" radius={[6, 6, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {data.data.map((c) => (
          <div key={c.courseId} className="rounded-2xl border border-border bg-background/50 p-4 text-sm transition hover:border-brand/40">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-foreground leading-snug">{c.courseTitle}</p>
              <StateBadge value={c.state} />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-border bg-card p-2.5 text-center text-xs">
              <div>
                <span className="block font-mono text-[10px] text-muted-foreground">ĐỖ LẦN ĐẦU</span>
                <span className="font-mono text-sm font-bold text-brand">{c.firstAttemptPassRatePct ?? '—'}%</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] text-muted-foreground">CHUYÊN CẦN</span>
                <span className="font-mono text-sm font-bold text-[var(--mint)]">{c.attendanceRatePct ?? '—'}%</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] text-muted-foreground">LY BÁN RA</span>
                <span className="font-mono text-sm font-bold text-foreground">{c.cupsSold.toLocaleString()}</span>
              </div>
            </div>

            <p className="mt-2.5 text-[11.5px] text-muted-foreground">
              Ghi danh: <strong className="text-foreground">{c.enrollments}</strong> · Đạt: <strong className="text-[var(--mint)]">{c.passed}</strong> · Thi lại: {c.retakeAttempts} · Đúng hạn: {c.onTimeCompletionRatePct ?? '—'}%
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {c.modules.map((m) => (
                <span
                  key={m.courseModuleId}
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-medium ${
                    m.highlighted
                      ? 'border-rose-500/40 bg-rose-950/50 text-[var(--coral)]'
                      : 'border-border bg-card text-muted-foreground'
                  }`}
                >
                  {m.moduleType}: {m.passRatePct ?? '—'}% ({m.passed}/{m.firstAttempts})
                </span>
              ))}
            </div>
          </div>
        ))}
        {data.data.length === 0 && !data.loading && <p className="text-sm text-muted-foreground">Chưa có dữ liệu hiệu quả khóa học.</p>}
      </div>
    </Panel>
  )
}

export function SalesAnalyticsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales & Analytics"
        description="Trung tâm phân tích sản lượng bán hàng theo thời gian thực, xếp hạng đồ uống bán chạy, độ phủ nhân sự chi nhánh và hiệu quả đào tạo."
      />
      <BranchPerformancePanel />
      <SalesAggregatePanel />
      <TrainingProgressPanel />
      <CourseEffectivenessPanel />
    </div>
  )
}

// ------------------------------------------------------------------ trace & compliance (RD manager + auditor)

export function TraceAndCompliancePanel() {
  const action = useAction()
  const [trace, setTrace] = useState<VersionTraceDto | null>(null)
  const [traceInput, setTraceInput] = useState({ entityType: 'RecipeVersion', entityId: '' })
  const [report, setReport] = useState({ from: addDays(-90), to: today(), branchId: '', courseId: '', recipeVersionId: '' })

  const download = (format: 'csv' | 'xlsx') =>
    void action.run(
      () =>
        brewforgeApi.audit.downloadComplianceReport({
          format,
          from: report.from || undefined,
          to: report.to || undefined,
          branchId: report.branchId ? Number(report.branchId) : undefined,
          courseId: report.courseId ? Number(report.courseId) : undefined,
          recipeVersionId: report.recipeVersionId ? Number(report.recipeVersionId) : undefined,
        }),
      `Compliance report (${format.toUpperCase()}) downloaded.`,
    )

  return (
    <>
      <ErrorBox error={action.error} />
      <SuccessBox message={action.message} />
      <Panel title="Version trace" description="Who authored/approved a version, its checks, AI drafts, courses, certified staff, branches and cups sold.">
        <Toolbar>
          <Field label="Entity type">
            <Select value={traceInput.entityType} onChange={(e) => setTraceInput({ ...traceInput, entityType: e.target.value })}>
              <option>RecipeVersion</option><option>Course</option><option>Certificate</option>
            </Select>
          </Field>
          <Field label="Entity ID"><TextInput value={traceInput.entityId} onChange={(e) => setTraceInput({ ...traceInput, entityId: e.target.value })} /></Field>
          <Button size="sm" disabled={action.busy || !traceInput.entityId} onClick={() => void action.run(() => brewforgeApi.audit.trace(traceInput.entityType, Number(traceInput.entityId)), undefined, setTrace)}>Trace</Button>
        </Toolbar>
        {trace && (
          <div className="space-y-3 text-sm">
            <p>
              <strong>{trace.version.recipeCode}</strong> {trace.version.recipeName} · v{trace.version.versionNo} <StateBadge value={trace.version.state} /> · author {trace.version.author?.fullName ?? '—'} · approver{' '}
              {trace.version.approver?.fullName ?? '—'} · released {fmtDate(trace.version.releasedAt)} · cups sold {trace.cupsSold}
            </p>
            <DataTable rows={trace.validation} rowKey={(v) => `${v.checkType}-${v.runAt}`} empty="No checks." columns={[{ header: 'Check', cell: (v) => v.checkType }, { header: 'Passed', cell: (v) => (v.passed ? 'yes' : 'no') }, { header: 'Violations', cell: (v) => v.violations }, { header: 'Run at', cell: (v) => fmtDate(v.runAt) }]} />
            <DataTable rows={trace.aiDrafts} rowKey={(d) => d.id} empty="No AI drafts." columns={[{ header: 'Draft', cell: (d) => `#${d.id} ${d.modelName}` }, { header: 'Schema valid', cell: (d) => (d.schemaValid ? 'yes' : 'no') }, { header: 'Prompt', cell: (d) => <span className="line-clamp-2 text-xs">{d.promptText}</span> }]} />
            <DataTable rows={trace.courses} rowKey={(c) => c.id} empty="No courses." columns={[{ header: 'Course', cell: (c) => `#${c.id} ${c.title}` }, { header: 'State', cell: (c) => <StateBadge value={c.state} /> }, { header: 'Approved by', cell: (c) => c.approvedBy?.fullName ?? '—' }]} />
            <DataTable rows={trace.certifiedStaff} rowKey={(c) => c.id} empty="No certified staff." columns={[{ header: 'Cert', cell: (c) => `#${c.id}` }, { header: 'Holder', cell: (c) => c.fullName }, { header: 'Branch', cell: (c) => c.branchCode ?? '—' }, { header: 'Status', cell: (c) => <StateBadge value={c.status} /> }]} />
            <DataTable rows={trace.branches} rowKey={(b) => b.branchId} empty="No branches." columns={[{ header: 'Branch', cell: (b) => b.branchCode }, { header: 'Status', cell: (b) => <StateBadge value={b.status} /> }, { header: 'Certified', cell: (b) => b.certifiedCount }, { header: 'Live since', cell: (b) => fmtDate(b.liveSince) }]} />
            <DataTable rows={trace.events} rowKey={(e) => e.id} empty="No events." columns={[{ header: 'When', cell: (e) => fmtDate(e.createdAt) }, { header: 'Who', cell: (e) => e.username ?? '—' }, { header: 'Action', cell: (e) => `${e.entityType} ${e.action}` }]} />
          </div>
        )}
      </Panel>
      <Panel title="Compliance report export" description="CSV or XLSX of certificates, audits and launches for the period.">
        <Toolbar>
          <Field label="From"><TextInput type="date" value={report.from} onChange={(e) => setReport({ ...report, from: e.target.value })} /></Field>
          <Field label="To"><TextInput type="date" value={report.to} onChange={(e) => setReport({ ...report, to: e.target.value })} /></Field>
          <Field label="Branch ID"><TextInput value={report.branchId} onChange={(e) => setReport({ ...report, branchId: e.target.value })} /></Field>
          <Field label="Course ID"><TextInput value={report.courseId} onChange={(e) => setReport({ ...report, courseId: e.target.value })} /></Field>
          <Field label="Recipe version ID"><TextInput value={report.recipeVersionId} onChange={(e) => setReport({ ...report, recipeVersionId: e.target.value })} /></Field>
          <Button size="sm" disabled={action.busy} onClick={() => download('csv')}>Download CSV</Button>
          <Button size="sm" variant="outline" disabled={action.busy} onClick={() => download('xlsx')}>Download XLSX</Button>
        </Toolbar>
      </Panel>
    </>
  )
}

export function ComplianceAndTracePage() {
  return (
    <>
      <PageHeader title="Trace & Compliance" description="Version trace, compliance exports and the audit log." />
      <TraceAndCompliancePanel />
      <AuditLogPanel />
    </>
  )
}

export function NotePanel({ note }: { note: string }) {
  return <TextArea readOnly value={note} />
}

