import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { roleConfig } from '@/constants/roles'
import { PageHeader } from '@/components/common/PageHeader'
import { DataView } from '@/components/common/DataView'
import { DetailTabs, Fold } from '@/components/common/DetailLayout'
import { LoadingState, ErrorState, Notice } from '@/components/common/AsyncState'
import { ActionDialog } from '@/components/common/ActionDialog'
import { Button } from '@/components/ui/button'
import { display, displayField } from '@/components/common/presentation'
import { canCall, useExecuteMutation, useReadQuery } from '@/services/backend/operations'
import type { ApproveTrainingPolicyCorrectionRequest, EnrollmentDto, EnrollmentModuleDto, QuizAttemptResultDto, TrainingPolicyCorrectionResultDto, TrainingPolicyReconciliationPreviewDto, TrainingPolicyCycleHistoryPageDto } from '@/services/backend/contracts'
import type { ActionSpec } from '@/features/workspace/resources'
import { TrainingPolicyNotice } from '@/components/common/TrainingPolicyNotice'

export function EnrollmentReviewPage() {
  const {id}=useParams(), user=useAppSelector(state=>state.auth.user), enrollmentId=Number(id), [action,setAction]=useState<ActionSpec|null>(null)
  const enabled=!!user&&Number.isSafeInteger(enrollmentId)&&enrollmentId>0&&canCall('Enrollments.Get',user.role)
  const enrollment=useReadQuery({operation:'Enrollments.Get',params:{id:enrollmentId}},{skip:!enabled}), e=enrollment.currentData as EnrollmentDto|undefined
  const modules=useReadQuery({operation:'Enrollments.Modules',params:{id:enrollmentId}},{skip:!e||!canCall('Enrollments.Modules',user?.role)})
  const eligibility=useReadQuery({operation:'Enrollments.Eligibility',params:{id:enrollmentId}},{skip:!e||!canCall('Enrollments.Eligibility',user?.role)})
  const attempts=useReadQuery({operation:'Enrollments.QuizAttempts',params:{id:enrollmentId}},{skip:!e||!canCall('Enrollments.QuizAttempts',user?.role)})
  const history=(attempts.currentData??[]) as QuizAttemptResultDto[], current=history.filter(item=>Date.parse(item.attemptedAt)>=Date.parse(e?.enrolledAt??'')), older=history.filter(item=>Date.parse(item.attemptedAt)<Date.parse(e?.enrolledAt??''))
  if(!user||!enabled)return <Notice>Không có quyền hoặc mã đăng ký học không hợp lệ.</Notice>
  const prefix=roleConfig[user.role].prefix, back=canCall('Assignments.List',user.role)?'/assignments':'/employees'
  return <><Link className="text-link" to={prefix+back}>← Quay lại đội ngũ</Link><PageHeader title={e?.courseTitle??'Chi tiết đăng ký học'} description="Xem tiến độ và tóm tắt bài thi trong phạm vi được cấp."/>{enrollment.error&&<ErrorState error={enrollment.error} retry={()=>void enrollment.refetch()}/>} {!e&&!enrollment.error?<LoadingState/>:e&&<>
    {enrollment.isFetching&&<p role="status">Đang cập nhật đăng ký học…</p>}
    <div className="action-bar">{canCall('Enrollments.Reset',user.role)&&e.state==='LOCKED'&&<Button onClick={()=>setAction({operation:'Enrollments.Reset',label:'Giao học lại từ đầu'})}>Mở lại đăng ký bị khóa</Button>}{canCall('Enrollments.Close',user.role)&&['ASSIGNED','IN_PROGRESS','ELIGIBLE'].includes(e.state)&&<Button variant="outline" onClick={()=>setAction({operation:'Enrollments.Close',label:'Đóng đăng ký',danger:true})}>Đóng đăng ký</Button>}</div>
    <TrainingPolicyNotice policy={e.policy} dueDate={e.dueDate} showTransitionDetails={user.role==='TRAINING_MANAGER'} />
    {user.role==='TRAINING_MANAGER'&&e.policy.transitionException&&<section className="panel mt-4" aria-label="Quyền chuyển tiếp"><h2>Đang áp dụng quyền chuyển tiếp</h2><p>Chu kỳ bắt đầu: {displayField('transitionCycleStartedAt',e.policy.transitionException.cycleStartedAt)}.</p><p>Điều kiện đang thực thi: thi lại {e.policy.effectiveMaxRetakes} lần, điểm danh tối thiểu {e.policy.effectiveMinAttendancePct}%.</p><p>Rule khôi phục: thi lại {e.policy.transitionException.reconstructedMaxRetakes} lần, điểm danh tối thiểu {e.policy.transitionException.reconstructedMinAttendancePct}%.</p><p>Lý do: {e.policy.transitionException.reason} · Người duyệt #{e.policy.transitionException.approvedBy} lúc {displayField('transitionApprovedAt',e.policy.transitionException.approvedAt)}.</p></section>}
    {user.role==='TRAINING_MANAGER'&&e.policy.provenance==='LEGACY_UNVERIFIED'&&<LegacyPolicyReconciliation enrollmentId={e.id} transitionExceptionActive={e.policy.reconciliationStatus==='TRANSITION_EXCEPTION'} onApplied={()=>void enrollment.refetch()}/>}
    {user.role==='TRAINING_MANAGER'&&<CyclePolicyHistory enrollmentId={e.id} currentCycleStartedAt={e.enrolledAt}/>}
    <DetailTabs tabs={[
      {key:'overview',title:'Tiến độ & điều kiện',content:<><section className="panel"><DataView value={e}/></section><section className="panel mt-5"><h2>Điều kiện dự thi</h2>{eligibility.error?<ErrorState error={eligibility.error} retry={()=>void eligibility.refetch()}/>:eligibility.currentData?<DataView value={eligibility.currentData}/>:<LoadingState/>}</section></>},
      {key:'modules',title:'Học phần & bài học',content:<section className="panel">{modules.error?<ErrorState error={modules.error} retry={()=>void modules.refetch()}/>:!modules.currentData?<LoadingState/>:(modules.currentData as EnrollmentModuleDto[]).map(item=><Fold key={item.module.id} title={`${item.module.moduleOrder}. ${display(item.module.moduleType)} · ${item.lessonsRead}/${item.lessonsTotal} bài`}><DataView value={item}/></Fold>)}</section>},
      {key:'attempts',title:'Tóm tắt quiz',content:<section className="panel"><h2>Chu kỳ học hiện tại</h2>{attempts.error?<ErrorState error={attempts.error} retry={()=>void attempts.refetch()}/>:!attempts.currentData?<LoadingState/>:<><DataView value={current}/>{older.length>0&&<Fold title="Bài thi của chu kỳ trước"><DataView value={older}/></Fold>}</>}<Notice>Đây là tóm tắt điểm của lần học, không hiển thị đáp án. Liên hệ giảng viên phụ trách để đối chiếu lịch và bản ghi thực hành.</Notice></section>},
    ]}/>
  </>}{action&&e&&<ActionDialog key={action.operation+e.id} action={action} record={{...e}} onClose={()=>setAction(null)}/>}</>
}

function CyclePolicyHistory({enrollmentId,currentCycleStartedAt}:{enrollmentId:number;currentCycleStartedAt:string}) {
  const [page,setPage]=useState(1)
  const query=useReadQuery({operation:'TrainingPolicyReconciliation.History',params:{id:enrollmentId},query:{page,size:10}})
  const refetch=query.refetch
  useEffect(()=>{void refetch()},[currentCycleStartedAt,refetch])
  const result=query.currentData as TrainingPolicyCycleHistoryPageDto|undefined
  return <section className="panel mt-4" aria-label="Lịch sử lượt học">
    <div className="section-header"><h2>Lịch sử lượt học</h2><Button variant="outline" disabled={query.isFetching} onClick={()=>void query.refetch()}>Tải lại lịch sử</Button></div>
    {query.error?<ErrorState error={query.error} retry={()=>void query.refetch()}/>:!result?<LoadingState/>:<>
      <p>Policy của từng chu kỳ được đọc từ snapshot lưu tại thời điểm giao/reset. Múi giờ calendar được ghi riêng; các thời điểm dưới đây hiển thị theo giờ Việt Nam.</p>
      <div className="space-y-3">{result.items.map((cycle,index)=><article className="rounded-lg border p-4" key={`${cycle.cycleStartedAt??'unknown'}-${index}`}>
        <h3>{cycle.active?'Chu kỳ đang hoạt động':'Chu kỳ trước'} · bắt đầu {cycle.cycleStartedAt?displayField('cycleStartedAt',cycle.cycleStartedAt):'Không đủ dữ liệu lịch sử'}</h3>
        {cycle.resetAt&&<p>Được reset lúc {displayField('resetAt',cycle.resetAt)}.</p>}
        {cycle.snapshotAvailable&&cycle.effective?<p>Policy đã dùng: hạn {cycle.effective.dueDays} ngày · thi lại {cycle.effective.maxRetakes} lần · điểm danh tối thiểu {cycle.effective.minAttendancePct}% · nguồn {cycle.provenance??'không rõ'} · calendar {cycle.calendarTimeZone??'không rõ'}.</p>:<p role="note">Không đủ dữ liệu lịch sử để xác định policy đã dùng; không suy ra từ policy hiện tại.</p>}
        {cycle.reconciliationStatus==='TRANSITION_EXCEPTION'&&<><p>Đã duyệt bảo lưu quyền cho chu kỳ này. Rule dựng lại: thi lại {cycle.reconstructed?.maxRetakes??'—'} lần · điểm danh {cycle.reconstructed?.minAttendancePct??'—'}%.</p><p>Lý do: {cycle.exceptionReason??'—'} · người duyệt #{cycle.approvedBy??'—'} · lúc {cycle.approvedAt?displayField('approvedAt',cycle.approvedAt):'—'}.</p><p>Nguồn audit: {cycle.sourceAuditIds.length?cycle.sourceAuditIds.join(', '):'không đủ dữ liệu'}.</p></>}
        {!cycle.reconciliationStatus?.startsWith('TRANSITION')&&cycle.reconstructed&&<p>Policy dựng lại có bằng chứng: hạn {cycle.reconstructed.dueDays} ngày · thi lại {cycle.reconstructed.maxRetakes} lần · điểm danh tối thiểu {cycle.reconstructed.minAttendancePct}%.</p>}
        <p>{cycle.message}</p>
      </article>)}</div>
      <div className="action-bar mt-3"><Button variant="outline" disabled={page<=1||query.isFetching} onClick={()=>setPage(value=>value-1)}>Trang trước</Button><span>Trang {result.page} · {result.total} chu kỳ</span><Button variant="outline" disabled={page*result.size>=result.total||query.isFetching} onClick={()=>setPage(value=>value+1)}>Trang sau</Button></div>
    </>}
  </section>
}

function LegacyPolicyReconciliation({enrollmentId,transitionExceptionActive,onApplied}:{enrollmentId:number;transitionExceptionActive:boolean;onApplied:()=>void}) {
  const [previewRequest,previewMutation]=useExecuteMutation(),[approveRequest,approveMutation]=useExecuteMutation()
  const [preview,setPreview]=useState<TrainingPolicyReconciliationPreviewDto|null>(null)
  const [result,setResult]=useState<TrainingPolicyCorrectionResultDto|null>(null)
  const [approvalNote,setApprovalNote]=useState(''),[error,setError]=useState<unknown>(null)
  const createPreview=useCallback(async()=>{setError(null);setResult(null);try{const value=await previewRequest({operation:'TrainingPolicyReconciliation.Preview',params:{id:enrollmentId}}).unwrap() as TrainingPolicyReconciliationPreviewDto;setPreview(value)}catch(e){setError(e)}},[enrollmentId,previewRequest])
  useEffect(()=>{if(transitionExceptionActive)void createPreview()},[transitionExceptionActive,createPreview])
  async function approve(){if(!preview?.previewHash)return;setError(null);try{const value=await approveRequest({operation:'TrainingPolicyReconciliation.Approve',params:{id:enrollmentId},body:{previewHash:preview.previewHash,approvalNote} satisfies ApproveTrainingPolicyCorrectionRequest}).unwrap() as TrainingPolicyCorrectionResultDto;setResult(value);setPreview(null);setApprovalNote('');onApplied()}catch(e){setError(e)}}
  const impact=preview?.rightsImpact
  return <section className="panel mt-4" aria-label="Đối soát quy định chu kỳ cũ">
    <div className="section-header"><h2>Đối soát policy lịch sử</h2><Button variant="outline" disabled={previewMutation.isLoading||approveMutation.isLoading} onClick={()=>void createPreview()}>{previewMutation.isLoading?'Đang đối chiếu…':'Tạo preview từ audit'}</Button></div>
    <p>Chỉ TRAINING_MANAGER được duyệt. Preview không ghi thay đổi; ngày hạn và lịch sử học được giữ nguyên.</p>
    {error!==null&&<ErrorState error={error} retry={()=>void createPreview()}/>}
    {transitionExceptionActive&&<p role="status">Ngoại lệ đã được duyệt cho cycle này. Điều kiện hiệu lực được giữ nguyên; rule dựng lại chỉ để đối chiếu.</p>}
    {preview&&<div className="mt-3 space-y-2">
      {!preview.evidenceComplete?<><p role="alert">Không đủ bằng chứng để dựng policy lịch sử. Không thể duyệt hiệu chỉnh.</p><ul>{preview.evidenceGaps.map(gap=><li key={gap}>{gap}</li>)}</ul></>:<>
        <p>Policy hiện tại: thi lại {preview.current.maxRetakes} lần · attendance tối thiểu {preview.current.minAttendancePct}%.</p>
        <p>Policy dựng lại: thi lại {preview.reconstructed?.maxRetakes} lần · attendance tối thiểu {preview.reconstructed?.minAttendancePct}%.</p>
        <p>{preview.dueDate?`Hạn hiện hữu ${preview.dueDate} sẽ không đổi.`:'Chu kỳ hiện không có hạn.'} Audit nguồn: {preview.sourceAuditIds.join(', ')}.</p>
        {impact&&<p>Lượt thi đã dùng {impact.attemptsUsedThisCycle}; lượt còn lại {impact.retakesLeftBefore} → {impact.retakesLeftAfter}. Attendance {impact.attendancePercent}%: ngưỡng {impact.attendanceMinimumBefore}% → {impact.attendanceMinimumAfter}%.{impact.wouldReduceRights?(transitionExceptionActive?' Ngoại lệ đang giữ nguyên quyền hiệu lực của cycle này.':' Rule dựng lại sẽ làm giảm quyền; duyệt sẽ giữ nguyên các ngưỡng đang áp dụng cho cycle này.'):' Không thấy giảm quyền hiện tại.'}</p>}
        {transitionExceptionActive?<p>Nguồn audit: {preview.sourceAuditIds.join(', ')}.</p>:<><label className="block">Ghi chú phê duyệt<input className="field mt-1 w-full" value={approvalNote} onChange={event=>setApprovalNote(event.target.value)} maxLength={500} required /></label>
        <Button disabled={!approvalNote.trim()||approveMutation.isLoading} onClick={()=>void approve()}>{approveMutation.isLoading?'Đang lưu…':impact?.wouldReduceRights?'Duyệt và giữ quyền chu kỳ này':'Duyệt hiệu chỉnh policy'}</Button></>}
      </>}
    </div>}
    {result&&<p role="status">{result.message}</p>}
  </section>
}
