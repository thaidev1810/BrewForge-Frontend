import { useState } from 'react'
import { useAppSelector } from '@/app/hooks'
import { ActionDialog } from '@/components/common/ActionDialog'
import { Notice, ErrorState } from '@/components/common/AsyncState'
import { Button } from '@/components/ui/button'
import { display, displayField } from '@/components/common/presentation'
import { canCall, rowsOf, useReadQuery } from '@/services/backend/operations'
import type { RetrainingObligationDto } from '@/services/backend/contracts'

export function ObligationPanel({ actionId, closed, required, obligations }: { actionId: number; closed: boolean; required: boolean; obligations: RetrainingObligationDto[] }) {
  const user = useAppSelector(s => s.auth.user), [employee, setEmployee] = useState<number | null>(null)
  const people = useReadQuery({ operation: 'UserLookup.Lookup', query: { ids: obligations.map(o => o.employeeId).join(','), includeInactive: true } }, { skip: !obligations.length || !canCall('UserLookup.Lookup', user?.role) })
  const names = new Map(rowsOf(people.currentData).map(p => [Number(p.id), String(p.fullName)]))
  if (!required) return <section className="panel mt-6"><h2>Học lại</h2><Notice>Yêu cầu này không yêu cầu học lại.</Notice></section>
  if (closed && !obligations.length) return <section className="panel mt-6"><h2>Lịch sử học lại</h2><Notice>Yêu cầu đã đóng trước khi ghi nhận nghĩa vụ học lại. Giữ hồ sơ lịch sử để đối chiếu; không tự tạo nghĩa vụ mới.</Notice></section>
  return <section className="panel mt-6" aria-label="Nghĩa vụ học lại"><h2>Nghĩa vụ học lại hiện tại</h2><Notice>Kết quả học hoặc chứng chỉ trước đây không thay thế lần học lại được giao trong yêu cầu này. Chỉ kết quả đối soát hiện tại hoặc miễn có lý do mới đáp ứng nghĩa vụ.</Notice>
    {!obligations.length && <p>Chưa có nghĩa vụ được ghi nhận. Với yêu cầu cũ còn mở, cần giao học lại hoặc đối soát trước khi đóng.</p>}
    {people.error && <ErrorState error={people.error} retry={() => void people.refetch()} />}
    {obligations.map(o => <article className="mb-4" key={o.id}><h3>{names.get(o.employeeId) ?? `Nhân viên #${o.employeeId}`}</h3><p role="status">{o.status === 'EXEMPTED' ? 'Đã miễn học lại' : o.completed ? 'Đã đạt nghĩa vụ học lại' : o.status === 'PENDING' ? o.legacy ? 'Nghĩa vụ cũ chờ đối soát: cần giao học lại hoặc miễn có lý do' : 'Chưa được giao học lại' : 'Chưa đạt lần học lại được giao'}</p>
      {o.courseId && <p>Khóa học #{o.courseId}{o.recipeVersionId ? ` · SOP #${o.recipeVersionId}` : ''}</p>}
      {o.enrollmentState && <p>Trạng thái lần học: {display(o.enrollmentState)}</p>}
      {o.assignedAt && <p>Được giao: {displayField('assignedAt', o.assignedAt)}</p>}
      {o.exemptReason && <p>Lý do miễn: {o.exemptReason}</p>}
      {!closed && o.status !== 'EXEMPTED' && canCall('CorrectiveActions.ExemptObligation', user?.role) && <Button variant="outline" onClick={() => setEmployee(o.employeeId)}>Miễn học lại có lý do</Button>}
    </article>)}
    {employee !== null && <ActionDialog action={{ operation: 'CorrectiveActions.ExemptObligation', label: 'Miễn học lại có lý do', note: 'Việc miễn được ghi nhận và không thể hoàn tác. Nhập lý do cụ thể.', params: () => ({ id: actionId, employeeId: employee }) }} renderResult={() => <Notice>Đã ghi nhận miễn học lại. Danh sách nghĩa vụ đang được cập nhật.</Notice>} disabledReason={closed ? 'Yêu cầu đã đóng.' : undefined} onClose={() => setEmployee(null)} />}
  </section>
}
