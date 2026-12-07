import type { LucideIcon } from 'lucide-react'
import { AlertTriangle, Award, BookOpen, CalendarClock, ClipboardCheck, FlaskConical, Info, Store } from 'lucide-react'
import type { MyNotificationDto } from '@/types/backend'
import type { NavItem } from '@/constants/roles'

export type NotificationKind = 'course' | 'schedule' | 'certificate' | 'approval' | 'recipe' | 'readiness' | 'alert' | 'info'

interface KindRule {
  kind: NotificationKind
  icon: LucideIcon
  test: RegExp
  /** Path fragments of the role's own pages, tried in order, to open the screen the event is about. */
  paths: string[]
}

// Until notifications carry category and deepLink (Playbook §5), infer both from the text, in English and Vietnamese.
const RULES: KindRule[] = [
  { kind: 'certificate', icon: Award, test: /certificat|chứng chỉ|chứng nhận|skill passport/i, paths: ['certificates', 'my-learning'] },
  { kind: 'alert', icon: AlertTriangle, test: /suspend|đình chỉ|fail|không đạt|retrain|tái đào tạo|locked|khóa enrol|reset|hủy tiến độ|out of date|lỗi thời/i, paths: ['readiness', 'learning', 'corrective', 'courses'] },
  { kind: 'schedule', icon: CalendarClock, test: /workshop|lịch|schedule|practical|thực hành|exam|thi/i, paths: ['workshops', 'assessments', 'learning', 'classes'] },
  { kind: 'approval', icon: ClipboardCheck, test: /approv|duyệt|review|submitted|gửi duyệt|release|ban hành/i, paths: ['courses', 'recipes'] },
  { kind: 'recipe', icon: FlaskConical, test: /recipe|công thức|feedback|phản hồi|pilot|launch|ra mắt/i, paths: ['feedback', 'recipes', 'launches', 'pilots'] },
  { kind: 'readiness', icon: Store, test: /readiness|sẵn sàng|audit|kiểm định|kiểm toán|branch|chi nhánh/i, paths: ['readiness', 'audits', 'quality'] },
  { kind: 'course', icon: BookOpen, test: /course|khóa|enrol|ghi danh|assigned|giao|module|học phần|quiz/i, paths: ['learning', 'courses', 'assignments', 'enrollments'] },
]

export interface NotificationView {
  item: MyNotificationDto
  kind: NotificationKind
  icon: LucideIcon
  to: string | null
  unread: boolean
}

export function describeNotification(item: MyNotificationDto, nav: NavItem[], readIds: Set<number>): NotificationView {
  const text = `${item.subject} ${item.message}`
  const rule = RULES.find((r) => r.test.test(text))
  let to: string | null = item.deepLink ?? null
  if (!to && rule) {
    for (const fragment of rule.paths) {
      const hit = nav.find((n) => n.to.includes(fragment))
      if (hit) { to = hit.to; break }
    }
  }
  const unread = item.readAt ? false : !readIds.has(item.id)
  return { item, kind: rule?.kind ?? 'info', icon: rule?.icon ?? Info, to, unread }
}

const keyFor = (userId: string | number) => `brewforge_read_notifications_${userId}`

export function loadReadIds(userId: string | number): Set<number> {
  try {
    const raw = localStorage.getItem(keyFor(userId))
    return new Set(raw ? (JSON.parse(raw) as number[]) : [])
  } catch {
    return new Set()
  }
}

export function saveReadIds(userId: string | number, ids: Set<number>) {
  try {
    // Keep the newest 300 ids; older ones fall off the 20-item list anyway.
    localStorage.setItem(keyFor(userId), JSON.stringify([...ids].sort((a, b) => b - a).slice(0, 300)))
  } catch {
    // Storage full or private mode: unread dots come back next session, nothing else breaks.
  }
}

export function isToday(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
}

/** "5 phút trước" / "5 min ago" in the chosen language, falling back to a date after a week. */
export function relativeTime(iso: string, lang: 'vi' | 'en') {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000
  const rtf = new Intl.RelativeTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', { numeric: 'auto' })
  const abs = Math.abs(diff)
  if (abs < 60) return rtf.format(Math.round(diff), 'second')
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 7 * 86400) return rtf.format(Math.round(diff / 86400), 'day')
  return new Date(iso).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
