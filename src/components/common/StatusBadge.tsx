import type { ReactNode } from 'react'
import { Archive, CircleCheck, CircleX, Clock3, Info, LockKeyhole, CircleMinus } from 'lucide-react'
import { statusPresentation, type StatusIcon, type StatusTone } from './statusPresentation'
const icons = { check: CircleCheck, cross: CircleX, clock: Clock3, info: Info, minus: CircleMinus, lock: LockKeyhole, archive: Archive }
const legacyLabels: Record<string, string> = { Valid: 'Hiệu lực', Revoked: 'Đã thu hồi', Passed: 'Đạt', 'Not passed': 'Không đạt', 'Not started': 'Chưa bắt đầu', Ready: 'Sẵn sàng', 'At risk': 'Có rủi ro', Partial: 'Chưa đầy đủ', 'Previous attempt failed': 'Lần trước không đạt', Overdue: 'Quá hạn', Assigned: 'Được giao', 'In progress': 'Đang thực hiện', 'Theory completed': 'Xong lý thuyết', 'Quiz passed': 'Đạt bài kiểm tra', 'Practical pending': 'Chờ thực hành', Completed: 'Hoàn thành', Certified: 'Đã đạt', 'Needs recertification': 'Cần chứng nhận lại' }
Object.assign(legacyLabels, { Enrolled: 'Đã đăng ký học', Learning: 'Đang học', 'Practical failed': 'Thực hành không đạt', 'Awaiting certificate': 'Chờ cấp chứng chỉ', Cancelled: 'Đã hủy', 'In training': 'Đang học' })
export function StatusBadge({ children, variant = 'neutral', icon }: { children: ReactNode; variant?: StatusTone; icon?: StatusIcon }) {
  const Icon = icons[icon ?? (variant === 'success' ? 'check' : variant === 'error' ? 'cross' : variant === 'warning' ? 'clock' : variant === 'info' ? 'info' : 'minus')]
  return <span className={`status-label status-label--${variant}`}><Icon size={15} aria-hidden="true" focusable="false" /><span className="status-label__text">{typeof children === 'string' ? legacyLabels[children] ?? children : children}</span></span>
}
export function StatusLabel({ value, domain, field }: { value: unknown; domain?: string; field?: string }) {
  const status = statusPresentation(value, domain, field)
  return <StatusBadge variant={status.tone} icon={status.icon}>{status.label}</StatusBadge>
}
