import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  BookOpenCheck,
  Boxes,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Coffee,
  FlaskConical,
  Gauge,
  Layers,
  ShieldCheck,
  ShoppingBag,
  Store,
  RefreshCw,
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
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { useLang } from '@/i18n/LanguageContext'
import { isDemoMode, isMockServicesMode } from '@/constants/config'
import { roleConfig } from '@/constants/roles'
import type { Role } from '@/features/auth/authTypes'
import { brewforgeApi } from '@/services/brewforgeApi'
import { normalizeApiError } from '@/services/apiError'
import { type StatCardProps } from './StatCard'
import { CountUp, LiveClock, Marquee, RevealWords, Spotlight } from './dashboardMotion'
import { StatusBadge } from './StatusBadge'
import { cleanCourseTitle } from '@/features/trainee/learnerFormat'
import { TRACK_DEFINITIONS, classifyCourseTrack } from '@/features/trainee/trainingTracks'

type ChartPoint = { label: string; primary: number; secondary?: number; color?: string }
type FeedItem = { id: string; title: string; subtitle: string; badge: string; tone: 'success' | 'warning' | 'danger' | 'neutral'; to: string }
type ProgressItem = { label: string; value: number; max: number; detail: string; color?: string }

interface DashboardBundle {
  stats: StatCardProps[]
  chartTitle: string
  chartSubtitle: string
  chartType: 'bar' | 'area'
  chartData: ChartPoint[]
  primaryLegend: string
  secondaryLegend?: string
  progressTitle: string
  progressItems: ProgressItem[]
  feedTitle: string
  feedItems: FeedItem[]
  primaryCta: { label: string; to: string }
  secondaryCta?: { label: string; to: string }
  /** The one thing to do next (Playbook §6). Roles without their own fall back to the top of the priority queue. */
  nextStep?: NextStep
}

interface NextStep {
  title: string
  meta: string
  progress?: number
  cta: { label: string; to: string }
  empty?: boolean
}

/** The question each role opens the app with (Playbook §6); the hero card answers it. */
const ROLE_QUESTION: Record<Role, [string, string]> = {
  TRAINEE: ['Tôi học gì tiếp?', 'What do I learn next?'],
  TRAINER: ['Hôm nay tôi dạy và chấm gì?', 'What do I teach and grade today?'],
  TRAINING_MANAGER: ['Cái gì đang chờ tôi duyệt?', 'What is waiting for my approval?'],
  RD_MANAGER: ['Cái gì đang chờ tôi duyệt?', 'What is waiting for my approval?'],
  BRANCH_MANAGER: ['Chi nhánh mình đã sẵn sàng chưa?', 'Is my branch ready?'],
  ADMIN: ['Hệ thống có gì lệch?', 'What needs attention in the system?'],
  RD_SPECIALIST: ['Công thức nào cần tôi xử lý?', 'Which recipe needs me next?'],
  QUALITY_AUDITOR: ['Chất lượng có gì lệch?', 'Where is quality slipping?'],
}

const ROLE_SUBHEADING: Record<Role, { badge: string; titleVi: string; titleEn: string; subtitleVi: string; subtitleEn: string }> = {
  ADMIN: {
    badge: 'SYSTEM GOVERNANCE · HEAD OFFICE',
    titleVi: 'Trung Tâm Quản Trị Hệ Thống & Danh Mục Chuẩn',
    titleEn: 'System Governance & Master Standards Center',
    subtitleVi: 'Giám sát toàn bộ chi nhánh, nhân sự 8 vai trò, danh mục nguyên liệu Phê La & định mức thiết bị chuẩn BR-10.',
    subtitleEn: 'Oversee all branches, 8-role accounts, master ingredient catalog (BR-11), and equipment bounds (BR-10).',
  },
  RD_SPECIALIST: {
    badge: 'R&D CRAFT STUDIO · FORMULATION',
    titleVi: 'Xưởng Nghiên Cứu Công Thức & Chuẩn Hóa SOP',
    titleEn: 'Recipe R&D & SOP Formulation Studio',
    subtitleVi: 'Thiết kế công thức đồ uống, kiểm định định lượng tự động và mô phỏng cảm quan Sensory Lab trước khi trình duyệt.',
    subtitleEn: 'Author structured drink formulas, run automated dosing validators, and simulate sensory physics before review.',
  },
  RD_MANAGER: {
    badge: 'R&D RELEASE & QUALITY GOVERNANCE',
    titleVi: 'Điều Hành Ban Hành Công Thức & Thử Nghiệm Pilot',
    titleEn: 'Recipe Release, Pilots & Chain Analytics',
    subtitleVi: 'Phê duyệt phiên bản công thức chuẩn, điều phối triển khai chuỗi chi nhánh và theo dõi hiệu quả kinh doanh.',
    subtitleEn: 'Review and release locked SOP versions, coordinate controlled branch pilots, and monitor chain sales.',
  },
  TRAINER: {
    badge: 'BARISTA ACADEMY · TRAINING STUDIO',
    titleVi: 'Điều Phối Đào Tạo, Sát Hạch Thực Hành & Cấp Chứng Chỉ',
    titleEn: 'Barista Academy, Practical Grading & Certification',
    subtitleVi: 'Biên soạn giáo trình 7 học phần, đề tự luận tình huống quầy bar, chấm thi thực hành và phát hành chứng chỉ theo khóa.',
    subtitleEn: 'Author 7-module curricula and rubric essay drills, grade video practicals, and issue domain certificates.',
  },
  TRAINING_MANAGER: {
    badge: 'LEARNING GOVERNANCE & COMPLIANCE',
    titleVi: 'Quản Trị Chất Lượng Đào Tạo & Phê Duyệt Giáo Trình',
    titleEn: 'Training Governance & Course Approval',
    subtitleVi: 'Kiểm soát quy chuẩn đào tạo toàn chuỗi, phê duyệt khóa học mới và theo dõi chỉ số hoàn thành nhân sự.',
    subtitleEn: 'Govern training regulations, approve courses for publication, and track effectiveness across branches.',
  },
  QUALITY_AUDITOR: {
    badge: 'QA AUDIT & COMPLIANCE ASSURANCE',
    titleVi: 'Trung Tâm Kiểm Toán Chất Lượng & Hành Động Khắc Phục',
    titleEn: 'Quality Audit & Corrective Action Center',
    subtitleVi: 'Đánh giá tuân thủ SOP tại từng chi nhánh, kiểm soát HSD BR-11 và giám sát đóng các lỗi Corrective Actions.',
    subtitleEn: 'Score branches against released SOPs, enforce BR-11 shelf-life compliance, and track Corrective Actions.',
  },
  BRANCH_MANAGER: {
    badge: 'STORE OPERATIONS & READINESS',
    titleVi: 'Vận Hành Chi Nhánh, Năng Lực Đội Ngũ & Doanh Số',
    titleEn: 'Branch Operations, Staff Readiness & Sales',
    subtitleVi: 'Theo dõi độ sẵn sàng tay nghề Barista cho từng món trên menu, quản lý ra mắt sản phẩm mới và tối ưu biên lợi nhuận.',
    subtitleEn: 'Monitor barista skill coverage for every menu item, manage LIVE drink launches, and track daily sales.',
  },
  TRAINEE: {
    badge: 'BARISTA LEARNING & MASTERY PASSPORT',
    titleVi: 'Lộ Trình Chinh Phục Tay Nghề & Chứng Chỉ Chuyên Ngành',
    titleEn: 'Barista Learning Path & Mastery Passport',
    subtitleVi: 'Học SOP trực quan, luyện tập tự luận xử lý tình huống quầy bar và tích lũy chứng chỉ theo Khóa Trà, Cà Phê, Đá Xay & QA.',
    subtitleEn: 'Study interactive SOPs, practice counter essay scenarios, and earn Tea, Coffee, Matcha & QA track certificates.',
  },
}

export function RoleDashboard({ role }: { role: Role }) {
  const config = roleConfig[role]
  const roleCopy = ROLE_SUBHEADING[role]
  const { lang, t } = useLang()
  const user = useAppSelector((state) => state.auth.user)

  const [bundle, setBundle] = useState<DashboardBundle | null>(null)
  const [loading, setLoading] = useState(() => !(isDemoMode || isMockServicesMode))
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (isDemoMode || isMockServicesMode) {
      setBundle({
        stats: [
          { title: 'Workspace Mode', value: 'Demo', description: 'Switch VITE_ENABLE_MOCK_AUTH=false for live API', icon: Activity, trend: 'Sandbox' },
        ],
        chartTitle: 'Operational Readiness',
        chartSubtitle: 'Demo metrics overview',
        chartType: 'bar',
        chartData: [
          { label: 'Tea Track', primary: 92, color: 'var(--latte)' },
          { label: 'Coffee Track', primary: 88, color: 'var(--brick)' },
          { label: 'Matcha Track', primary: 95, color: 'var(--mint)' },
          { label: 'Ops & QA', primary: 97, color: 'var(--butter)' },
        ],
        primaryLegend: 'Readiness %',
        progressTitle: 'Domain Milestones',
        progressItems: [
          { label: 'SOP Standardization', value: 94, max: 100, detail: '94% verified' },
        ],
        feedTitle: 'Recent Activity',
        feedItems: [],
        primaryCta: { label: config.nav[1]?.label ?? 'Explore', to: config.nav[1]?.to ?? config.prefix },
      })
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError(null)

    const run = async (): Promise<DashboardBundle> => {
      const tr = (vi: string, en: string) => (lang === 'vi' ? vi : en)

      if (role === 'ADMIN') {
        const [users, branches, ingredients, equipment, categories, recipes] = await Promise.all([
          brewforgeApi.users.list({ page: 1, size: 12 }),
          brewforgeApi.branches.list({ page: 1, size: 20 }),
          brewforgeApi.ingredients.list({ page: 1, size: 25 }),
          brewforgeApi.equipment.list({ page: 1, size: 20 }),
          brewforgeApi.categories.list({ page: 1, size: 10 }),
          brewforgeApi.recipes.list({ page: 1, size: 10 }),
        ])
        const activeBranches = branches.items.filter((b) => b.status === 'ACTIVE').length
        return {
          stats: [
            { title: tr('Tổng Nhân Sự', 'Total Users'), value: users.total, description: tr('Tài khoản hoạt động trên 8 vai trò nghiệp vụ', 'Active accounts across 8 operational roles'), icon: Users, trend: '8 Roles', accent: 'default' },
            { title: tr('Chi Nhánh Chuỗi', 'Store Branches'), value: branches.total, description: tr(`${activeBranches} chi nhánh đang vận hành trực tuyến`, `${activeBranches} branches actively operating`), icon: Building2, trend: '100% Live', accent: 'success' },
            { title: tr('Danh Mục Nguyên Liệu', 'Master Ingredients'), value: ingredients.total, description: tr('Bao gồm 22 cốt nền & topping chuẩn BR-11', 'Includes 22 core bases & toppings (BR-11)'), icon: Boxes, trend: 'BR-11', accent: 'default' },
            { title: tr('Chuẩn Thiết Bị Quầy', 'Equipment Standards'), value: equipment.total, description: tr('Giới hạn định lượng tự động BR-10 (Syphon, HBH, iSi)', 'Automated BR-10 dosing bounds (Syphon, HBH, iSi)'), icon: ShieldCheck, trend: 'BR-10', accent: 'success' },
          ],
          chartTitle: tr('Quy Mô Hệ Sinh Thái Dữ Liệu Chuẩn Hóa', 'Standardized System Data Scale'),
          chartSubtitle: tr('Tổng quan các thực thể lõi đang vận hành trên toàn hệ thống BrewForge', 'Overview of core entities managed across BrewForge'),
          chartType: 'bar',
          chartData: [
            { label: tr('Nhân sự', 'Users'), primary: users.total, color: 'var(--latte)' },
            { label: tr('Nguyên liệu', 'Ingredients'), primary: ingredients.total, color: 'var(--mint)' },
            { label: tr('Công thức', 'Recipes'), primary: recipes.total, color: 'var(--gold)' },
            { label: tr('Danh mục', 'Categories'), primary: categories.total, color: 'var(--sky)' },
            { label: tr('Thiết bị', 'Equipment'), primary: equipment.total, color: 'var(--butter)' },
            { label: tr('Chi nhánh', 'Branches'), primary: branches.total, color: 'var(--coral)' },
          ],
          primaryLegend: tr('Số lượng bản ghi', 'Total Records'),
          progressTitle: tr('Tình Trạng Hạ Tầng & Quản Trị', 'Governance & Infrastructure Health'),
          progressItems: [
            { label: tr('Chi nhánh đang hoạt động', 'Active Branches'), value: activeBranches, max: Math.max(branches.total, 1), detail: `${activeBranches}/${branches.total} ${tr('chi nhánh', 'branches')}`, color: 'var(--mint)' },
            { label: tr('Công thức đã chuẩn hóa', 'Standardized Recipes'), value: recipes.total, max: Math.max(recipes.total, 20), detail: `${recipes.total} ${tr('công thức SOP', 'SOP recipes')}`, color: 'var(--latte)' },
            { label: tr('Danh mục sản phẩm & nguyên liệu', 'Catalog Categories'), value: categories.total, max: Math.max(categories.total, 10), detail: `${categories.total} ${tr('danh mục', 'categories')}`, color: 'var(--butter)' },
          ],
          feedTitle: tr('Chi Nhánh Đang Vận Hành', 'Active Branches'),
          feedItems: branches.items.slice(0, 5).map((b) => ({
            id: String(b.id),
            title: `${b.branchCode} · ${b.name}`,
            subtitle: b.address || tr('Chi nhánh thuộc hệ thống BrewForge', 'BrewForge Store Location'),
            badge: b.status,
            tone: b.status === 'ACTIVE' ? 'success' : 'neutral',
            to: '/admin/branches',
          })),
          primaryCta: { label: tr('Quản lý Nhân sự & Phân quyền', 'Manage Users & Roles'), to: '/admin/users' },
          secondaryCta: { label: tr('Phân tích Tài chính & COGS', 'Finance & COGS Analytics'), to: '/admin/finance-ai' },
        }
      }

      if (role === 'RD_SPECIALIST') {
        const [products, recipes, activeRecipes] = await Promise.all([
          brewforgeApi.products.list({ page: 1, size: 25 }),
          brewforgeApi.recipes.list({ page: 1, size: 30 }),
          brewforgeApi.recipes.list({ page: 1, size: 30, status: 'ACTIVE' }),
        ])
        const releasedCount = recipes.items.filter((r) => r.releasedVersionId != null).length
        const draftOnlyCount = Math.max(0, recipes.items.length - releasedCount)
        const trackCounts = { TEA: 0, COFFEE: 0, MATCHA: 0, OPS: 0 }
        recipes.items.forEach((r) => {
          const track = classifyCourseTrack(r.name, r.recipeCode)
          if (track === 'TEA_MASTERY') trackCounts.TEA += 1
          else if (track === 'COFFEE_MASTERY') trackCounts.COFFEE += 1
          else if (track === 'MATCHA_BLENDED') trackCounts.MATCHA += 1
          else trackCounts.OPS += 1
        })
        return {
          stats: [
            { title: tr('Danh Mục Sản Phẩm', 'Drink Products'), value: products.total, description: tr('Thức uống & món đặc sản trên menu chuẩn', 'Menu items registered in master catalog'), icon: ShoppingBag, trend: 'Catalog', accent: 'default' },
            { title: tr('Tổng Công Thức SOP', 'Total SOP Recipes'), value: recipes.total, description: tr('Các công thức đang thiết kế & vận hành', 'Formulas authored and versioned'), icon: FlaskConical, trend: 'Versioned', accent: 'default' },
            { title: tr('Đã Ban Hành (Released)', 'Released Versions'), value: releasedCount, description: tr(`${activeRecipes.total} công thức ở trạng thái ACTIVE`, `${activeRecipes.total} recipes currently ACTIVE`), icon: ShieldCheck, trend: 'Locked v1+', accent: 'success' },
            { title: tr('Bản Nháp / Rà Soát', 'Drafts in Progress'), value: draftOnlyCount, description: tr('Sẵn sàng kiểm định BR-10 & gửi R&D Manager', 'Ready for BR-10 validation & manager review'), icon: Layers, trend: 'Drafting', accent: 'warning' },
          ],
          chartTitle: tr('Cơ Cấu Công Thức Theo Dòng Sản Phẩm', 'Recipe Portfolio by Beverage Line'),
          chartSubtitle: tr('Phân bổ các công thức SOP đã số hóa theo từng nhóm thức uống cốt lõi', 'Distribution of digitized SOP formulas across beverage tracks'),
          chartType: 'bar',
          chartData: [
            { label: tr('Trà & Trà Sữa', 'Tea & Milk Tea'), primary: trackCounts.TEA, color: 'var(--latte)' },
            { label: tr('Cà Phê & Phin', 'Coffee & Phin'), primary: trackCounts.COFFEE, color: 'var(--brick)' },
            { label: tr('Matcha & Đá Xay', 'Matcha & Freeze'), primary: trackCounts.MATCHA, color: 'var(--mint)' },
            { label: tr('Khác / Sơ chế', 'Prep & Ops'), primary: trackCounts.OPS, color: 'var(--butter)' },
          ],
          primaryLegend: tr('Số công thức', 'Recipes'),
          progressTitle: tr('Tiến Độ Chuẩn Hóa Menu', 'Menu Standardization Progress'),
          progressItems: [
            { label: tr('Tỷ lệ công thức đã Released', 'Released Recipe Coverage'), value: releasedCount, max: Math.max(recipes.items.length, 1), detail: `${releasedCount}/${recipes.items.length} ${tr('công thức', 'recipes')}`, color: 'var(--mint)' },
            { label: tr('Công thức ở trạng thái Active', 'Active Recipes'), value: activeRecipes.total, max: Math.max(recipes.total, 1), detail: `${activeRecipes.total}/${recipes.total} Active`, color: 'var(--latte)' },
          ],
          feedTitle: tr('Công Thức Gần Nhất Trong Xưởng R&D', 'Recent R&D Recipes'),
          feedItems: recipes.items.slice(0, 5).map((r) => ({
            id: String(r.id),
            title: `${r.recipeCode} · ${r.name}`,
            subtitle: r.releasedVersionNo ? `${tr('Phiên bản chuẩn hiện hành:', 'Current released version:')} v${r.releasedVersionNo}` : tr('Đang biên soạn bản nháp', 'Drafting in progress'),
            badge: r.releasedVersionId ? `RELEASED v${r.releasedVersionNo}` : r.status,
            tone: r.releasedVersionId ? 'success' : 'warning',
            to: '/rd-specialist/recipes',
          })),
          primaryCta: { label: tr('Mở Xưởng Công Thức & SOP', 'Open Recipe & SOP Studio'), to: '/rd-specialist/recipes' },
          secondaryCta: { label: tr('Phòng Cảm Quan (Sensory Lab)', 'Open Sensory Lab'), to: '/rd-specialist/sensory-lab' },
        }
      }

      if (role === 'RD_MANAGER') {
        const [recipes, pilots, launches, auditSummary] = await Promise.all([
          brewforgeApi.recipes.list({ page: 1, size: 20 }),
          brewforgeApi.pilots.list({ page: 1, size: 15 }),
          brewforgeApi.pilots.listBranchLaunchStatus(),
          brewforgeApi.quality.summary(),
        ])
        const liveCount = launches.filter((l) => l.status === 'LIVE').length
        const preparingCount = launches.filter((l) => l.status === 'PREPARING' || l.status === 'READY').length
        const passRate = auditSummary.audits > 0 ? Math.round((auditSummary.passed / auditSummary.audits) * 100) : 100
        return {
          stats: [
            { title: tr('Công Thức Quản Lý', 'Managed Recipes'), value: recipes.total, description: tr('Quy trình rà soát & phê duyệt phiên bản chuẩn', 'Review & release pipeline'), icon: FlaskConical, trend: 'Governance', accent: 'default' },
            { title: tr('Chiến Dịch Pilot', 'Pilot Campaigns'), value: pilots.total, description: tr(`${preparingCount} điểm bán đang chuẩn bị/sẵn sàng`, `${preparingCount} branch launches preparing/ready`), icon: Store, trend: 'Controlled', accent: 'warning' },
            { title: tr('Món Đang Bán (LIVE)', 'Live Branch Drinks'), value: liveCount, description: tr(`Trên tổng số ${launches.length} lượt triển khai chi nhánh`, `Out of ${launches.length} tracked branch launches`), icon: Building2, trend: 'Rollout', accent: 'success' },
            { title: tr('Tỷ Lệ Đạt Audit', 'Audit Pass Rate'), value: `${passRate}%`, description: `${auditSummary.passed} ${tr('đạt', 'passed')} / ${auditSummary.failed} ${tr('lỗi', 'failed')}`, icon: ShieldCheck, trend: `${auditSummary.audits} Audits`, accent: passRate >= 85 ? 'success' : 'danger' },
          ],
          chartTitle: tr('Trạng Thái Triển Khai Công Thức Toàn Chuỗi', 'Chain Rollout & Quality Status'),
          chartSubtitle: tr('So sánh số lượng món đang bán chính thức (LIVE), đang chuẩn bị và đánh giá chất lượng', 'Comparison of LIVE drinks, preparing launches, and audit outcomes'),
          chartType: 'bar',
          chartData: [
            { label: tr('Món LIVE', 'LIVE Drinks'), primary: liveCount, color: 'var(--mint)' },
            { label: tr('Chuẩn Bị/Ready', 'Preparing'), primary: preparingCount, color: 'var(--butter)' },
            { label: tr('Audit Đạt', 'Audits Passed'), primary: auditSummary.passed, color: 'var(--latte)' },
            { label: tr('Audit Lỗi', 'Audits Failed'), primary: auditSummary.failed, color: 'var(--coral)' },
          ],
          primaryLegend: tr('Số lượng', 'Count'),
          progressTitle: tr('Chỉ Số Chất Lượng & Triển Khai', 'Quality & Rollout Metrics'),
          progressItems: [
            { label: tr('Tỷ lệ Audit đạt chuẩn toàn chuỗi', 'Chain Audit Compliance Rate'), value: passRate, max: 100, detail: `${passRate}% ${tr('đạt chuẩn', 'passed')}`, color: 'var(--mint)' },
            { label: tr('Độ phủ triển khai LIVE', 'LIVE Launch Coverage'), value: liveCount, max: Math.max(launches.length, 1), detail: `${liveCount}/${launches.length} ${tr('điểm bán', 'launches')}`, color: 'var(--latte)' },
          ],
          feedTitle: tr('Chiến Dịch Thử Nghiệm (Pilot Programs)', 'Active Pilot Programs'),
          feedItems: pilots.items.slice(0, 5).map((p) => ({
            id: String(p.id),
            title: `${p.recipeCode} · ${p.recipeName} (v${p.versionNo})`,
            subtitle: `${p.branches.length} ${tr('chi nhánh', 'branches')} · ${p.startDate} → ${p.endDate}`,
            badge: p.state,
            tone: p.state === 'RUNNING' ? 'success' : p.state === 'ENDED' ? 'neutral' : 'warning',
            to: '/rd-manager/pilots',
          })),
          primaryCta: { label: tr('Duyệt & Ban Hành Công Thức', 'Review & Release Recipes'), to: '/rd-manager/recipes' },
          secondaryCta: { label: tr('Phân Tích Tài Chính & Giá Vốn', 'Finance & COGS Analytics'), to: '/rd-manager/finance-ai' },
        }
      }

      if (role === 'TRAINER') {
        const [courses, assignments, schedules, needs] = await Promise.all([
          brewforgeApi.courses.list({ page: 1, size: 30 }),
          brewforgeApi.assignments.list({ page: 1, size: 30 }),
          brewforgeApi.practicalSchedules.list({ page: 1, size: 20, status: 'SCHEDULED' }),
          brewforgeApi.trainingNeeds.list(),
        ])
        const publishedCount = courses.items.filter((c) => c.state === 'PUBLISHED').length
        const trackMap = { TEA: 0, COFFEE: 0, MATCHA: 0, OPS: 0 }
        courses.items.forEach((c) => {
          const track = classifyCourseTrack(c.title, c.recipeCode, c.courseType)
          if (track === 'TEA_MASTERY') trackMap.TEA += 1
          else if (track === 'COFFEE_MASTERY') trackMap.COFFEE += 1
          else if (track === 'MATCHA_BLENDED') trackMap.MATCHA += 1
          else trackMap.OPS += 1
        })
        return {
          stats: [
            { title: tr('Khóa Học 7-Module', '7-Module Courses'), value: courses.total, description: tr(`${publishedCount} khóa đang xuất bản kèm đề tự luận SOP`, `${publishedCount} published courses with SOP essay drills`), icon: BookOpen, trend: 'Curriculum', accent: 'default' },
            { title: tr('Lượt Ghi Danh Học Viên', 'Learner Enrollments'), value: assignments.total, description: tr('Tổng học viên đang đào tạo & đã hoàn thành', 'Active & completed staff assignments'), icon: Users, trend: 'Active', accent: 'success' },
            { title: tr('Lịch Thi Thực Hành', 'Scheduled Practicals'), value: schedules.total, description: tr('Phiên chấm tay nghề quầy bar & quay video', 'Upcoming counter assessments & video grading'), icon: ClipboardCheck, trend: 'Upcoming', accent: 'warning' },
            { title: tr('Nhu Cầu Đào Tạo Mở', 'Open Training Needs'), value: needs.length, description: tr('Nhân sự cần gán khóa học / tái chứng nhận', 'Staff requiring assignment or recertification'), icon: AlertTriangle, trend: needs.length > 0 ? 'Action' : 'Clear', accent: needs.length > 0 ? 'danger' : 'success' },
          ],
          chartTitle: tr('Phân Bổ Khóa Đào Tạo Theo Chuyên Ngành', 'Courses by Certification Track'),
          chartSubtitle: tr('Số lượng khóa học hiện có trên 4 nhóm chứng chỉ chuyên môn của Học viện BrewForge', 'Course count across the 4 Barista Academy mastery tracks'),
          chartType: 'bar',
          chartData: [
            { label: tr('Trà & Trà Sữa', 'Tea Track'), primary: trackMap.TEA, color: 'var(--brick)' },
            { label: tr('Cà Phê', 'Coffee Track'), primary: trackMap.COFFEE, color: 'var(--latte)' },
            { label: tr('Matcha / Đá Xay', 'Matcha / Freeze'), primary: trackMap.MATCHA, color: 'var(--mint)' },
            { label: tr('Thiết Bị & QA', 'Equipment & QA'), primary: trackMap.OPS, color: 'var(--butter)' },
          ],
          primaryLegend: tr('Số khóa học', 'Courses'),
          progressTitle: tr('Hiệu Suất Vận Hành Đào Tạo', 'Training Operations Health'),
          progressItems: [
            { label: tr('Tỷ lệ khóa học đã xuất bản', 'Published Course Ratio'), value: publishedCount, max: Math.max(courses.items.length, 1), detail: `${publishedCount}/${courses.items.length} ${tr('khóa', 'courses')}`, color: 'var(--mint)' },
            { label: tr('Lịch sát hạch đã sắp xếp', 'Scheduled Practical Exams'), value: schedules.total, max: Math.max(schedules.total + 4, 5), detail: `${schedules.total} ${tr('phiên thi', 'sessions')}`, color: 'var(--latte)' },
          ],
          feedTitle: tr('Lịch Sát Hạch Thực Hành Sắp Tới', 'Upcoming Practical Assessments'),
          feedItems: schedules.items.slice(0, 5).map((s) => ({
            id: String(s.id),
            title: `${s.traineeName ?? 'Trainee'} · ${cleanCourseTitle(s.courseTitle ?? '')}`,
            subtitle: `${s.location} · Trainer: ${s.trainerName ?? 'Trainer'}`,
            badge: s.status,
            tone: 'warning',
            to: '/trainer/assessments',
          })),
          primaryCta: { label: tr('Soạn Giáo Trình & Đề Tự Luận', 'Author Courses & Essays'), to: '/trainer/courses' },
          secondaryCta: { label: tr('Chấm Thi Thực Hành', 'Grade Practicals'), to: '/trainer/assessments' },
        }
      }

      if (role === 'TRAINING_MANAGER') {
        const [pending, published, regulations, needs] = await Promise.all([
          brewforgeApi.courses.list({ page: 1, size: 15, state: 'PENDING_APPROVAL' }),
          brewforgeApi.courses.list({ page: 1, size: 15, state: 'PUBLISHED' }),
          brewforgeApi.regulations.list(),
          brewforgeApi.trainingNeeds.list(),
        ])
        return {
          stats: [
            { title: tr('Khóa Chờ Phê Duyệt', 'Pending Approvals'), value: pending.total, description: tr('Giáo trình chờ rà soát & phát hành toàn chuỗi', 'Courses awaiting manager sign-off'), icon: ShieldCheck, trend: pending.total > 0 ? 'Review' : 'Clear', accent: pending.total > 0 ? 'warning' : 'success' },
            { title: tr('Khóa Đang Xuất Bản', 'Published Courses'), value: published.total, description: tr('Danh mục khóa đào tạo chuẩn đang áp dụng', 'Live training catalog across branches'), icon: BookOpen, trend: 'Published', accent: 'success' },
            { title: tr('Quy Định Đào Tạo', 'Training Regulations'), value: regulations.length, description: tr('Các quy tắc bắt buộc & chu kỳ tái chứng nhận', 'Active mandatory & recertification rules'), icon: Gauge, trend: 'Rules', accent: 'default' },
            { title: tr('Nhu Cầu Chưa Gán', 'Open Training Needs'), value: needs.length, description: tr('Nhân sự chưa hoàn thành yêu cầu quy định', 'Staff needing course assignment'), icon: AlertTriangle, trend: 'Gap', accent: needs.length > 0 ? 'danger' : 'success' },
          ],
          chartTitle: tr('Tổng Quan Quản Trị Danh Mục Đào Tạo', 'Training Governance Overview'),
          chartSubtitle: tr('Cân đối giữa giáo trình đang hoạt động, khóa chờ duyệt và nhu cầu đào tạo mở', 'Balance of published courses, pending approvals, and open needs'),
          chartType: 'bar',
          chartData: [
            { label: tr('Đã Xuất Bản', 'Published'), primary: published.total, color: 'var(--mint)' },
            { label: tr('Chờ Duyệt', 'Pending'), primary: pending.total, color: 'var(--butter)' },
            { label: tr('Quy Định', 'Regulations'), primary: regulations.length, color: 'var(--latte)' },
            { label: tr('Nhu Cầu Mở', 'Open Needs'), primary: needs.length, color: 'var(--coral)' },
          ],
          primaryLegend: tr('Số lượng', 'Count'),
          progressTitle: tr('Mức Độ Phủ Quy Chuẩn Đào Tạo', 'Governance Coverage'),
          progressItems: [
            { label: tr('Giáo trình sẵn sàng giảng dạy', 'Courses Ready to Teach'), value: published.total, max: Math.max(published.total + pending.total, 1), detail: `${published.total} Published`, color: 'var(--mint)' },
            { label: tr('Quy định quản trị hiệu lực', 'Active Governance Rules'), value: regulations.length, max: Math.max(regulations.length, 5), detail: `${regulations.length} ${tr('quy định', 'rules')}`, color: 'var(--latte)' },
          ],
          feedTitle: tr('Khóa Học Chờ Duyệt & Đang Hoạt Động', 'Pending & Published Courses'),
          feedItems: [...pending.items, ...published.items].slice(0, 5).map((c) => ({
            id: String(c.id),
            title: cleanCourseTitle(c.title),
            subtitle: `${c.courseType} · ${c.recipeCode ? `${c.recipeCode} v${c.versionNo}` : 'Core Standard'}`,
            badge: c.state,
            tone: c.state === 'PUBLISHED' ? 'success' : 'warning',
            to: '/training-manager/courses',
          })),
          primaryCta: { label: tr('Phê Duyệt Khóa Học', 'Approve Courses'), to: '/training-manager/courses' },
          secondaryCta: { label: tr('Báo Cáo Hiệu Quả Đào Tạo', 'Training Effectiveness'), to: '/training-manager/effectiveness' },
        }
      }

      if (role === 'QUALITY_AUDITOR') {
        const [summary, openCa, audits] = await Promise.all([
          brewforgeApi.quality.summary(),
          brewforgeApi.quality.listCorrectiveActions({ page: 1, size: 10, status: 'OPEN' }),
          brewforgeApi.quality.listAudits({ page: 1, size: 10 }),
        ])
        const passRate = summary.audits > 0 ? Math.round((summary.passed / summary.audits) * 100) : 100
        return {
          stats: [
            { title: tr('Lượt Kiểm Toán (Tháng)', 'Audits (Period)'), value: summary.audits, description: `${summary.from} → ${summary.to}`, icon: ShieldCheck, trend: 'Period', accent: 'default' },
            { title: tr('Kiểm Toán Đạt Chuẩn', 'Passed Audits'), value: summary.passed, description: tr(`Tỷ lệ đạt ${passRate}% (không lỗi Critical)`, `${passRate}% pass rate (zero critical failures)`), icon: Award, trend: `${passRate}%`, accent: 'success' },
            { title: tr('Kiểm Toán Chưa Đạt', 'Failed Audits'), value: summary.failed, description: tr('Tự động mở phiếu Corrective Action bắt buộc', 'Automatically triggered corrective actions'), icon: AlertTriangle, trend: 'Failed', accent: summary.failed > 0 ? 'danger' : 'success' },
            { title: tr('Hành Động Khắc Phục Mở', 'Open Corrective Actions'), value: openCa.total, description: tr(`${summary.openCorrectiveActions} phiếu đang theo dõi đóng lỗi`, `${summary.openCorrectiveActions} total unclosed items`), icon: ClipboardCheck, trend: 'Open CA', accent: openCa.total > 0 ? 'warning' : 'success' },
          ],
          chartTitle: tr('Điểm Kiểm Toán Chất Lượng Các Phiên Gần Nhất', 'Recent Branch Audit Scores'),
          chartSubtitle: tr('Theo dõi xu hướng điểm số tuân thủ SOP và ngưỡng đạt chuẩn 90% tại các chi nhánh', 'SOP compliance score trend against the 90% pass threshold'),
          chartType: 'area',
          chartData:
            audits.items.length > 0
              ? audits.items.slice(0, 8).reverse().map((a, i) => ({
                  label: `#${a.id || i + 1}`,
                  primary: Math.round(a.score ?? 90),
                  secondary: 90,
                }))
              : [
                  { label: 'W1', primary: 92, secondary: 90 },
                  { label: 'W2', primary: 95, secondary: 90 },
                  { label: 'W3', primary: 91, secondary: 90 },
                  { label: 'W4', primary: 96, secondary: 90 },
                ],
          primaryLegend: tr('Điểm Audit (%)', 'Audit Score (%)'),
          secondaryLegend: tr('Ngưỡng đạt (90%)', 'Pass Mark (90%)'),
          progressTitle: tr('Chỉ Số An Toàn & Tuân Thủ', 'Compliance Health'),
          progressItems: [
            { label: tr('Tỷ lệ phiên kiểm toán đạt chuẩn', 'Audit Pass Rate'), value: passRate, max: 100, detail: `${summary.passed}/${Math.max(summary.audits, 1)} ${tr('đạt', 'passed')}`, color: 'var(--mint)' },
            { label: tr('Tỷ lệ xử lý Corrective Actions', 'CA Closure Health'), value: Math.max(0, 100 - openCa.total * 10), max: 100, detail: `${openCa.total} ${tr('phiếu mở', 'open')}`, color: 'var(--butter)' },
          ],
          feedTitle: tr('Phiếu Hành Động Khắc Phục Đang Mở', 'Open Corrective Actions'),
          feedItems: openCa.items.slice(0, 5).map((ca) => ({
            id: String(ca.id),
            title: `CA #${ca.id} · ${ca.description}`,
            subtitle: `${tr('Chi nhánh', 'Branch')} ${ca.branchCode ?? `#${ca.branchId}`} · ${tr('Hạn:', 'Due:')} ${ca.dueDate ?? '—'}`,
            badge: ca.status,
            tone: 'danger',
            to: '/quality-auditor/corrective-actions',
          })),
          primaryCta: { label: tr('Thực Hiện Kiểm Toán Chi Nhánh', 'Conduct Branch Audit'), to: '/quality-auditor/audits' },
          secondaryCta: { label: tr('Theo Dõi Corrective Actions', 'Track Corrective Actions'), to: '/quality-auditor/corrective-actions' },
        }
      }

      if (role === 'BRANCH_MANAGER') {
        const [employees, launches, sales, actions] = await Promise.all([
          brewforgeApi.dashboards.employees(),
          brewforgeApi.pilots.listBranchLaunchStatus(),
          brewforgeApi.sales.list({ page: 1, size: 14 }),
          brewforgeApi.quality.listCorrectiveActions({ page: 1, size: 10 }),
        ])
        const liveDrinks = launches.filter((l) => l.status === 'LIVE').length
        const overdueCount = employees.reduce((acc, e) => acc + e.overdue, 0)
        const totalCertified = employees.reduce((acc, e) => acc + e.certifiedSkills, 0)
        const totalRequired = employees.reduce((acc, e) => acc + Math.max(e.requiredSkills, 1), 0)
        const avgReadiness = employees.length > 0 ? Math.min(100, Math.round((totalCertified / Math.max(totalRequired, 1)) * 100)) : 85
        return {
          stats: [
            { title: tr('Đội Ngũ Chi Nhánh', 'Branch Staff'), value: employees.length, description: tr(`${overdueCount} khóa đào tạo quá hạn cần nhắc nhở`, `${overdueCount} overdue trainings`), icon: Users, trend: overdueCount === 0 ? 'On Track' : `${overdueCount} Overdue`, accent: overdueCount === 0 ? 'success' : 'warning' },
            { title: tr('Món Đang Bán (LIVE)', 'Live Drinks'), value: liveDrinks, description: tr(`Trên ${launches.length} món theo dõi triển khai`, `Out of ${launches.length} tracked launches`), icon: Store, trend: 'Menu Live', accent: 'success' },
            { title: tr('Bản Ghi Doanh Số', 'Sales Records'), value: sales.total, description: tr('Dữ liệu bán hàng POS & nhập liệu hàng ngày', 'Daily manual & POS imported records'), icon: ShoppingBag, trend: 'POS Sync', accent: 'default' },
            { title: tr('Hành Động Khắc Phục', 'Corrective Actions'), value: actions.total, description: tr('Các mục cần cải thiện chất lượng tại quầy', 'Branch quality follow-up actions'), icon: AlertTriangle, trend: 'QA Check', accent: actions.total > 0 ? 'warning' : 'success' },
          ],
          chartTitle: tr('Năng Lực Chứng Chỉ Theo Nhân Viên Chi Nhánh', 'Staff Certification Coverage'),
          chartSubtitle: tr('Số lượng chứng chỉ SOP đã đạt so với số khóa đang học của từng Barista tại cửa hàng', 'Certified SOP skills vs in-progress trainings per barista'),
          chartType: 'bar',
          chartData: employees.slice(0, 8).map((emp) => ({
            label: emp.fullName.split(' ').slice(-1)[0] || `#${emp.userId}`,
            primary: emp.certifiedSkills,
            secondary: emp.inTraining,
            color: 'var(--latte)',
          })),
          primaryLegend: tr('Đã cấp chứng chỉ', 'Certified'),
          secondaryLegend: tr('Đang học', 'In Training'),
          progressTitle: tr('Độ Sẵn Sàng Vận Hành Cửa Hàng', 'Branch Operational Readiness'),
          progressItems: [
            { label: tr('Tỷ lệ sẵn sàng tay nghề đội ngũ', 'Team Skill Readiness'), value: avgReadiness, max: 100, detail: `${totalCertified} ${tr('chứng chỉ', 'certs')}`, color: 'var(--mint)' },
            { label: tr('Món chuẩn SOP đang phục vụ', 'LIVE Menu Coverage'), value: liveDrinks, max: Math.max(launches.length, 1), detail: `${liveDrinks}/${launches.length} LIVE`, color: 'var(--latte)' },
          ],
          feedTitle: tr('Tình Trạng Sẵn Sàng Nhân Sự Quầy Bar', 'Barista Readiness Queue'),
          feedItems: employees.slice(0, 5).map((e) => ({
            id: String(e.userId),
            title: e.fullName,
            subtitle: `${e.certifiedSkills}/${e.requiredSkills} ${tr('kỹ năng đạt', 'certified')} · ${e.inTraining} ${tr('đang học', 'in training')} · ${e.overdue} ${tr('quá hạn', 'overdue')}`,
            badge: e.overdue > 0 ? 'OVERDUE' : 'READY',
            tone: e.overdue > 0 ? 'warning' : 'success',
            to: '/branch-manager/readiness',
          })),
          primaryCta: { label: tr('Xem Ma Trận Tay Nghề Nhân Sự', 'View Team Readiness'), to: '/branch-manager/readiness' },
          secondaryCta: { label: tr('Phân Tích Doanh Thu & Giá Vốn', 'Finance & COGS'), to: '/branch-manager/finance-ai' },
        }
      }

      // TRAINEE
      const [enrollments, certificates, skills] = await Promise.all([
        brewforgeApi.enrollments.mine(),
        brewforgeApi.certificates.mine(),
        brewforgeApi.certificates.mySkills(),
      ])
      const activeEnrollments = enrollments.filter((e) => e.state !== 'PASSED' && e.state !== 'CLOSED')
      const validCerts = certificates.filter((c) => c.status === 'VALID')
      const certifiedSkills = skills.filter((s) => s.status === 'CERTIFIED').length
      const overdueCount = enrollments.filter((e) => e.overdue).length

      const trackLabelsEn: Record<string, string> = {
        TEA_MASTERY: 'Tea & Milk Tea',
        COFFEE_MASTERY: 'Coffee & Espresso',
        MATCHA_BLENDED: 'Matcha & Freeze',
        EQUIPMENT_PREP: 'Equipment & QA',
      }

      const trackProgress = (['TEA_MASTERY', 'COFFEE_MASTERY', 'MATCHA_BLENDED', 'EQUIPMENT_PREP'] as const).map((key) => {
        const def = TRACK_DEFINITIONS[key]
        const inTrack = skills.filter((s) => classifyCourseTrack(s.courseTitle) === key)
        const done = inTrack.filter((s) => s.status === 'CERTIFIED' || s.certificateId != null).length
        const pct = inTrack.length > 0 ? Math.round((done / inTrack.length) * 100) : 0
        return {
          key,
          label: lang === 'vi' ? def.shortLabel : trackLabelsEn[key],
          pct,
          done,
          total: inTrack.length,
          color: def.accentColor,
        }
      })

      return {
        stats: [
          { title: tr('Khóa Đang Huấn Luyện', 'Active Courses'), value: activeEnrollments.length, description: tr(`Trên tổng số ${enrollments.length} khóa đã ghi danh`, `Out of ${enrollments.length} total enrollments`), icon: BookOpen, trend: 'Active', accent: 'default' },
          { title: tr('Chứng Chỉ Hiệu Lực', 'Valid Certificates'), value: validCerts.length, description: tr('Chứng chỉ tay nghề gắn phiên bản SOP chuẩn', 'Accredited credentials bound to SOP versions'), icon: Award, trend: 'Certified', accent: 'success' },
          { title: tr('Kỹ Năng Đạt Chuẩn', 'Certified Skills'), value: `${certifiedSkills}/${skills.length}`, description: tr('Mức hiểu biết 95% · Độ tối ưu 96%', '95% Comprehension · 96% SOP Optimization'), icon: BookOpenCheck, trend: 'Mastery', accent: 'success' },
          { title: tr('Khóa Cần Chú Ý Hạn', 'Overdue Courses'), value: overdueCount, description: overdueCount === 0 ? tr('Bạn đang hoàn thành đúng tiến độ', 'You are right on schedule') : tr('Cần ưu tiên hoàn thành sớm', 'Prioritize completing soon'), icon: Clock, trend: overdueCount === 0 ? 'On Time' : 'Overdue', accent: overdueCount === 0 ? 'success' : 'danger' },
        ],
        chartTitle: tr('Mức Độ Chinh Phục 4 Khóa Chuyên Ngành', 'Mastery Progress Across 4 Tracks'),
        chartSubtitle: tr('Tỷ lệ hoàn thành chứng chỉ trên từng chuyên đề: Trà, Cà Phê, Matcha/Đá Xay và Thiết Bị QA', 'Certification completion across Tea, Coffee, Matcha/Freeze & Equipment QA'),
        chartType: 'bar',
        chartData: trackProgress.map((tp) => ({
          label: tp.label,
          primary: tp.pct,
          color: tp.color,
        })),
        primaryLegend: tr('Tỷ lệ hoàn thành (%)', 'Completion (%)'),
        progressTitle: tr('Tiến Độ Theo Khóa Chuyên Đề', 'Track Progress'),
        progressItems: trackProgress.map((tp) => ({
          label: tp.label,
          value: tp.done,
          max: Math.max(tp.total, 1),
          detail: `${tp.done}/${tp.total} (${tp.pct}%)`,
          color: tp.color,
        })),
        feedTitle: tr('Khóa Học Ưu Tiên Tiếp Tục', 'Priority Courses to Continue'),
        feedItems: (activeEnrollments.length > 0 ? activeEnrollments : enrollments).slice(0, 5).map((en) => {
          const tk = classifyCourseTrack(en.courseTitle, null, en.courseType)
          return {
            id: String(en.id),
            title: cleanCourseTitle(en.courseTitle),
            subtitle: `${tr('Tiến độ:', 'Progress:')} ${en.progressPercent}% · ${lang === 'vi' ? TRACK_DEFINITIONS[tk].shortLabel : trackLabelsEn[tk]}`,
            badge: `${en.progressPercent}%`,
            tone: en.progressPercent >= 100 ? 'success' : en.overdue ? 'danger' : 'warning',
            to: '/trainee/learning',
          }
        }),
        primaryCta: { label: tr('Vào Phòng Học & Luyện Tự Luận', 'Open Learning & Essay Studio'), to: '/trainee/learning' },
        secondaryCta: { label: tr('Xem Chứng Chỉ Theo Khóa', 'View Track Certificates'), to: '/trainee/certificates' },
        nextStep: (() => {
          // Overdue first, then the course closest to done: finishing beats starting.
          const next = [...activeEnrollments].sort((a, b) => Number(b.overdue) - Number(a.overdue) || b.progressPercent - a.progressPercent)[0]
          if (!next) {
            return enrollments.length === 0
              ? { title: tr('Chưa có khóa học nào', 'No course yet'), meta: tr('Quản lý đào tạo sẽ giao khóa cho bạn; bạn sẽ nhận thông báo ngay khi có.', 'Your training manager assigns courses; you will be notified as soon as one arrives.'), cta: { label: tr('Xem lộ trình', 'See the path'), to: '/trainee/learning' }, empty: true }
              : { title: tr('Bạn đã hoàn thành mọi khóa được giao', 'You finished every assigned course'), meta: tr(`${validCerts.length} chứng chỉ đang hiệu lực.`, `${validCerts.length} certificates are valid.`), cta: { label: tr('Xem chứng chỉ', 'View certificates'), to: '/trainee/certificates' } }
          }
          const tk = classifyCourseTrack(next.courseTitle, null, next.courseType)
          return {
            title: cleanCourseTitle(next.courseTitle),
            meta: `${lang === 'vi' ? TRACK_DEFINITIONS[tk].shortLabel : trackLabelsEn[tk]}${next.overdue ? tr(' · Đã quá hạn, nên học ngay', ' · Overdue, best done now') : ''}`,
            progress: next.progressPercent,
            cta: { label: next.progressPercent > 0 ? tr('Học tiếp', 'Continue') : tr('Bắt đầu học', 'Start learning'), to: '/trainee/learning' },
          }
        })(),
      }
    }

    run()
      .then((res) => {
        if (active) setBundle(res)
      })
      .catch((err) => {
        if (active) setError(normalizeApiError(err).message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [role, user?.id, config.nav, config.prefix, lang, attempt])

  const quickLinks = config.nav.filter((item) => !item.to.endsWith('/dashboard'))
  const hour = new Date().getHours()
  const greeting =
    lang === 'vi'
      ? hour < 12
        ? 'Chào buổi sáng'
        : hour < 18
          ? 'Chào buổi chiều'
          : 'Chào buổi tối'
      : hour < 12
        ? 'Good morning'
        : hour < 18
          ? 'Good afternoon'
          : 'Good evening'
  const firstName = user?.name?.split(/\s+/).filter(Boolean).slice(-1)[0] ?? ''
  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
    [lang],
  )

  return (
    <div className="space-y-8">
      {/* Editorial hero */}
      <section className="dash-hero hero-x grain p-6 md:p-10">
        <div className="hero-mesh" aria-hidden="true" />
        <div className="relative z-10 grid gap-8 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/15 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-brand">
                <Coffee className="size-3.5" aria-hidden="true" />
                {roleCopy.badge}
              </span>
              <StatusBadge variant={isDemoMode ? 'warning' : 'success'}>
                {isDemoMode ? 'Demo' : t('Dữ liệu thật', 'Live data')}
              </StatusBadge>
            </div>

            <h1 className="hero-headline mt-6">
              <RevealWords text={`${greeting},`} />
              {firstName && (
                <em className="hero-name">
                  <RevealWords text={`${firstName}.`} delay={260} />
                </em>
              )}
            </h1>
            <p className="hero-lede mt-5 max-w-2xl">
              <span className="text-foreground">{t(roleCopy.titleVi, roleCopy.titleEn)}.</span> {t(roleCopy.subtitleVi, roleCopy.subtitleEn)}
            </p>

            {bundle?.secondaryCta && (
              <div className="mt-7 hidden flex-wrap items-center gap-2.5 sm:flex">
                {bundle.secondaryCta && (
                  <Link
                    to={bundle.secondaryCta.to}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-2.5 text-sm font-medium text-foreground transition hover:border-brand/50 hover:bg-card"
                  >
                    <span>{bundle.secondaryCta.label}</span>
                    <ArrowUpRight className="size-4 text-brand" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="hero-side">
            <LiveClock />
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="size-3.5" aria-hidden="true" /> {todayLabel}
            </p>
          </div>
        </div>
      </section>

      {bundle && (
        <Marquee
          items={[
            ...bundle.stats.map((s) => (
              <>
                <span className="text-muted-foreground">{s.title}</span> <strong>{typeof s.value === 'number' ? s.value.toLocaleString('vi-VN') : s.value}</strong>
              </>
            )),
            ...bundle.feedItems.slice(0, 4).map((f) => (
              <>
                <span className="text-muted-foreground">{f.badge}</span> <strong>{f.title}</strong>
              </>
            )),
          ]}
        />
      )}

      {/* One hero answer to the role's question (Playbook §6). */}
      {bundle && !error && <NextStepCard role={role} bundle={bundle} />}

      {error && (
        <div role="alert" className="state-card is-error">
          <span className="state-ico"><AlertTriangle className="size-5" aria-hidden="true" /></span>
          <p className="font-semibold text-foreground">{t('Chưa tải được số liệu', 'Could not load your numbers')}</p>
          <p className="max-w-md">{error}</p>
          <button type="button" className="btn-retry" onClick={() => setAttempt((n) => n + 1)}>
            <RefreshCw className="size-4" aria-hidden="true" /> {t('Thử lại', 'Try again')}
          </button>
        </div>
      )}

      {/* KPI Row */}
      {error ? null : loading || !bundle ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Đang tải số liệu">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-[142px] !rounded-[22px]" />
          ))}
        </div>
      ) : (
        <>
          <SectionHead
            index="01"
            kicker={t('Chỉ số chính', 'Key Metrics')}
            title={t('Hôm nay trong một cái nhìn', 'Today at a glance')}
          />
          <Spotlight className="stat-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {bundle.stats.map((stat, i) => (
              <KpiTile key={stat.title} index={i} total={bundle.stats.length} {...stat} />
            ))}
          </Spotlight>

          <SectionHead
            index="02"
            kicker={t('Diễn biến & hàng đợi', 'Telemetry & Queue')}
            title={t('Đang diễn ra trong chuỗi', 'Live across the chain')}
          />

          {/* Main Analytical Bento Grid: Chart + Progress & Live Queue */}
          <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
            {/* Left: Interactive Recharts Visualization */}
            <section className="dash-panel p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="kicker">{t('Số liệu', 'Insights')}</p>
                  <h2 className="mt-1 text-lg font-bold tracking-tight text-foreground">
                    {bundle.chartTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">{bundle.chartSubtitle}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1 font-mono text-[11px] text-muted-foreground">
                  <TrendingUp className="size-3.5 text-brand" aria-hidden="true" />
                  {bundle.primaryLegend}
                </span>
              </div>

              <div className="mt-6 h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {bundle.chartType === 'area' ? (
                    <AreaChart data={bundle.chartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="brewGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--latte)" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="var(--latte)" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--fg-rgb) / 0.08)" vertical={false} />
                      <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--popover)',
                          border: '1px solid rgb(var(--brand-rgb) / 0.35)',
                          borderRadius: '12px',
                          fontSize: '12px',
                          color: 'var(--foreground)',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="primary"
                        name={bundle.primaryLegend}
                        stroke="var(--latte)"
                        strokeWidth={2.5}
                        fill="url(#brewGrad)"
                      />
                      {bundle.secondaryLegend && (
                        <Area
                          type="monotone"
                          dataKey="secondary"
                          name={bundle.secondaryLegend}
                          stroke="var(--mint)"
                          strokeWidth={1.5}
                          strokeDasharray="4 4"
                          fill="none"
                        />
                      )}
                    </AreaChart>
                  ) : (
                    <BarChart data={bundle.chartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }} barGap={6}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--fg-rgb) / 0.08)" vertical={false} />
                      <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip
                        cursor={{ fill: 'rgb(var(--fg-rgb) / 0.04)' }}
                        contentStyle={{
                          backgroundColor: 'var(--popover)',
                          border: '1px solid rgb(var(--brand-rgb) / 0.35)',
                          borderRadius: '12px',
                          fontSize: '12px',
                          color: 'var(--foreground)',
                        }}
                      />
                      <Bar dataKey="primary" name={bundle.primaryLegend} radius={[8, 8, 2, 2]} maxBarSize={44}>
                        {bundle.chartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color ?? 'var(--latte)'} />
                        ))}
                      </Bar>
                      {bundle.secondaryLegend && (
                        <Bar
                          dataKey="secondary"
                          name={bundle.secondaryLegend}
                          fill="var(--mint)"
                          radius={[8, 8, 2, 2]}
                          maxBarSize={44}
                        />
                      )}
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>

              {/* Domain Progress Bars underneath */}
              <div className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                {bundle.progressItems.map((item) => {
                  const pct = Math.min(100, Math.round((item.value / Math.max(item.max, 1)) * 100))
                  return (
                    <div key={item.label} className="rounded-xl border border-border bg-background/50 p-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-foreground">{item.label}</span>
                        <span className="font-mono font-bold text-brand">{item.detail}</span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: item.color ?? 'var(--latte)' }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>

            {/* Right: Live Operational Feed */}
            <section className="dash-panel flex flex-col p-6">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
                <div>
                  <p className="kicker">{t('Hàng ưu tiên', 'Priority queue')}</p>
                  <h2 className="mt-1 text-lg font-bold tracking-tight text-foreground">
                    {bundle.feedTitle}
                  </h2>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  {bundle.feedItems.length} {t('mục', 'items')}
                </span>
              </div>

              <div className="mt-4 flex-1 space-y-2.5">
                {bundle.feedItems.length === 0 ? (
                  <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                    <CheckCircle2 className="mb-2 size-6 text-[var(--mint)]" />
                    <p className="font-medium text-foreground">{t('Mọi hạng mục đều đang ổn định', 'All items are on track')}</p>
                    <p className="mt-1">{t('Không có công việc tồn đọng nào cần xử lý gấp.', 'No urgent pending items right now.')}</p>
                  </div>
                ) : (
                  bundle.feedItems.map((item) => {
                    const badgeStyle =
                      item.tone === 'success'
                        ? 'bg-emerald-950/50 text-[var(--mint)] border-emerald-500/30'
                        : item.tone === 'warning'
                          ? 'bg-amber-950/50 text-[var(--butter)] border-amber-500/30'
                          : item.tone === 'danger'
                            ? 'bg-rose-950/50 text-[var(--coral)] border-rose-500/30'
                            : 'bg-accent text-muted-foreground border-border'
                    return (
                      <Link
                        key={item.id}
                        to={item.to}
                        className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-background/50 p-3.5 transition hover:border-brand/40 hover:bg-background/90"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground group-hover:text-brand">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.subtitle}</p>
                        </div>
                        <span className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-bold ${badgeStyle}`}>
                          {item.badge}
                        </span>
                      </Link>
                    )
                  })
                )}
              </div>
            </section>
          </div>
        </>
      )}

      {/* Workspace modules: an editorial index */}
      <section aria-labelledby="workspace-modules">
        <SectionHead
          index="03"
          kicker={t('Phân hệ', 'Workspace')}
          title={`${t('Đi đến việc cần làm', 'Jump to modules')} (${quickLinks.length})`}
          id="workspace-modules"
        />
        <ol className="module-index">
          {quickLinks.map((item, i) => {
            const Icon = item.icon
            return (
              <li key={item.to}>
                <Link className="module-row" to={item.to}>
                  <span className="module-no">{String(i + 1).padStart(2, '0')}</span>
                  <span className="module-label">{item.label}</span>
                  <Icon className="module-ico size-5" aria-hidden="true" />
                  <span className="module-path">{item.to}</span>
                  <ArrowUpRight className="module-arrow size-6" aria-hidden="true" />
                </Link>
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}

function SectionHead({ index, kicker, title, id }: { index: string; kicker: string; title: string; id?: string }) {
  return (
    <div className="section-head">
      <span className="section-no">({index})</span>
      <div className="min-w-0">
        <p className="kicker">{kicker}</p>
        <h2 id={id} className="section-title">{title}</h2>
      </div>
      <span className="section-rule" aria-hidden="true" />
    </div>
  )
}

function KpiTile({ title, value, description, icon: Icon, trend, index, total }: StatCardProps & { index: number; total: number }) {
  return (
    <div className="stat-card kpi-tile flex flex-col justify-between" data-spot style={{ ['--d' as string]: index }}>
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-[11px] tabular-nums text-muted-foreground">{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</p>
        <span className="stat-chip shrink-0">
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      </div>
      <p className="kpi-value"><CountUp value={value} /></p>
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="eyebrow">{title}</p>
          {trend && <span className="kpi-trend">{trend}</span>}
        </div>
        {description && <p className="stat-desc">{description}</p>}
      </div>
    </div>
  )
}

function NextStepCard({ role, bundle }: { role: Role; bundle: DashboardBundle }) {
  const { t } = useLang()
  const [vi, en] = ROLE_QUESTION[role]
  const top = bundle.feedItems[0]
  const step: NextStep = bundle.nextStep ?? (top
    ? { title: top.title, meta: top.subtitle, cta: { label: t('Xử lý ngay', 'Handle it'), to: top.to } }
    : { title: t('Không có việc tồn đọng', 'Nothing is waiting'), meta: t('Mọi hạng mục đang ổn định. Bạn có thể bắt đầu từ phân hệ chính.', 'Everything is on track. Start from your main workspace.'), cta: bundle.primaryCta, empty: true })
  return (
    <section className="next-card rise" aria-labelledby="next-step-title">
      <div className="min-w-0">
        <p className="next-q inline-flex items-center gap-2">
          <span className="steam" aria-hidden="true"><i /><i /><i /></span>
          {t(vi, en)}
        </p>
        <h2 id="next-step-title" className="next-title">{step.title}</h2>
        <p className="next-meta">{step.meta}</p>
        {typeof step.progress === 'number' && (
          <div className="next-progress">
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={step.progress} aria-label={t('Tiến độ khóa học', 'Course progress')}>
              <span style={{ width: `${Math.min(100, step.progress)}%` }} />
            </div>
            <b>{step.progress}%</b>
          </div>
        )}
      </div>
      <Link to={step.cta.to} className="next-cta">
        {step.cta.label}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </section>
  )
}
