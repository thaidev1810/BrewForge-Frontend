import { StatusLabel } from '@/components/common/StatusBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Fold } from '@/components/common/DetailLayout'
import { ProductLearningNotice } from '@/components/common/ProductLearningNotice'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { roleConfig } from '@/constants/roles'
import { PageHeader } from '@/components/common/PageHeader'
import { ResourcePicker } from '@/components/common/ContractForm'
import { ActionDialog } from '@/components/common/ActionDialog'
import { ErrorState, LoadingState, Notice } from '@/components/common/AsyncState'
import { display } from '@/components/common/presentation'
import { Button } from '@/components/ui/button'
import { canCall, useReadQuery } from '@/services/backend/operations'
import type { LearningPathDto } from '@/services/backend/contracts'
import { pathEnrollmentLink } from '@/services/backend/learningFlow'
import { PathAssignmentResult } from './PathAssignmentResult'
import type { PathAssignmentDto } from '@/services/backend/contracts'

export function LearningPathPage() {
  const user = useAppSelector(s => s.auth.user), [person, setPerson] = useState<number | null>(null), [open, setOpen] = useState(false)
  const canManage = canCall('LearningPath.Get', user?.role), [mine, setMine] = useState(true)
  const ownMode = canCall('LearningPath.Mine', user?.role) && (mine || !canManage)
  const userId = ownMode ? Number(user?.id) : person
  const query = useReadQuery(ownMode ? { operation: 'LearningPath.Mine' } : { operation: 'LearningPath.Get', params: { userId: userId ?? 0 } }, { skip: !user || !userId || !ownMode && !canManage })
  const path = query.currentData as LearningPathDto | undefined
  if (!user) return null
  const prefix = roleConfig[user.role].prefix
  return <><PageHeader title="Lộ trình học" description="Xem các khóa cần học và điều kiện riêng của từng nhóm." /><ProductLearningNotice />
    {canManage && <section className="panel mb-6">{canCall('LearningPath.Mine', user.role) && <label><input type="checkbox" checked={mine} onChange={e => { setMine(e.target.checked); setOpen(false) }} /> Lộ trình của tôi</label>}{!ownMode && <ResourcePicker field="userId" value={person} onChange={v => { setPerson(Number(v) || null); setOpen(false) }} />}</section>}
    {!userId ? <Notice>Chọn nhân viên trong phạm vi được phép để xem lộ trình.</Notice> : query.isLoading || query.isFetching && !path ? <LoadingState /> : <>
      {query.error && <ErrorState error={query.error} retry={() => void query.refetch()} />}
      {path && <><section className="panel"><h2>{path.fullName}</h2><p>{display(path.role)} · {path.branchId ? `Chi nhánh #${path.branchId}` : 'Toàn chuỗi'}</p><Notice>Các khóa có thể học song song. Nếu một nhóm khác có điều kiện tiên quyết, xem điều kiện ngay dưới nhóm đó. Lộ trình cập nhật khi chứng chỉ được cấp.</Notice>{canCall('LearningPath.Assign', user.role) && <Button onClick={() => setOpen(true)}>Giao các khóa đang mở</Button>}{!path.stages.length && <p>Chưa có quy định bắt buộc phù hợp cho nhân viên này.</p>}</section>
        {path.stages.map(stage => <Fold key={stage.regulationId} open={!stage.blocked&&!stage.courses.every(c=>c.status==='CERTIFIED')} title={<span>{display(stage.courseType)} <StatusBadge variant={stage.blocked?'warning':stage.courses.length&&stage.courses.every(c=>c.status==='CERTIFIED')?'success':'info'}>{stage.blocked?'Bị chặn bởi tiên quyết':stage.courses.length&&stage.courses.every(c=>c.status==='CERTIFIED')?'Đã hoàn thành':'Giai đoạn đang mở'}</StatusBadge></span>}><p>Tiên quyết: {stage.prerequisiteType ? display(stage.prerequisiteType) : 'Không có'} · Hạn học {stage.dueDays} ngày</p>{stage.blocked && <Notice>{stage.courseType === 'PRODUCT' && stage.prerequisiteType === 'INDUCTION' ? 'Thiết lập khóa pha chế đang yêu cầu hội nhập, khác với quy định hiện tại. Liên hệ quản lý đào tạo để kiểm tra; không cần học hội nhập để thay thế việc sửa thiết lập.' : <>Cần hoàn thành nhóm {display(stage.prerequisiteType)} theo điều kiện của khóa học.</>}</Notice>}{!stage.courses.length && <p>Chưa có khóa công bố phù hợp với quy định và menu chi nhánh.</p>}{stage.courses.map(course => { const link = pathEnrollmentLink(prefix, course, path.userId === Number(user.id), user.role === 'TRAINER',user.role==='TRAINING_MANAGER'&&canCall('Enrollments.Get',user.role)); return <article className="lesson-card" key={course.courseId}><h3>{course.title}</h3><p><StatusLabel value={course.status} domain="learningPath" /> · <StatusLabel value={course.enrollmentState} domain="enrollment" />{course.dueDate ? ` · Hạn ${course.dueDate}` : ''}</p>{link ? <Link className="text-link" to={link}>Mở đăng ký học →</Link> : <p className="muted">{course.enrollmentId ? 'Bạn chưa có quyền xem chi tiết đăng ký này.' : 'Khóa học chưa được giao.'}</p>}{course.certificateId && canCall('Certificates.Get', user.role) && <Link className="text-link ml-3" to={`${prefix}/certificates/${course.certificateId}`}>Xem chứng chỉ</Link>}</article> })}</Fold>)}
      </>}
    </>}
    {open && userId && path && <ActionDialog action={{ operation: 'LearningPath.Assign', label: 'Giao các khóa đang mở', params: () => ({ userId }), note: <><p>Giao khóa học cho <strong data-private-person>{path.fullName}</strong>.</p><p>Chỉ giao các khóa đã mở và chưa có lần học hoặc chứng chỉ. Khóa pha chế không cần hoàn thành hội nhập trước. Các điều kiện khác được kiểm tra riêng cho từng khóa.</p></> }} renderResult={result => <PathAssignmentResult result={result as PathAssignmentDto} />} onClose={() => setOpen(false)} />}
  </>
}
