import type { LucideIcon } from 'lucide-react'
import { TrendingUp } from 'lucide-react'

export interface StatCardProps {
  title: string
  value: string | number
  description?: string
  icon: LucideIcon
  trend?: string
  accent?: 'default' | 'success' | 'warning' | 'danger'
}

export function StatCard({ title, value, description, icon: Icon, trend, accent = 'default' }: StatCardProps) {
  const numeric = typeof value === 'number' && Number.isFinite(value)
  const trendClass =
    accent === 'success'
      ? 'border-emerald-500/30 bg-emerald-950/40 text-[var(--mint)]'
      : accent === 'warning'
        ? 'border-amber-500/30 bg-amber-950/40 text-[var(--butter)]'
        : accent === 'danger'
          ? 'border-rose-500/30 bg-rose-950/40 text-[var(--coral)]'
          : 'border-border bg-background/60 text-[var(--latte)]'

  return (
    <div className="stat-card flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">{title}</p>
        </div>
        <span className="stat-chip shrink-0">
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      </div>

      <div className="mt-5 flex items-end justify-between gap-2">
        <p className="stat-value !mt-0">{numeric ? value.toLocaleString() : value}</p>
        {trend && (
          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10.5px] font-semibold ${trendClass}`}>
            <TrendingUp className="size-3" aria-hidden="true" />
            {trend}
          </span>
        )}
      </div>

      {description && <p className="stat-desc">{description}</p>}
    </div>
  )
}
