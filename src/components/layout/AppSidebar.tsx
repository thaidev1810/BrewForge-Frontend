import { Link, NavLink } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { dashboardPath, roleConfig } from '@/constants/roles'
import { useLang } from '@/i18n/LanguageContext'

const NAV_VI: Record<string, string> = {
  Dashboard: 'Tổng quan',
  'Users & Roles': 'Nhân sự & Phân quyền',
  Branches: 'Chi nhánh',
  Categories: 'Danh mục',
  Ingredients: 'Nguyên liệu',
  'Equipment Standards': 'Chuẩn thiết bị',
  'System Settings': 'Cấu hình hệ thống',
  'Audit Logs': 'Nhật ký hệ thống',
  'Finance & Cashflow': 'Tài chính & Dòng tiền',
  'Sensory Lab': 'Phòng Cảm quan',
  Products: 'Sản phẩm',
  'Recipes & Versions': 'Công thức & Phiên bản',
  'Review & Release': 'Duyệt & Ban hành',
  'Pilots & Launches': 'Pilot & Ra mắt',
  'Impact Analysis': 'Phân tích Tác động',
  'Sales & Analytics': 'Doanh số & Phân tích',
  'Trace & Compliance': 'Truy vết & Tuân thủ',
  'Courses & Authoring': 'Khóa học & Biên soạn',
  'Question Bank': 'Ngân hàng Câu hỏi',
  'Classes & Attendance': 'Lớp học & Điểm danh',
  'Needs & Assignments': 'Nhu cầu & Gán khóa',
  'Practical Grading': 'Chấm thi Thực hành',
  'My Certifications': 'Chứng chỉ của tôi',
  'Course Approvals': 'Duyệt khóa học',
  Regulations: 'Quy định đào tạo',
  Enrollments: 'Quản lý Ghi danh',
  Effectiveness: 'Hiệu quả đào tạo',
  'Branch Audits': 'Kiểm toán Chi nhánh',
  'Corrective Actions': 'Hành động Khắc phục',
  'Compliance & Trace': 'Tuân thủ & Truy vết',
  'Team Readiness': 'Sẵn sàng Đội ngũ',
  'Drink Launches': 'Ra mắt Đồ uống',
  'Sales & POS': 'Doanh số & POS',
  'Branch Quality': 'Chất lượng Chi nhánh',
  'My Learning': 'Phòng học của tôi',
  'Certificates & Skills': 'Chứng chỉ & Kỹ năng',
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(-2).map((part) => part[0]?.toUpperCase()).join('') || 'BF'

/** Desktop navigation: the role's tasks in a sticky bento panel. Below `lg` the header's pill tabs take over. */
export function AppSidebar() {
  const user = useAppSelector((state) => state.auth.user)
  const { lang, t } = useLang()
  if (!user) return null
  const config = roleConfig[user.role]
  return (
    <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 p-4 pr-0 lg:block">
      <div className="side-panel">
        <Link to={dashboardPath(user.role)} className="flex items-center gap-3 px-2 py-1" aria-label="BrewForge home">
          <img
            src="/brewforge-icon.png"
            alt="BrewForge Logo"
            className="size-10 shrink-0 rounded-[12px] border border-brand/30 object-cover shadow-sm"
          />
          <span className="leading-tight">
            <span className="block font-display text-[17px] font-bold tracking-[-0.02em] text-foreground">BrewForge</span>
            <span className="block font-mono text-[10.5px] uppercase tracking-wider text-brand">{config.label}</span>
          </span>
        </Link>

        <p className="mt-7 mb-2 px-3 font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] text-muted-foreground">
          {t('KHÔNG GIAN LÀM VIỆC', 'WORKSPACE')}
        </p>
        <nav aria-label="Main navigation" className="flex flex-col gap-1">
          {config.nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className="side-pill">
              <Icon aria-hidden="true" />
              <span className="truncate">{lang === 'vi' ? (NAV_VI[label] ?? label) : label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto flex items-center gap-3 rounded-2xl border border-border bg-black/20 p-3">
          <span className="avatar">{initials(user.name)}</span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13.5px] font-semibold">{user.name}</p>
            <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
              {user.username ? `@${user.username}` : config.label}
              {user.branchId ? ` · ${t('Chi nhánh', 'Branch')} #${user.branchId}` : ''}
            </p>
          </div>
        </div>
      </div>
    </aside>
  )
}
