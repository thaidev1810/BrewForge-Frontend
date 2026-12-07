import { useMemo, useState } from 'react'
import { Calculator, RotateCcw } from 'lucide-react'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import type { FinanceFormulaDto } from '@/types/backend'

const num = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })

function fmt(value: number, unit: string) {
  if (unit === 'đ') return `${num.format(Math.round(value))} đ`
  if (unit === '%') return `${num.format(Math.round(value * 10) / 10)}%`
  return `${num.format(Math.round(value * 100) / 100)} ${unit}`
}

/** The inputs every formula is built from, read back out of the formulas the backend sent. */
interface Base {
  cups: number
  price: number
  bom: number
  spoilagePct: number
  laborPerCup: number
  labor: number
  fixed: number
  dailyFixed: number
  avgDailyCups: number
}

type Levers = { price: number; cups: number; bom: number; spoilage: number; fixed: number }
const NO_CHANGE: Levers = { price: 0, cups: 0, bom: 0, spoilage: 0, fixed: 0 }

function input(formulas: FinanceFormulaDto[], formula: string, key: string): number | null {
  return formulas.find((f) => f.key === formula)?.inputs.find((i) => i.key === key)?.value ?? null
}

function readBase(formulas: FinanceFormulaDto[]): Base | null {
  const cups = input(formulas, 'revenue', 'cups')
  const price = input(formulas, 'revenue', 'price')
  const bom = input(formulas, 'cogs', 'bom')
  const spoilagePct = input(formulas, 'waste', 'spoilagePct')
  const laborPerCup = input(formulas, 'contribution', 'laborPerCup')
  const labor = input(formulas, 'netCashflow', 'labor')
  const fixed = input(formulas, 'netCashflow', 'fixed')
  const dailyFixed = input(formulas, 'breakEven', 'dailyFixed')
  const avgDailyCups = input(formulas, 'safetyMargin', 'avgDailyCups')
  if ([cups, price, bom, spoilagePct, laborPerCup, labor, fixed, dailyFixed, avgDailyCups].some((v) => v === null)) return null
  return { cups: cups!, price: price!, bom: bom!, spoilagePct: spoilagePct!, laborPerCup: laborPerCup!, labor: labor!, fixed: fixed!, dailyFixed: dailyFixed!, avgDailyCups: avgDailyCups! }
}

/** The same formulas as FinanceFormulas.cs, evaluated on changed inputs for the what-if. */
function evaluate(b: Base, l: Levers): Record<string, number> {
  const k = (pct: number) => 1 + pct / 100
  const cups = b.cups * k(l.cups)
  const price = b.price * k(l.price)
  const bom = b.bom * k(l.bom)
  const spoilagePct = Math.max(0, b.spoilagePct * k(l.spoilage))
  const dailyFixed = b.dailyFixed * k(l.fixed)
  const fixed = b.fixed * k(l.fixed)
  const labor = b.laborPerCup * cups
  const revenue = cups * price
  const cogs = cups * bom
  const waste = cogs * (spoilagePct / 100)
  const grossProfit = revenue - cogs - waste
  const grossMargin = revenue > 0 ? (grossProfit / revenue) * 100 : 0
  const netCashflow = grossProfit - labor - fixed
  const contribution = Math.max(1000, price - bom - b.laborPerCup)
  const breakEven = Math.ceil(dailyFixed / contribution)
  const avgDaily = b.avgDailyCups * k(l.cups)
  const safetyMargin = avgDaily > 0 ? ((avgDaily - breakEven) / avgDaily) * 100 : 0
  const health = Math.min(99, Math.max(15, Math.round(45 + grossMargin * 0.45 + (netCashflow > 0 ? 20 : -15) - spoilagePct * 2.5)))
  return { revenue, cogs, waste, grossProfit, grossMargin, netCashflow, contribution, breakEven, safetyMargin, health }
}

const LEVERS: Array<{ key: keyof Levers; label: string; min: number; max: number }> = [
  { key: 'price', label: 'Giá bán', min: -20, max: 30 },
  { key: 'cups', label: 'Số ly bán', min: -40, max: 40 },
  { key: 'bom', label: 'Giá vốn mỗi ly', min: -20, max: 30 },
  { key: 'spoilage', label: 'Tỷ lệ hao hụt', min: -80, max: 100 },
  { key: 'fixed', label: 'Chi phí cố định', min: -30, max: 30 },
]

/**
 * Every formula behind the finance figures, with its inputs and where they come from, and a what-if
 * that re-runs the same formulas on changed inputs.
 */
export function FormulaTracker({ formulas }: { formulas: FinanceFormulaDto[] }) {
  const [levers, setLevers] = useState<Levers>(NO_CHANGE)
  const base = useMemo(() => readBase(formulas), [formulas])
  const scenario = useMemo(() => (base ? evaluate(base, levers) : null), [base, levers])
  const changed = LEVERS.some((l) => levers[l.key] !== 0)
  const groups = useMemo(() => [...new Set(formulas.map((f) => f.group))], [formulas])

  return (
    <Panel
      title="Theo dõi công thức tính"
      description="Mỗi con số trên trang được tính bằng công thức nào, từ giá trị nào và lấy ở đâu. Kéo các thanh bên dưới để thử thay đổi đầu vào: các công thức được tính lại ngay."
      action={<Calculator className="h-5 w-5 text-muted-foreground" aria-hidden />}
    >
      {base && (
        <div className="whatif">
          <div className="flex items-center justify-between gap-3">
            <p className="kicker">Thử thay đổi (what-if)</p>
            <Button size="sm" variant="ghost" onClick={() => setLevers(NO_CHANGE)} disabled={!changed}>
              <RotateCcw /> Về số thật
            </Button>
          </div>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {LEVERS.map((lever) => (
              <label key={lever.key} className="block">
                <span className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{lever.label}</span>
                  <span className={`tabular-nums ${levers[lever.key] > 0 ? 'text-[var(--mint)]' : levers[lever.key] < 0 ? 'text-[var(--coral)]' : 'text-muted-foreground'}`}>
                    {levers[lever.key] > 0 ? '+' : ''}{levers[lever.key]}%
                  </span>
                </span>
                <input
                  type="range"
                  className="whatif-range"
                  min={lever.min}
                  max={lever.max}
                  step={1}
                  value={levers[lever.key]}
                  onChange={(e) => setLevers((prev) => ({ ...prev, [lever.key]: Number(e.target.value) }))}
                  aria-label={`${lever.label} thay đổi theo phần trăm`}
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {groups.map((group) => (
        <section key={group} className="mt-6">
          <h3 className="kicker mb-3">{group}</h3>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {formulas.filter((f) => f.group === group).map((f) => {
              const next = scenario?.[f.key]
              const delta = changed && next !== undefined ? next - f.result : null
              return (
                <article key={f.key} className="formula-card">
                  <header className="flex items-start justify-between gap-3">
                    <h4 className="font-semibold">{f.name}</h4>
                    <div className="text-right">
                      <p className="formula-result">{fmt(f.result, f.unit)}</p>
                      {delta !== null && Math.abs(delta) > 0.005 && (
                        <p className={`text-xs font-semibold tabular-nums ${delta > 0 ? 'text-[var(--mint)]' : 'text-[var(--coral)]'}`}>
                          → {fmt(next!, f.unit)}
                        </p>
                      )}
                    </div>
                  </header>
                  <p className="formula-expr">{f.name} = {f.expression}</p>
                  <dl className="mt-3 space-y-1.5 text-xs">
                    {f.inputs.map((i) => (
                      <div key={i.key} className="flex items-baseline justify-between gap-3">
                        <dt className="text-muted-foreground">{i.label} <span className="source-chip">{i.source}</span></dt>
                        <dd className="shrink-0 font-medium tabular-nums">{fmt(i.value, i.unit)}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">{f.meaning}</p>
                </article>
              )
            })}
          </div>
        </section>
      ))}
    </Panel>
  )
}
