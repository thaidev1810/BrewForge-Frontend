export type StatusTone = 'success' | 'warning' | 'error' | 'info' | 'neutral'
export type StatusIcon = 'check' | 'cross' | 'clock' | 'info' | 'minus' | 'lock' | 'archive'
export interface StatusPresentation { label: string; tone: StatusTone; icon: StatusIcon }
const entry = (label: string, tone: StatusTone, icon: StatusIcon = tone === 'success' ? 'check' : tone === 'error' ? 'cross' : tone === 'warning' ? 'clock' : tone === 'info' ? 'info' : 'minus'): StatusPresentation => ({ label, tone, icon })

// Explicit presentation of wire values. This registry never derives workflow state.
const states: Record<string, StatusPresentation> = {
  ACTIVE: entry('Hoạt động', 'success'), INACTIVE: entry('Ngưng hoạt động', 'neutral'),
  DRAFT: entry('Bản nháp', 'neutral'), VALIDATED: entry('Đã kiểm tra', 'info'),
  REJECTED: entry('Bị từ chối', 'error'), RELEASED: entry('Đã phát hành', 'success'),
  SUPERSEDED: entry('Đã thay thế', 'neutral'), PENDING_APPROVAL: entry('Chờ duyệt', 'warning'),
  PUBLISHED: entry('Đã công bố', 'success'), OUT_OF_DATE: entry('Cần cập nhật', 'warning'),
  ARCHIVED: entry('Lưu trữ', 'neutral', 'archive'), PLANNED: entry('Đã lên kế hoạch', 'info'),
  RUNNING: entry('Đang diễn ra', 'info'), CLOSED: entry('Đã đóng', 'neutral'), CANCELLED: entry('Đã hủy', 'neutral'),
  ASSIGNED: entry('Được giao', 'info'), IN_PROGRESS: entry('Đang thực hiện', 'info'),
  ELIGIBLE: entry('Đủ điều kiện', 'info'), PASSED: entry('Đạt', 'success'),
  LOCKED: entry('Bị khóa', 'warning', 'lock'), VALID: entry('Hiệu lực', 'success'),
  NEEDS_RECERT: entry('Cần chứng nhận lại', 'warning'), TRAINING: entry('Đang học', 'info'),
  NOT_CERTIFIED: entry('Chưa đạt', 'neutral'), CERTIFIED: entry('Đã đạt', 'success'),
  READY: entry('Sẵn sàng', 'success'), NOT_READY: entry('Chưa sẵn sàng', 'warning'),
  PREPARING: entry('Đang chuẩn bị', 'warning'), LIVE: entry('Đang bán', 'success'), WITHDRAWN: entry('Ngừng bán', 'neutral'),
  ENDED: entry('Kết thúc', 'neutral'), OPEN: entry('Mới', 'warning'), FAILED: entry('Không đạt', 'error'),
  COMPLETED: entry('Hoàn thành', 'success'), COMPLETE: entry('Hoàn thành', 'success'),
  OVERDUE: entry('Quá hạn', 'warning'), SCHEDULED: entry('Đã đặt lịch', 'info'),
  PRESENT: entry('Có mặt', 'success'), ABSENT: entry('Vắng', 'warning'), EXCUSED: entry('Có phép', 'neutral'),
  NEW: entry('Mới', 'info'), ACCEPTED: entry('Đã chấp nhận', 'success'), ADDRESSED: entry('Đã xử lý', 'success'),
  PASS: entry('Đạt', 'success'), FAIL: entry('Không đạt', 'error'), INCOMPLETE: entry('Thiếu dữ liệu', 'warning'),
  THEORY_COMPLETED: entry('Xong lý thuyết', 'info'), QUIZ_PASSED: entry('Đạt bài kiểm tra', 'success'),
  PRACTICAL_PENDING: entry('Chờ thực hành', 'warning'), NEEDS_REVIEW: entry('Cần rà soát', 'warning'),
  EMPTY: entry('Chưa có nội dung', 'neutral'), PENDING: entry('Đang chờ', 'warning'), EXEMPTED: entry('Được miễn', 'neutral'),
  ENROLLED: entry('Đã có đăng ký', 'info'), BLOCKED: entry('Bị chặn bởi tiên quyết', 'warning', 'lock'),
  AVAILABLE: entry('Có thể giao học', 'info'), ALREADY_ENROLLED: entry('Đã có lần học', 'neutral'),
  SKIPPED: entry('Chưa được giao', 'warning'), DISCONTINUED: entry('Ngừng sử dụng', 'neutral'),
  UNASSIGNED: entry('Chưa được giao', 'neutral'),
  UNREAD: entry('Chưa đọc', 'info'), READ: entry('Đã đọc', 'neutral'),
}
const domainAliases: Record<string, string> = { users: 'account', branches: 'account', courses: 'course', versions: 'version', learning: 'enrollment', assignments: 'assignment', certificates: 'certificate', 'corrective-actions': 'correctiveAction', 'branch-audits': 'audit', pilots: 'pilot', launch: 'launch', agenda: 'schedule', obligations: 'obligation' }
const domains: Record<string, Record<string, StatusPresentation>> = {
  readiness: { READY: entry('Đủ điều kiện mở bán', 'success'), NOT_READY: entry('Chưa đủ điều kiện mở bán', 'warning') },
  launch: { READY: entry('Đủ điều kiện mở bán', 'success') },
  enrollment: { ELIGIBLE: entry('Đủ điều kiện dự thi', 'info') },
  schedule: { COMPLETED: entry('Hoàn tất lịch', 'success') },
  obligation: { ASSIGNED: entry('Đã giao học lại', 'info'), PENDING: entry('Chờ giao học lại', 'warning') },
}
const statusFields = new Set(['status','state','stage','result','verdict','enrollmentState','readinessState','launchStatus','overall','outcome','obligationStatus','passed','practicalPassed','hasPassedQuiz','lastValidationPassed','active'])
export const isStatusField = (field: string) => statusFields.has(field)

export function statusPresentation(value: unknown, domain = '', field = ''): StatusPresentation {
  if (typeof value === 'boolean') {
    if (field === 'active') return states[value ? 'ACTIVE' : 'INACTIVE']
    if (['passed','practicalPassed','hasPassedQuiz','lastValidationPassed'].includes(field)) return states[value ? 'PASSED' : 'FAILED']
  }
  if (value === null || value === undefined || value === '') return entry('Chưa có trạng thái', 'neutral')
  if (typeof value !== 'string') return entry('Chưa xác định', 'neutral')
  const scope = field === 'readinessState' ? 'readiness' : field === 'enrollmentState' ? 'enrollment' : field === 'launchStatus' ? 'launch' : domainAliases[domain] ?? domain
  return domains[scope]?.[value] ?? states[value] ?? entry('Chưa xác định', 'neutral')
}
