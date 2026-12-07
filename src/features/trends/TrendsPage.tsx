import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, CheckCircle2, ChevronDown, Flame, Globe2, Leaf, Send, Snowflake, Sparkle, Sun, Wind } from 'lucide-react'
import { useAppSelector } from '@/app/hooks'
import { PageHeader } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { ErrorBox, Loading, SuccessBox, useAction } from '@/components/common/Kit'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { useAsyncLoad } from '@/hooks/useAsyncLoad'
import { brewforgeApi } from '@/services/brewforgeApi'
import { roleConfig } from '@/constants/roles'
import { useLang } from '@/i18n/LanguageContext'
import type { RecipeSuggestionDto, SeasonDto, TrendOverviewDto } from '@/types/backend'

const vnd = new Intl.NumberFormat('vi-VN')
const SEASON_ICON: Record<SeasonDto['code'], typeof Sun> = { TET: Flame, SPRING: Leaf, SUMMER: Sun, AUTUMN: Wind, WINTER: Snowflake }
const SEASONS: Array<{ code: SeasonDto['code']; label: string }> = [
  { code: 'TET', label: 'Tết' },
  { code: 'SPRING', label: 'Xuân' },
  { code: 'SUMMER', label: 'Hè' },
  { code: 'AUTUMN', label: 'Thu' },
  { code: 'WINTER', label: 'Đông' },
]

function Growth({ value }: { value: number | null }) {
  if (value === null) return <span className="trend-up">Mới</span>
  const up = value >= 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <span className={up ? 'trend-up' : 'trend-down'}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {up ? '+' : ''}
      {value}%
    </span>
  )
}

function ScoreBar({ suggestion }: { suggestion: RecipeSuggestionDto }) {
  const colors = ['var(--latte)', 'var(--butter)', 'var(--mint)', 'var(--sky)', 'var(--coral)']
  return (
    <div>
      <div className="score-track" role="img" aria-label={`Điểm ${suggestion.score} trên 110`}>
        {suggestion.scoreParts.map((part, i) =>
          part.points > 0 ? (
            <span key={part.label} style={{ width: `${(part.points / 110) * 100}%`, background: colors[i % colors.length] }} title={`${part.label}: +${part.points}`} />
          ) : null,
        )}
      </div>
      <ul className="mt-3 space-y-1.5 text-xs">
        {suggestion.scoreParts.map((part, i) => (
          <li key={part.label} className="flex gap-2">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: part.points > 0 ? colors[i % colors.length] : 'rgb(var(--fg-rgb) / .15)' }} />
            <span className="w-[118px] shrink-0 font-semibold">{part.label}</span>
            <span className="w-8 shrink-0 tabular-nums text-muted-foreground">+{part.points}</span>
            <span className="text-muted-foreground">{part.reason}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function SuggestionCard({
  suggestion,
  rank,
  canDraft,
  recipesPath,
  onDraft,
  busy,
}: {
  suggestion: RecipeSuggestionDto
  rank: number
  canDraft: boolean
  recipesPath: string
  onDraft: (s: RecipeSuggestionDto) => void
  busy: boolean
}) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const margin = suggestion.estimatedMarginPct
  return (
    <article className={`idea-card rise ${suggestion.available ? '' : 'is-muted'}`} style={{ ['--d' as string]: rank }}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="kicker">#{String(rank + 1).padStart(2, '0')} · {suggestion.category === 'COFFEE' ? t('Cà phê', 'Coffee') : t('Trà', 'Tea')} · {suggestion.hot ? t('Nóng', 'Hot') : t('Đá', 'Iced')}</p>
          <h3 className="display-serif mt-1.5 text-[22px] font-semibold leading-tight">{suggestion.name}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{suggestion.pitch}</p>
        </div>
        <div className="idea-score" aria-label={`Score ${suggestion.score}`}>
          <span>{suggestion.score}</span>
          <small>{t('điểm', 'pts')}</small>
        </div>
      </header>

      <dl className="idea-facts">
        <div><dt>{t('Giá gợi ý', 'Suggested Price')}</dt><dd>{vnd.format(suggestion.suggestedPriceVnd)} đ</dd></div>
        <div><dt>{t('Giá vốn ước tính', 'Est. COGS')}</dt><dd>{vnd.format(suggestion.estimatedCostVnd)} đ{!suggestion.costComplete && '*'}</dd></div>
        <div><dt>{t('Biên gộp', 'Gross Margin')}</dt><dd className={margin !== null && margin >= 60 ? 'text-[var(--mint)]' : ''}>{margin === null ? '—' : `${margin}%`}{!suggestion.costComplete && '*'}</dd></div>
      </dl>

      <ScoreBar suggestion={suggestion} />

      {!suggestion.available && (
        <p className="note note-warning mt-4 text-xs">{t('Danh mục chưa có:', 'Missing in catalog:')} {suggestion.missingIngredients.join(', ')}. {t('Thêm nguyên liệu trước khi đưa vào hệ thống.', 'Add ingredients before drafting.')}</p>
      )}
      {!suggestion.costComplete && (
        <p className="mt-3 text-[11.5px] text-muted-foreground">* {t('Một số nguyên liệu chưa có giá trong mô hình chi phí nên giá vốn chỉ tính phần đã biết.', 'Some ingredients lack unit costs in the cost model; COGS is partial.')}</p>
      )}

      <button type="button" className="idea-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <ChevronDown className="h-4 w-4" aria-hidden /> {open ? t('Ẩn công thức', 'Hide recipe') : t(`Xem công thức ${suggestion.steps.length} bước`, `View ${suggestion.steps.length}-step recipe`)}
      </button>
      {open && (
        <ol className="idea-steps">
          {suggestion.steps.map((step) => (
            <li key={step.stepOrder}>
              <p className="font-semibold">{step.stepOrder}. {step.action}</p>
              <p className="text-xs text-muted-foreground">
                {[step.equipment, step.gate, `${step.seconds}s`].filter(Boolean).join(' · ')}
              </p>
              {step.ingredients.length > 0 && (
                <p className="mt-1 text-xs">
                  {step.ingredients.map((i) => (
                    <span key={i.code} className={i.inCatalog ? 'ing-chip' : 'ing-chip is-missing'}>
                      {i.name ?? i.code} {i.quantity}{i.unit}
                    </span>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}

      <footer className="mt-5 flex flex-wrap items-center gap-3">
        {suggestion.existingRecipeId !== null ? (
          <>
            <StatusBadge variant="warning">{t(`Đã tạo bản nháp · ${suggestion.draftRecipeCode} (Chờ kiểm định & duyệt)`, `Draft created · ${suggestion.draftRecipeCode} (Pending validation & review)`)}</StatusBadge>
            <Link to={recipesPath} className="text-sm font-medium text-[var(--latte)] underline-offset-4 hover:underline">{t('Mở Recipes để kiểm định & trình duyệt →', 'Open Recipes to validate & submit →')}</Link>
          </>
        ) : (
          <Button
            size="sm"
            disabled={!canDraft || !suggestion.available || busy}
            onClick={() => onDraft(suggestion)}
            title={canDraft ? undefined : t('Chỉ R&D Specialist tạo được công thức nháp', 'Only R&D Specialist can create draft recipes')}
          >
            <Send /> {t('Tạo công thức nháp (DRAFT)', 'Create Draft Recipe (DRAFT)')}
          </Button>
        )}
        {!canDraft && suggestion.existingRecipeId === null && (
          <span className="text-xs text-muted-foreground">{t('R&D Specialist bấm để tạo bản nháp.', 'R&D Specialist clicks to create a draft.')}</span>
        )}
      </footer>
    </article>
  )
}

export function TrendsPage() {
  const { t, lang } = useLang()
  const role = useAppSelector((state) => state.auth.user?.role)
  const canDraft = role === 'RD_SPECIALIST'
  const recipesPath = role ? `${roleConfig[role].prefix}/recipes` : '/'
  const [season, setSeason] = useState<string>('')
  const loader = useCallback(() => brewforgeApi.trends.overview(season ? { season } : undefined), [season])
  const overview = useAsyncLoad<TrendOverviewDto | null>(loader, null)
  const action = useAction()
  const data = overview.data

  const draft = (s: RecipeSuggestionDto) =>
    void action.run(
      () => brewforgeApi.trends.draft(s.key),
      (r) => `Đã tạo công thức nháp ${r.recipeCode} (phiên bản ${r.versionNo}, ${r.steps} bước). Vào "Recipes & Versions" để kiểm định và trình duyệt.`,
      () => overview.reload(),
    )

  const maxIngredient = useMemo(
    () => Math.max(1, ...(data?.ingredientTrends ?? []).map((t) => Math.max(t.cupsNow, t.cupsBefore))),
    [data],
  )

  return (
    <>
      <PageHeader
        title={t('Xu hướng & công thức theo mùa', 'Trends & Seasonal Recipes')}
        description={t(
          'Kéo tín hiệu từ doanh số của chuỗi, lịch mùa và từ khóa đang được tìm kiếm, chấm điểm các ý tưởng đồ uống, rồi đưa ý tưởng được chọn vào hệ thống thành công thức nháp.',
          'Pull live signals from chain sales, seasonal calendar, and external search trends, score drink ideas, and create a draft recipe for validation.',
        )}
        action={<Button variant="outline" size="sm" onClick={overview.reload} disabled={overview.loading}>{t('Kéo lại xu hướng', 'Refresh Trends')}</Button>}
      />
      <ErrorBox error={overview.error ?? action.error} />
      <SuccessBox message={action.message} />
      <Loading show={overview.loading && !data} text={t('Đang kéo xu hướng…', 'Loading trends…')} />

      {data && (
        <>
          <section className="season-hero grain mb-6">
            <div className="relative z-[1] grid gap-6 lg:grid-cols-[1.4fr_1fr]">
              <div>
                <p className="kicker">{t('Hôm nay', 'Today')} · {new Date(data.date).toLocaleDateString(lang === 'en' ? 'en-US' : 'vi-VN')}</p>
                <h2 className="season-title">
                  {(data.focusSeason ? [data.focusSeason] : data.currentSeasons).map((s) => s.name).join(' · ')}
                </h2>
                <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#e8d9c9]">
                  {(data.focusSeason ?? data.currentSeasons[0]).leaning}. {(data.focusSeason ?? data.currentSeasons[0]).weather}.
                </p>
                <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={t('Chọn mùa để chấm điểm', 'Select season to score')}>
                  <button type="button" className="season-chip" aria-pressed={season === ''} onClick={() => setSeason('')}>{t('Mùa hiện tại', 'Current Season')}</button>
                  {SEASONS.map((s) => {
                    const Icon = SEASON_ICON[s.code]
                    return (
                      <button key={s.code} type="button" className="season-chip" aria-pressed={season === s.code} onClick={() => setSeason(s.code)}>
                        <Icon className="h-3.5 w-3.5" aria-hidden /> {s.label}
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="season-next">
                <p className="kicker">{t('Mùa tiếp theo', 'Next Season')}</p>
                <p className="mt-2 text-xl font-semibold">{data.nextSeason.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{data.nextSeason.leaning}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {data.nextSeason.keywords.map((k) => <span key={k} className="kw-chip">{k}</span>)}
                </div>
              </div>
            </div>
          </section>

          <div className="mb-6 grid gap-6 xl:grid-cols-3">
            <Panel
              title={t('Đang được tìm kiếm', 'External Search Trends')}
              description={data.external.reachable
                ? t(
                    `${data.external.totalItems} xu hướng từ ${data.external.sources.join(', ')} · cập nhật ${new Date(data.external.fetchedAt).toLocaleTimeString('vi-VN')}`,
                    `${data.external.totalItems} trends from ${data.external.sources.join(', ')} · updated ${new Date(data.external.fetchedAt).toLocaleTimeString('en-US')}`,
                  )
                : t('Chưa đọc được nguồn xu hướng bên ngoài; gợi ý dựa trên mùa và doanh số.', 'External trend feed unreachable; suggestions use season & sales.')}
              action={<Globe2 className="h-5 w-5 text-muted-foreground" aria-hidden />}
            >
              {data.external.drinkRelated.length === 0 ? (
                <p className="text-sm text-muted-foreground">{data.external.reachable ? 'Không có xu hướng nào về đồ uống lúc này.' : '—'}</p>
              ) : (
                <ul className="space-y-3">
                  {data.external.drinkRelated.slice(0, 8).map((t) => (
                    <li key={t.title} className="trend-row">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{t.title}</p>
                        {t.headlines[0] && <p className="truncate text-xs text-muted-foreground">{t.headlines[0]}</p>}
                        <p className="mt-1 flex flex-wrap gap-1">{t.matched.map((m) => <span key={m} className="kw-chip is-hot">{m}</span>)}</p>
                      </div>
                      {t.approxTraffic && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{t.approxTraffic}</span>}
                    </li>
                  ))}
                </ul>
              )}
              {data.external.others.length > 0 && (
                <p className="mt-4 text-xs text-muted-foreground">
                  Xu hướng chung khác: {data.external.others.slice(0, 6).map((t) => t.title).join(' · ')}
                </p>
              )}
            </Panel>

            <Panel
              title={t('Doanh số đang lên / xuống', 'Rising / Falling Sales')}
              description={data.salesWindowEnd ? t(`${data.salesWindowDays} ngày đến ${data.salesWindowEnd} so với ${data.salesWindowDays} ngày trước đó`, `${data.salesWindowDays} days to ${data.salesWindowEnd} vs prior ${data.salesWindowDays} days`) : t('Chưa có dữ liệu bán hàng.', 'No sales data yet.')}
            >
              <ul className="space-y-2.5 text-sm">
                {data.rising.map((t) => (
                  <li key={t.recipeId} className="flex items-center justify-between gap-3">
                    <span className="truncate">{t.name}</span>
                    <span className="flex shrink-0 items-center gap-3"><span className="whitespace-nowrap tabular-nums text-muted-foreground">{t.cupsNow} ly</span><Growth value={t.growthPct} /></span>
                  </li>
                ))}
                {data.falling.map((t) => (
                  <li key={t.recipeId} className="flex items-center justify-between gap-3">
                    <span className="truncate">{t.name}</span>
                    <span className="flex shrink-0 items-center gap-3"><span className="whitespace-nowrap tabular-nums text-muted-foreground">{t.cupsNow} ly</span><Growth value={t.growthPct} /></span>
                  </li>
                ))}
                {data.rising.length + data.falling.length === 0 && <li className="text-muted-foreground">Không có món nào thay đổi.</li>}
              </ul>
            </Panel>

            <Panel title={t('Nguyên liệu theo số ly dùng', 'Ingredient Demand by Cups')} description={t('Mỗi ly bán ra tính một lần cho từng nguyên liệu trong công thức.', 'Each cup sold counts once per ingredient in its released recipe.')}>
              <ul className="space-y-3">
                {data.ingredientTrends.slice(0, 7).map((t) => (
                  <li key={t.code}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate">{t.name}</span>
                      <Growth value={t.growthPct} />
                    </div>
                    <div className="ing-bar" aria-hidden>
                      <span className="before" style={{ width: `${(t.cupsBefore / maxIngredient) * 100}%` }} />
                      <span className="now" style={{ width: `${(t.cupsNow / maxIngredient) * 100}%` }} />
                    </div>
                  </li>
                ))}
                {data.ingredientTrends.length === 0 && <li className="text-sm text-muted-foreground">Chưa có dữ liệu.</li>}
              </ul>
            </Panel>
          </div>

          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="kicker"><Sparkle className="inline h-3.5 w-3.5" aria-hidden /> {t('Gợi ý công thức', 'Recipe Suggestions')}</p>
              <h2 className="display-serif mt-1 text-[26px] font-semibold">{t(`Món nên ra mắt ${data.focusSeason ? `mùa ${data.focusSeason.name}` : 'lúc này'}`, `Recommended Drinks ${data.focusSeason ? `for ${data.focusSeason.name}` : 'Right Now'}`)}</h2>
            </div>
            <p className="max-w-md text-xs text-muted-foreground">
              {t(
                'Điểm = đúng mùa (40) + từ khóa đang hot (tối đa 30) + nguyên liệu bán chạy (tối đa 20) + món mới (10) + biên ≥ 60% (10). Bấm “Tạo công thức nháp (DRAFT)” để đưa vào quy trình kiểm định & duyệt.',
                'Score = in-season (40) + trending keywords (up to 30) + rising ingredients (up to 20) + new menu item (10) + margin ≥ 60% (10). Click “Create Draft Recipe” to enter validation & approval.',
              )}
            </p>
          </div>
          <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
            {data.suggestions.map((s, i) => (
              <SuggestionCard key={s.key} suggestion={s} rank={i} canDraft={canDraft} recipesPath={recipesPath} onDraft={draft} busy={action.busy} />
            ))}
          </div>
          {data.suggestions.some((s) => s.existingRecipeId !== null) && (
            <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="h-4 w-4 text-[var(--mint)]" aria-hidden /> Món đã đưa vào hệ thống vẫn hiện ở đây để theo dõi điểm theo mùa.</p>
          )}
        </>
      )}
    </>
  )
}
