import type { TrainingPolicyDto } from '@/services/backend/contracts'
import { displayField } from './presentation'

export function TrainingPolicyNotice({ policy, dueDate, showTransitionDetails = false }: { policy: TrainingPolicyDto; dueDate: string | null; showTransitionDetails?: boolean }) {
  const vietnam = policy.timeZone === 'Asia/Ho_Chi_Minh'
  const transition = policy.transitionException
  return <section className="panel training-policy" aria-label="Căn cứ hạn học">
    <p>{dueDate ? <>Hạn {displayField('dueDate', dueDate)} bao gồm trọn ngày theo {vietnam ? 'giờ Việt Nam (UTC+7)' : 'UTC'}; quá hạn từ {policy.dueExclusiveAt ? displayField('dueExclusiveAt', policy.dueExclusiveAt) : 'thời điểm chưa xác định'}.</> : 'Lượt học này không có hạn hoàn thành.'}</p>
    {policy.provenance === 'LEGACY_UNVERIFIED' && <p role="note">{transition ? 'Đang áp dụng quyền chuyển tiếp: các lượt thi lại và ngưỡng điểm danh hiển thị bên dưới là điều kiện đang được dùng cho chu kỳ này. Quy định dựng lại chỉ dùng để đối chiếu.' : 'Suy ra — cần đối soát. Hạn và quyền hiện có được giữ nguyên cho đến khi xác minh đủ chuỗi audit và có phê duyệt.'}</p>}
    <details><summary>Căn cứ áp dụng cho lượt học này</summary>
      <p>Giao ngày {displayField('assignedOn', policy.assignedOn)} · Quy định #{policy.regulationId ?? 'mặc định'} · Hạn {policy.dueDays} ngày · Thi lại {policy.effectiveMaxRetakes} lần · Điểm danh tối thiểu {policy.effectiveMinAttendancePct}%.</p>
      {transition && showTransitionDetails && <><p>Rule khôi phục có bằng chứng: {transition.reconstructedMaxRetakes} lượt thi lại · điểm danh tối thiểu {transition.reconstructedMinAttendancePct}%.</p><p>Lý do: {transition.reason} · Người duyệt #{transition.approvedBy} · {displayField('transitionApprovedAt', transition.approvedAt)}.</p></>}
    </details>
  </section>
}
