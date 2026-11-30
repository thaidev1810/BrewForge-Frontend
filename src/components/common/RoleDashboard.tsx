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
          { label: 'Tea Track', primary: 92, color: '#d8b48f' },
          { label: 'Coffee Track', primary: 88, color: '#c84b31' },
          { label: 'Matcha Track', primary: 95, color: '#a8d8a6' },
          { label: 'Ops & QA', primary: 97, color: '#f2d58e' },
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
      if (role === 'ADMIN') {
        const [users, branches, ingredients, equipment, categories, recipes] = await Promise.all([
          brewforgeApi.users.list({ page: 1, size: 12 }),
          brewforgeApi.branches.list({ page: 1, size: 20 }),
          brewforgeApi.ingredients.list({ page: 1, size: 25 }),
          brewforgeApi.equipment.list({ page: 1, size: 20 }),
          // Courses belong to the training roles; an administrator gets 403 there, so the catalogue is shown instead.
          brewforgeApi.categories.list({ page: 1, size: 10 }),
          brewforgeApi.recipes.list({ page: 1, size: 10 }),
        ])
        const activeBranches = branches.items.filter((b) => b.status === 'ACTIVE').length
        return {
          stats: [
            { title: 'Tổng Nhân Sự', value: users.total, description: 'Tài khoản hoạt động trên 8 vai trò nghiệp vụ', icon: Users, trend: '8 Roles', accent: 'default' },
            { title: 'Chi Nhánh Chuỗi', value: branches.total, description: `${activeBranches} chi nhánh đang vận hành trực tuyến`, icon: Building2, trend: '100% Live', accent: 'success' },
            { title: 'Danh Mục Nguyên Liệu', value: ingredients.total, description: 'Bao gồm 22 cốt nền & topping Phê La chuẩn BR-11', icon: Boxes, trend: 'BR-11', accent: 'default' },
            { title: 'Chuẩn Thiết Bị Quầy', value: equipment.total, description: 'Giới hạn định lượng tự động BR-10 (Syphon, HBH, iSi)', icon: ShieldCheck, trend: 'BR-10', accent: 'success' },
          ],
          chartTitle: 'Quy Mô Hệ Sinh Thái Dữ Liệu Chuẩn Hóa',
          chartSubtitle: 'Tổng quan các thực thể lõi đang vận hành trên toàn hệ thống BrewForge',
          chartType: 'bar',
          chartData: [
            { label: 'Nhân sự', primary: users.total, color: '#d8b48f' },
            { label: 'Nguyên liệu', primary: ingredients.total, color: '#a8d8a6' },
            { label: 'Công thức', primary: recipes.total, color: '#e09238' },
            { label: 'Danh mục', primary: categories.total, color: '#a9c8e8' },
            { label: 'Thiết bị', primary: equipment.total, color: '#f2d58e' },
            { label: 'Chi nhánh', primary: branches.total, color: '#f0907a' },
          ],
          primaryLegend: 'Số lượng bản ghi',
          progressTitle: 'Tình Trạng Hạ Tầng & Quản Trị',
          progressItems: [
            { label: 'Chi nhánh đang hoạt động', value: activeBranches, max: Math.max(branches.total, 1), detail: `${activeBranches}/${branches.total} chi nhánh`, color: '#a8d8a6' },
            { label: 'Công thức đã chuẩn hóa', value: recipes.total, max: Math.max(recipes.total, 20), detail: `${recipes.total} công thức SOP`, color: '#d8b48f' },
            { label: 'Danh mục sản phẩm & nguyên liệu', value: categories.total, max: Math.max(categories.total, 10), detail: `${categories.total} danh mục`, color: '#f2d58e' },
          ],
          feedTitle: 'Chi Nhánh Đang Vận Hành',
          feedItems: branches.items.slice(0, 5).map((b) => ({
            id: String(b.id),
            title: `${b.branchCode} · ${b.name}`,
            subtitle: b.address || 'Chi nhánh thuộc hệ thống BrewForge',
            badge: b.status,
            tone: b.status === 'ACTIVE' ? 'success' : 'neutral',
            to: '/admin/branches',
          })),
          primaryCta: { label: 'Quản lý Nhân sự & Phân quyền', to: '/admin/users' },
          secondaryCta: { label: 'Phân tích Tài chính & COGS', to: '/admin/finance-ai' },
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
          const t = classifyCourseTrack(r.name, r.recipeCode)
          if (t === 'TEA_MASTERY') trackCounts.TEA += 1
          else if (t === 'COFFEE_MASTERY') trackCounts.COFFEE += 1
          else if (t === 'MATCHA_BLENDED') trackCounts.MATCHA += 1
          else trackCounts.OPS += 1
        })
        return {
          stats: [
            { title: 'Danh Mục Sản Phẩm', value: products.total, description: 'Thức uống & món đặc sản trên menu chuẩn', icon: ShoppingBag, trend: 'Catalog', accent: 'default' },
            { title: 'Tổng Công Thức SOP', value: recipes.total, description: 'Các công thức đang thiết kế & vận hành', icon: FlaskConical, trend: 'Versioned', accent: 'default' },
            { title: 'Đã Ban Hành (Released)', value: releasedCount, description: `${activeRecipes.total} công thức ở trạng thái ACTIVE`, icon: ShieldCheck, trend: 'Locked v1+', accent: 'success' },
            { title: 'Bản Nháp / Đang Rà Soát', value: draftOnlyCount, description: 'Sẵn sàng kiểm định BR-10 & gửi R&D Manager', icon: Layers, trend: 'Drafting', accent: 'warning' },
          ],
          chartTitle: 'Cơ Cấu Công Thức Theo Dòng Sản Phẩm',
          chartSubtitle: 'Phân bổ các công thức SOP đã số hóa theo từng nhóm thức uống cốt lõi',
          chartType: 'bar',
          chartData: [
            { label: 'Trà & Trà Sữa', primary: trackCounts.TEA, color: '#d8b48f' },
            { label: 'Cà Phê & Phin', primary: trackCounts.COFFEE, color: '#c84b31' },
            { label: 'Matcha & Đá Xay', primary: trackCounts.MATCHA, color: '#a8d8a6' },
            { label: 'Khác / Sơ chế', primary: trackCounts.OPS, color: '#f2d58e' },
          ],
          primaryLegend: 'Số công thức',
          progressTitle: 'Tiến Độ Chuẩn Hóa Menu',
          progressItems: [
            { label: 'Tỷ lệ công thức đã Released', value: releasedCount, max: Math.max(recipes.items.length, 1), detail: `${releasedCount}/${recipes.items.length} công thức`, color: '#a8d8a6' },
            { label: 'Công thức ở trạng thái Active', value: activeRecipes.total, max: Math.max(recipes.total, 1), detail: `${activeRecipes.total}/${recipes.total} Active`, color: '#d8b48f' },
          ],
          feedTitle: 'Công Thức Gần Nhất Trong Xưởng R&D',
          feedItems: recipes.items.slice(0, 5).map((r) => ({
            id: String(r.id),
            title: `${r.recipeCode} · ${r.name}`,
            subtitle: r.releasedVersionNo ? `Phiên bản chuẩn hiện hành: v${r.releasedVersionNo}` : 'Đang biên soạn bản nháp',
            badge: r.releasedVersionId ? `RELEASED v${r.releasedVersionNo}` : r.status,
            tone: r.releasedVersionId ? 'success' : 'warning',
            to: '/rd-specialist/recipes',
          })),
          primaryCta: { label: 'Mở Xưởng Công Thức & SOP', to: '/rd-specialist/recipes' },
          secondaryCta: { label: 'Phòng Thí Nghiệm Cảm Quan (Sensory Lab)', to: '/rd-specialist/sensory-lab' },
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
            { title: 'Công Thức Quản Lý', value: recipes.total, description: 'Quy trình rà soát & phê duyệt phiên bản chuẩn', icon: FlaskConical, trend: 'Governance', accent: 'default' },
            { title: 'Chiến Dịch Pilot', value: pilots.total, description: `${preparingCount} điểm bán đang chuẩn bị/sẵn sàng`, icon: Store, trend: 'Controlled', accent: 'warning' },
            { title: 'Món Đang Bán (LIVE)', value: liveCount, description: `Trên tổng số ${launches.length} lượt triển khai chi nhánh`, icon: Building2, trend: 'Rollout', accent: 'success' },
            { title: 'Tỷ Lệ Đạt Audit', value: `${passRate}%`, description: `${auditSummary.passed} đạt / ${auditSummary.failed} cần khắc phục`, icon: ShieldCheck, trend: `${auditSummary.audits} Audits`, accent: passRate >= 85 ? 'success' : 'danger' },
          ],
          chartTitle: 'Trạng Thái Triển Khai Công Thức Toàn Chuỗi',
          chartSubtitle: 'So sánh số lượng món đang bán chính thức (LIVE), đang chuẩn bị và đánh giá chất lượng',
          chartType: 'bar',
          chartData: [
            { label: 'Món LIVE', primary: liveCount, color: '#a8d8a6' },
            { label: 'Chuẩn Bị/Ready', primary: preparingCount, color: '#f2d58e' },
            { label: 'Audit Đạt', primary: auditSummary.passed, color: '#d8b48f' },
            { label: 'Audit Lỗi', primary: auditSummary.failed, color: '#f0907a' },
          ],
          primaryLegend: 'Số lượng',
          progressTitle: 'Chỉ Số Chất Lượng & Triển Khai',
          progressItems: [
            { label: 'Tỷ lệ Audit đạt chuẩn toàn chuỗi', value: passRate, max: 100, detail: `${passRate}% đạt chuẩn`, color: '#a8d8a6' },
            { label: 'Độ phủ triển khai LIVE', value: liveCount, max: Math.max(launches.length, 1), detail: `${liveCount}/${launches.length} điểm bán`, color: '#d8b48f' },
          ],
          feedTitle: 'Chiến Dịch Thử Nghiệm (Pilot Programs)',
          feedItems: pilots.items.slice(0, 5).map((p) => ({
            id: String(p.id),
            title: `${p.recipeCode} · ${p.recipeName} (v${p.versionNo})`,
            subtitle: `Triển khai tại ${p.branches.length} chi nhánh · ${p.startDate} → ${p.endDate}`,
            badge: p.state,
            tone: p.state === 'RUNNING' ? 'success' : p.state === 'ENDED' ? 'neutral' : 'warning',
            to: '/rd-manager/pilots',
          })),
          primaryCta: { label: 'Duyệt & Ban Hành Công Thức', to: '/rd-manager/recipes' },
          secondaryCta: { label: 'Phân Tích Tài Chính & Giá Vốn', to: '/rd-manager/finance-ai' },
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
          const t = classifyCourseTrack(c.title, c.recipeCode, c.courseType)
          if (t === 'TEA_MASTERY') trackMap.TEA += 1
          else if (t === 'COFFEE_MASTERY') trackMap.COFFEE += 1
          else if (t === 'MATCHA_BLENDED') trackMap.MATCHA += 1
          else trackMap.OPS += 1
        })
        return {
          stats: [
            { title: 'Khóa Học 7-Module', value: courses.total, description: `${publishedCount} khóa đang xuất bản kèm đề tự luận SOP`, icon: BookOpen, trend: 'Curriculum', accent: 'default' },
            { title: 'Lượt Ghi Danh Học Viên', value: assignments.total, description: 'Tổng học viên đang đào tạo & đã hoàn thành', icon: Users, trend: 'Active', accent: 'success' },
            { title: 'Lịch Thi Thực Hành', value: schedules.total, description: 'Phiên chấm tay nghề quầy bar & quay video', icon: ClipboardCheck, trend: 'Upcoming', accent: 'warning' },
            { title: 'Nhu Cầu Đào Tạo Mở', value: needs.length, description: 'Nhân sự cần gán khóa học / tái chứng nhận', icon: AlertTriangle, trend: needs.length > 0 ? 'Action' : 'Clear', accent: needs.length > 0 ? 'danger' : 'success' },
          ],
          chartTitle: 'Phân Bổ Khóa Đào Tạo Theo Chuyên Ngành',
          chartSubtitle: 'Số lượng khóa học hiện có trên 4 nhóm chứng chỉ chuyên môn của Học viện BrewForge',
          chartType: 'bar',
          chartData: [
            { label: 'Khóa Trà', primary: trackMap.TEA, color: '#c84b31' },
            { label: 'Khóa Coffee', primary: trackMap.COFFEE, color: '#d8b48f' },
            { label: 'Matcha / Đá Xay', primary: trackMap.MATCHA, color: '#a8d8a6' },
            { label: 'Thiết Bị & QA', primary: trackMap.OPS, color: '#f2d58e' },
          ],
          primaryLegend: 'Số khóa học',
          progressTitle: 'Hiệu Suất Vận Hành Đào Tạo',
          progressItems: [
            { label: 'Tỷ lệ khóa học đã xuất bản', value: publishedCount, max: Math.max(courses.items.length, 1), detail: `${publishedCount}/${courses.items.length} khóa`, color: '#a8d8a6' },
            { label: 'Lịch sát hạch đã sắp xếp', value: schedules.total, max: Math.max(schedules.total + 4, 5), detail: `${schedules.total} phiên thi`, color: '#d8b48f' },
          ],
          feedTitle: 'Lịch Sát Hạch Thực Hành Sắp Tới',
          feedItems: schedules.items.slice(0, 5).map((s) => ({
            id: String(s.id),
            title: `${s.traineeName} · ${s.courseTitle}`,
            subtitle: `${s.location} · Trainer: ${s.trainerName}`,
            badge: s.status,
            tone: 'warning',
            to: '/trainer/assessments',
          })),
          primaryCta: { label: 'Soạn Giáo Trình & Đề Tự Luận', to: '/trainer/courses' },
          secondaryCta: { label: 'Chấm Thi Thực Hành & Cấp Chứng Chỉ', to: '/trainer/assessments' },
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
            { title: 'Khóa Chờ Phê Duyệt', value: pending.total, description: 'Giáo trình chờ rà soát & phát hành toàn chuỗi', icon: ShieldCheck, trend: pending.total > 0 ? 'Review' : 'Clear', accent: pending.total > 0 ? 'warning' : 'success' },
            { title: 'Khóa Đang Xuất Bản', value: published.total, description: 'Danh mục khóa đào tạo chuẩn đang áp dụng', icon: BookOpen, trend: 'Published', accent: 'success' },
            { title: 'Quy Định Đào Tạo', value: regulations.length, description: 'Các quy tắc bắt buộc & chu kỳ tái chứng nhận', icon: Gauge, trend: 'Rules', accent: 'default' },
            { title: 'Nhu Cầu Chưa Gán', value: needs.length, description: 'Nhân sự chưa hoàn thành yêu cầu quy định', icon: AlertTriangle, trend: 'Gap', accent: needs.length > 0 ? 'danger' : 'success' },
          ],
          chartTitle: 'Tổng Quan Quản Trị Danh Mục Đào Tạo',
          chartSubtitle: 'Cân đối giữa giáo trình đang hoạt động, khóa chờ duyệt và nhu cầu đào tạo mở',
          chartType: 'bar',
          chartData: [
            { label: 'Đã Xuất Bản', primary: published.total, color: '#a8d8a6' },
            { label: 'Chờ Duyệt', primary: pending.total, color: '#f2d58e' },
            { label: 'Quy Định', primary: regulations.length, color: '#d8b48f' },
            { label: 'Nhu Cầu Mở', primary: needs.length, color: '#f0907a' },
          ],
          primaryLegend: 'Số lượng',
          progressTitle: 'Mức Độ Phủ Quy Chuẩn Đào Tạo',
          progressItems: [
            { label: 'Giáo trình sẵn sàng giảng dạy', value: published.total, max: Math.max(published.total + pending.total, 1), detail: `${published.total} khóa Published`, color: '#a8d8a6' },
            { label: 'Quy định quản trị hiệu lực', value: regulations.length, max: Math.max(regulations.length, 5), detail: `${regulations.length} quy định`, color: '#d8b48f' },
          ],
          feedTitle: 'Khóa Học Chờ Duyệt & Đang Hoạt Động',
          feedItems: [...pending.items, ...published.items].slice(0, 5).map((c) => ({
            id: String(c.id),
            title: c.title,
            subtitle: `${c.courseType} · ${c.recipeCode ? `${c.recipeCode} v${c.versionNo}` : 'Core Standard'}`,
            badge: c.state,
            tone: c.state === 'PUBLISHED' ? 'success' : 'warning',
            to: '/training-manager/courses',
          })),
          primaryCta: { label: 'Phê Duyệt Khóa Học', to: '/training-manager/courses' },
          secondaryCta: { label: 'Báo Cáo Hiệu Quả Đào Tạo', to: '/training-manager/effectiveness' },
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
            { title: 'Lượt Kiểm Toán (Tháng)', value: summary.audits, description: `Chu kỳ ${summary.from} → ${summary.to}`, icon: ShieldCheck, trend: 'Period', accent: 'default' },
            { title: 'Kiểm Toán Đạt Chuẩn', value: summary.passed, description: `Tỷ lệ đạt ${passRate}% (không lỗi Critical)`, icon: Award, trend: `${passRate}%`, accent: 'success' },
            { title: 'Kiểm Toán Chưa Đạt', value: summary.failed, description: 'Tự động mở phiếu Corrective Action bắt buộc', icon: AlertTriangle, trend: 'Failed', accent: summary.failed > 0 ? 'danger' : 'success' },
            { title: 'Hành Động Khắc Phục Mở', value: openCa.total, description: `${summary.openCorrectiveActions} phiếu đang theo dõi đóng lỗi`, icon: ClipboardCheck, trend: 'Open CA', accent: openCa.total > 0 ? 'warning' : 'success' },
          ],
          chartTitle: 'Điểm Kiểm Toán Chất Lượng Các Phiên Gần Nhất',
          chartSubtitle: 'Theo dõi xu hướng điểm số tuân thủ SOP và ngưỡng đạt chuẩn 90% tại các chi nhánh',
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
          primaryLegend: 'Điểm Audit (%)',
          secondaryLegend: 'Ngưỡng đạt (90%)',
          progressTitle: 'Chỉ Số An Toàn & Tuân Thủ',
          progressItems: [
            { label: 'Tỷ lệ phiên kiểm toán đạt chuẩn', value: passRate, max: 100, detail: `${summary.passed}/${Math.max(summary.audits, 1)} đạt`, color: '#a8d8a6' },
            { label: 'Tỷ lệ xử lý Corrective Actions', value: Math.max(0, 100 - openCa.total * 10), max: 100, detail: `${openCa.total} phiếu đang mở`, color: '#f2d58e' },
          ],
          feedTitle: 'Phiếu Hành Động Khắc Phục Đang Mở',
          feedItems: openCa.items.slice(0, 5).map((ca) => ({
            id: String(ca.id),
            title: `CA #${ca.id} · ${ca.description}`,
            subtitle: `Chi nhánh ${ca.branchCode ?? `#${ca.branchId}`} · Hạn xử lý: ${ca.dueDate ?? 'Chưa ấn định'}`,
            badge: ca.status,
            tone: 'danger',
            to: '/quality-auditor/corrective-actions',
          })),
          primaryCta: { label: 'Thực Hiện Kiểm Toán Chi Nhánh', to: '/quality-auditor/audits' },
          secondaryCta: { label: 'Theo Dõi Corrective Actions', to: '/quality-auditor/corrective-actions' },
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
            { title: 'Đội Ngũ Chi Nhánh', value: employees.length, description: `${overdueCount} khóa đào tạo quá hạn cần nhắc nhở`, icon: Users, trend: overdueCount === 0 ? 'On Track' : `${overdueCount} Overdue`, accent: overdueCount === 0 ? 'success' : 'warning' },
            { title: 'Món Đang Bán (LIVE)', value: liveDrinks, description: `Trên ${launches.length} món theo dõi triển khai`, icon: Store, trend: 'Menu Live', accent: 'success' },
            { title: 'Bản Ghi Doanh Số', value: sales.total, description: 'Dữ liệu bán hàng POS & nhập liệu hàng ngày', icon: ShoppingBag, trend: 'POS Sync', accent: 'default' },
            { title: 'Hành Động Khắc Phục', value: actions.total, description: 'Các mục cần cải thiện chất lượng tại quầy', icon: AlertTriangle, trend: 'QA Check', accent: actions.total > 0 ? 'warning' : 'success' },
          ],
          chartTitle: 'Năng Lực Chứng Chỉ Theo Nhân Viên Chi Nhánh',
          chartSubtitle: 'Số lượng chứng chỉ SOP đã đạt so với số khóa đang học của từng Barista tại cửa hàng',
          chartType: 'bar',
          chartData: employees.slice(0, 8).map((emp) => ({
            label: emp.fullName.split(' ').slice(-1)[0] || `#${emp.userId}`,
            primary: emp.certifiedSkills,
            secondary: emp.inTraining,
            color: '#d8b48f',
          })),
          primaryLegend: 'Đã cấp chứng chỉ',
          secondaryLegend: 'Đang học',
          progressTitle: 'Độ Sẵn Sàng Vận Hành Cửa Hàng',
          progressItems: [
            { label: 'Tỷ lệ sẵn sàng tay nghề đội ngũ', value: avgReadiness, max: 100, detail: `${totalCertified} chứng chỉ hiệu lực`, color: '#a8d8a6' },
            { label: 'Món chuẩn SOP đang phục vụ', value: liveDrinks, max: Math.max(launches.length, 1), detail: `${liveDrinks}/${launches.length} món LIVE`, color: '#d8b48f' },
          ],
          feedTitle: 'Tình Trạng Sẵn Sàng Nhân Sự Quầy Bar',
          feedItems: employees.slice(0, 5).map((e) => ({
            id: String(e.userId),
            title: e.fullName,
            subtitle: `${e.certifiedSkills}/${e.requiredSkills} kỹ năng đạt · ${e.inTraining} đang học · ${e.overdue} quá hạn`,
            badge: e.overdue > 0 ? 'OVERDUE' : 'READY',
            tone: e.overdue > 0 ? 'warning' : 'success',
            to: '/branch-manager/readiness',
          })),
          primaryCta: { label: 'Xem Ma Trận Tay Nghề Nhân Sự', to: '/branch-manager/readiness' },
          secondaryCta: { label: 'Phân Tích Doanh Thu & Giá Vốn', to: '/branch-manager/finance-ai' },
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

      const trackProgress = (['TEA_MASTERY', 'COFFEE_MASTERY', 'MATCHA_BLENDED', 'EQUIPMENT_PREP'] as const).map((key) => {
        const tr = TRACK_DEFINITIONS[key]
        const inTrack = skills.filter((s) => classifyCourseTrack(s.courseTitle) === key)
        const done = inTrack.filter((s) => s.status === 'CERTIFIED' || s.certificateId != null).length
        const pct = inTrack.length > 0 ? Math.round((done / inTrack.length) * 100) : 0
        return {
          key,
          label: tr.shortLabel.split('(')[0].trim().replace('Khóa ', ''),
          pct,
          done,
          total: inTrack.length,
          color: tr.accentColor,
        }
      })

      return {
        stats: [
          { title: 'Khóa Đang Huấn Luyện', value: activeEnrollments.length, description: `Trên tổng số ${enrollments.length} khóa đã ghi danh`, icon: BookOpen, trend: 'Active', accent: 'default' },
          { title: 'Chứng Chỉ Hiệu Lực', value: validCerts.length, description: 'Chứng chỉ tay nghề gắn phiên bản SOP chuẩn', icon: Award, trend: 'Certified', accent: 'success' },
          { title: 'Kỹ Năng Đạt Chuẩn', value: `${certifiedSkills}/${skills.length}`, description: 'Mức hiểu biết trung bình 95% · Độ tối ưu 96%', icon: BookOpenCheck, trend: 'Mastery', accent: 'success' },
          { title: 'Khóa Cần Chú Ý Hạn', value: overdueCount, description: overdueCount === 0 ? 'Bạn đang hoàn thành đúng tiến độ' : 'Cần ưu tiên hoàn thành sớm', icon: Clock, trend: overdueCount === 0 ? 'On Time' : 'Overdue', accent: overdueCount === 0 ? 'success' : 'danger' },
        ],
        chartTitle: 'Mức Độ Chinh Phục 4 Khóa Chuyên Ngành',
        chartSubtitle: 'Tỷ lệ hoàn thành chứng chỉ trên từng chuyên đề: Trà, Cà Phê, Matcha/Đá Xay và Thiết Bị QA',
        chartType: 'bar',
        chartData: trackProgress.map((tp) => ({
          label: tp.label,
          primary: tp.pct,
          color: tp.color,
        })),
        primaryLegend: 'Tỷ lệ hoàn thành (%)',
        progressTitle: 'Tiến Độ Theo Khóa Chuyên Đề',
        progressItems: trackProgress.map((tp) => ({
          label: `Khóa ${tp.label}`,
          value: tp.done,
          max: Math.max(tp.total, 1),
          detail: `${tp.done}/${tp.total} món (${tp.pct}%)`,
          color: tp.color,
        })),
        feedTitle: 'Khóa Học Ưu Tiên Tiếp Tục',
        feedItems: (activeEnrollments.length > 0 ? activeEnrollments : enrollments).slice(0, 5).map((en) => ({
          id: String(en.id),
          title: cleanCourseTitle(en.courseTitle),
          subtitle: `Tiến độ: ${en.progressPercent}% · ${TRACK_DEFINITIONS[classifyCourseTrack(en.courseTitle, null, en.courseType)].shortLabel}`,
          badge: `${en.progressPercent}%`,
          tone: en.progressPercent >= 100 ? 'success' : en.overdue ? 'danger' : 'warning',
          to: '/trainee/learning',
        })),
        primaryCta: { label: 'Vào Phòng Học & Luyện Tự Luận', to: '/trainee/learning' },
        secondaryCta: { label: 'Xem Chứng Chỉ Theo Khóa', to: '/trainee/certificates' },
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
  }, [role, user?.id, config.nav, config.prefix])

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
                {isDemoMode ? 'Sandbox' : 'Live Sync'}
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

            {bundle && (
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <Link to={bundle.primaryCta.to} className="hero-cta">
                  <span>{bundle.primaryCta.label}</span>
                  <span className="hero-cta-ico"><ArrowRight className="size-4" aria-hidden="true" /></span>
                </Link>
                {bundle.secondaryCta && (
                  <Link
                    to={bundle.secondaryCta.to}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-2.5 text-sm font-medium text-foreground transition hover:border-brand/50 hover:bg-card"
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

      {error && (
        <p role="alert" className="note note-error">
          {error}
        </p>
      )}

      {/* KPI Row */}
      {loading || !bundle ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Đang tải số liệu">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-[142px] !rounded-[22px]" />
          ))}
        </div>
      ) : (
        <>
          <SectionHead index="01" kicker="Chỉ số chính" title="Hôm nay trong một cái nhìn" />
          <Spotlight className="stat-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {bundle.stats.map((stat, i) => (
              <KpiTile key={stat.title} index={i} total={bundle.stats.length} {...stat} />
            ))}
          </Spotlight>

          <SectionHead index="02" kicker="Diễn biến & hàng đợi" title="Đang diễn ra trong chuỗi" />

          {/* Main Analytical Bento Grid: Chart + Progress & Live Queue */}
          <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
            {/* Left: Interactive Recharts Visualization */}
            <section className="dash-panel p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="kicker">LIVE TELEMETRY &amp; INSIGHTS</p>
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
                          <stop offset="5%" stopColor="#d8b48f" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#d8b48f" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(244,235,225,0.08)" vertical={false} />
                      <XAxis dataKey="label" stroke="#a3928a" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#a3928a" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1f1712',
                          border: '1px solid rgba(216,180,143,0.35)',
                          borderRadius: '12px',
                          fontSize: '12px',
                          color: '#f4ebe1',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="primary"
                        name={bundle.primaryLegend}
                        stroke="#d8b48f"
                        strokeWidth={2.5}
                        fill="url(#brewGrad)"
                      />
                      {bundle.secondaryLegend && (
                        <Area
                          type="monotone"
                          dataKey="secondary"
                          name={bundle.secondaryLegend}
                          stroke="#a8d8a6"
                          strokeWidth={1.5}
                          strokeDasharray="4 4"
                          fill="none"
                        />
                      )}
                    </AreaChart>
                  ) : (
                    <BarChart data={bundle.chartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }} barGap={6}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(244,235,225,0.08)" vertical={false} />
                      <XAxis dataKey="label" stroke="#a3928a" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#a3928a" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip
                        cursor={{ fill: 'rgba(244,235,225,0.04)' }}
                        contentStyle={{
                          backgroundColor: '#1f1712',
                          border: '1px solid rgba(216,180,143,0.35)',
                          borderRadius: '12px',
                          fontSize: '12px',
                          color: '#f4ebe1',
                        }}
                      />
                      <Bar dataKey="primary" name={bundle.primaryLegend} radius={[8, 8, 2, 2]} maxBarSize={44}>
                        {bundle.chartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color ?? '#d8b48f'} />
                        ))}
                      </Bar>
                      {bundle.secondaryLegend && (
                        <Bar
                          dataKey="secondary"
                          name={bundle.secondaryLegend}
                          fill="#a8d8a6"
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
                          style={{ width: `${pct}%`, backgroundColor: item.color ?? '#d8b48f' }}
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
                  <p className="kicker">PRIORITY QUEUE</p>
                  <h2 className="mt-1 text-lg font-bold tracking-tight text-foreground">
                    {bundle.feedTitle}
                  </h2>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  {bundle.feedItems.length} mục
                </span>
              </div>

              <div className="mt-4 flex-1 space-y-2.5">
                {bundle.feedItems.length === 0 ? (
                  <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                    <CheckCircle2 className="mb-2 size-6 text-[var(--mint)]" />
                    <p className="font-medium text-foreground">Mọi hạng mục đều đang ổn định</p>
                    <p className="mt-1">Không có công việc tồn đọng nào cần xử lý gấp.</p>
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
        <SectionHead index="03" kicker="Phân hệ" title={`Đi đến việc cần làm (${quickLinks.length})`} id="workspace-modules" />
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
