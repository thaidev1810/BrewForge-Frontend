import { cloneElement, isValidElement, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { Button } from '@/components/ui/button'
import { apiClient } from '@/services/apiClient'
import { normalizeApiError } from '@/services/apiError'
import { errorMessage } from '@/services/errorPresentation'
import type { QualificationCandidateView, QualificationOptions, QualificationRoundView } from '@/services/backend/contracts'
import { useQualificationsQuery, useQualificationOptionsQuery, useQualificationQuery, useQualificationCommandMutation } from './qualificationApi'

const input = 'min-h-11 w-full min-w-0 rounded-lg border bg-background px-3 py-2 text-sm'
function Field({ title, children }: { title: string; children: ReactNode }) { return <label className="grid min-w-0 gap-1 text-sm font-medium"><span>{title}</span>{isValidElement<{ 'aria-label'?: string }>(children) ? cloneElement(children, { 'aria-label': title }) : children}</label> }
function Panel({ title, children }: { title: string; children: ReactNode }) { return <section className="grid min-w-0 gap-4 rounded-xl border bg-card p-4 sm:p-6"><h2 className="text-lg font-semibold">{title}</h2>{children}</section> }
type Send = (path: string, body: unknown) => Promise<boolean>
const date = (v: string) => new Date(v).toLocaleString('vi-VN')
const parse = (v: string) => JSON.parse(v) as string[]
const person = (view: QualificationRoundView, id: number | null) => view.people?.find(p => p.id === id)?.name ?? 'Người phụ trách'
const stepLabel = (view: QualificationRoundView, item: string) => { const step = view.performanceItems?.find(s => s.item === item); return step ? `Bước ${step.stepOrder}: ${step.actionText}` : 'Tiêu chí thực hiện SOP' }
function qualificationError(e: unknown) {
  const error = normalizeApiError(e)
  const messages: Record<string, string> = {
    'This submission or recording has already been evaluated for this part.': 'Phần này của video đã được chấm hoặc yêu cầu đã được gửi. Tải lại hồ sơ để xem kết quả; không gửi thêm một lần chấm trùng.',
    'This part has already passed. Only a failed part may be assessed again.': 'Phần này đã đạt. Chỉ đánh giá lại phần chưa đạt và giữ nguyên kết quả đã đạt.',
    'Complete the PRODUCT theory and quiz before the qualification assessment.': 'Ứng viên cần hoàn thành lý thuyết PRODUCT và đạt quiz trong lượt học hiện tại trước khi được đánh giá.',
    "Attendance at this round's expert demonstration is required.": 'Cần xác nhận ứng viên đã tham dự buổi chuyên gia của đúng đợt này trước khi đánh giá.',
    'The evaluating expert must have run and uploaded this recording.': 'Chọn video do chính bạn phụ trách và tải lên trong đợt này. Mỗi chuyên gia chịu trách nhiệm về bằng chứng mình chấm.',
    'Choose a recording from this candidate and round.': 'Video không thuộc hồ sơ ứng viên trong đợt này. Chọn lại video đúng hồ sơ.',
    'Only the assigned demonstration expert can attest attendance after the session ends.': 'Chỉ chuyên gia được giao buổi này mới được xác nhận điểm danh sau giờ kết thúc.',
    'The PRODUCT course must be published and its exact SOP version still released.': 'Khóa PRODUCT phải đang công bố và đúng phiên bản SOP còn hiệu lực phát hành. Kiểm tra lại SOP trước khi tiếp tục.',
    'This candidate belongs to an earlier enrollment cycle. Create a new round for the current cycle.': 'Hồ sơ thuộc lượt học cũ. Quản lý đào tạo cần tạo đợt mới gắn với lượt học hiện tại.',
  }
  if (error.rule === 'QUALIFICATION_EXPERT_SCOPE') return 'Bạn chưa có phân công chuyên gia hiệu lực cho phần đánh giá trong đợt này, hoặc đang tự chấm. Nhờ R&D kiểm tra phân công đúng phạm vi.'
  if (error.rule === 'QUALIFICATION_SELF_APPROVAL') return 'Một RD_MANAGER khác phải phê duyệt phân công khi bạn là chuyên gia đánh giá.'
  return messages[error.message] ?? errorMessage(error, 'TrainerQualifications.Evaluate')
}

export function TrainerQualificationPage() {
  const user = useAppSelector(s => s.auth.user), manager = user?.role === 'TRAINING_MANAGER', rd = user?.role === 'RD_MANAGER'
  const [search, setSearch] = useSearchParams(), id = Number(search.get('round')) || 0
  const list = useQualificationsQuery(), options = useQualificationOptionsQuery(undefined, { skip: !manager && !rd })
  const detail = useQualificationQuery(id, { skip: !id }), [command, state] = useQualificationCommandMutation()
  const [message, setMessage] = useState(''), [error, setError] = useState(''), feedback = useRef<HTMLParagraphElement>(null)
  useEffect(() => { if (error) feedback.current?.focus() }, [error])
  function select(round: number) { setSearch({ round: String(round) }); setError(''); setMessage('') }
  const send: Send = async (path, body) => {
    setError(''); setMessage('')
    try { await command({ path, body }).unwrap(); setMessage('Đã lưu. Kết quả và lịch sử được đọc lại từ hệ thống.'); return true }
    catch (e) { setError(qualificationError(e)); return false }
  }
  const view = detail.currentData
  return <div className="grid min-w-0 gap-6">
    <header><h1 className="text-2xl font-semibold">Thẩm định giảng viên cho SOP mới</h1><p className="mt-2 text-sm text-muted-foreground">Chuyên gia được R&D phê duyệt theo từng đợt và phiên bản. Đạt thực hiện để có chứng chỉ; đạt thêm hướng dẫn để được phân dạy workshop.</p></header>
    <p role="status">{message}</p>{error && <p ref={feedback} tabIndex={-1} role="alert">{error}</p>}
    {manager && options.currentData && <Create options={options.currentData} busy={state.isLoading} send={send} />}
    {(list.error || options.error) && <p role="alert">Không tải được dữ liệu thẩm định. <Button variant="outline" onClick={() => { void list.refetch(); if (manager || rd) void options.refetch() }}>Thử lại</Button></p>}
    <Panel title="Các đợt trong phạm vi của bạn">
      {list.isLoading && <p role="status">Đang tải các đợt…</p>}
      {list.currentData?.length === 0 && <p>Chưa có đợt được giao. Quản lý đào tạo tạo đợt trước khi R&D duyệt chuyên gia.</p>}
      <div className="grid gap-3 sm:grid-cols-2">{list.currentData?.map(r => <article className="grid min-w-0 gap-2 rounded-lg border p-4" key={r.id}><h3 className="break-words font-semibold">{r.name}</h3><p className="text-sm">Hồ sơ SOP · {r.state === 'APPROVED' ? 'Đã duyệt' : 'Chờ R&D duyệt'}</p><Button type="button" variant={id === r.id ? 'default' : 'outline'} onClick={() => select(r.id)}>Mở đợt {r.id}</Button></article>)}</div>
    </Panel>
    {id > 0 && detail.isFetching && <p role="status">Đang đọc hồ sơ thẩm định…</p>}
    {detail.error && <p role="alert">Đợt không tồn tại hoặc không thuộc phạm vi của bạn. <Button variant="outline" onClick={() => void detail.refetch()}>Thử tải lại đợt</Button></p>}
    {view && <>
      <Panel title={view.round.name}><p>{view.courseTitle} · {view.sop?.recipeName ?? 'SOP đã chọn'} · v{view.sop?.versionNo}</p><p>{view.round.approvedAt ? `Được ${person(view, view.round.approvedBy)} duyệt lúc ${date(view.round.approvedAt)}: ${view.round.approvalReason}` : 'Chờ R&D duyệt nội dung, checklist và phân công chuyên gia.'}</p>
        <div className="grid gap-4 sm:grid-cols-2"><div><h3 className="font-semibold">Checklist thực hiện theo SOP</h3><ul className="list-inside list-disc">{parse(view.round.performanceChecklistJson).map(x => <li key={x}>{stepLabel(view, x)}</li>)}</ul></div><div><h3 className="font-semibold">Checklist năng lực hướng dẫn</h3><ul className="list-inside list-disc">{parse(view.round.teachingChecklistJson).map(x => <li key={x}>{x}</li>)}</ul></div></div>
        {rd && options.currentData && <ExpertForm key={id} view={view} options={options.currentData} me={Number(user.id)} send={send} busy={state.isLoading} />}
        <h3 className="font-semibold">Lịch sử phân công chuyên gia</h3>{view.experts.map(a => <article key={a.id} className="grid gap-2 rounded-lg border p-3"><p>{person(view, a.expertId)} · {a.scope === 'BOTH' ? 'Thực hiện và hướng dẫn' : a.scope === 'PERFORMANCE' ? 'Thực hiện' : 'Hướng dẫn'} · {a.revokedAt ? 'Đã thu hồi' : 'Đang hiệu lực'}</p><p>Căn cứ: {a.rationale}</p><p className="text-sm">{person(view, a.approvedBy)} duyệt lúc {date(a.approvedAt)}{a.revokedAt && ` · Thu hồi bởi ${person(view, a.revokedBy)} lúc ${date(a.revokedAt)}: ${a.revocationReason}`}</p>{rd && !a.revokedAt && <Revoke id={id} assignmentId={a.id} busy={state.isLoading} send={send} />}</article>)}
      </Panel>
      {view.round.state === 'APPROVED' && <Panel title="Buổi chuyên gia hướng dẫn và làm mẫu">
        {manager && <SessionForm key={id} view={view} busy={state.isLoading} send={send} />}
        {!view.sessions.length && <p>Chưa xếp buổi chuyên gia. Cần tham dự buổi này trước khi đánh giá.</p>}
        {view.sessions.map(s => <article key={s.id} className="rounded-lg border p-3"><h3 className="font-semibold">Buổi #{s.id} · {s.location}</h3><p>{date(s.startsAt)} – {date(s.endsAt)}</p><p className="text-sm">Chuyên gia: {person(view, view.experts.find(a => a.id === s.expertAssignmentId)?.expertId ?? null)}</p></article>)}
      </Panel>}
      <Panel title="Hồ sơ từng ứng viên"><p className="text-sm">Kết quả từng người độc lập. Chỉ đánh giá lại phần chưa đạt; một video có thể dùng cho hai phần với hai kết quả riêng.</p>{view.candidates.map(c => <Candidate key={`${id}-${c.candidate.id}`} view={view} row={c} me={Number(user?.id)} role={user?.role ?? ''} busy={state.isLoading} send={send} />)}</Panel>
    </>}
  </div>
}

function Create({ options, busy, send }: { options: QualificationOptions; busy: boolean; send: Send }) {
  const [name, setName] = useState(''), [course, setCourse] = useState(''), [people, setPeople] = useState<number[]>([])
  const [checklist, setChecklist] = useState('Làm mẫu đúng SOP\nGiải thích căn cứ và thao tác\nNhận diện và hướng dẫn sửa lỗi')
  async function save(e: FormEvent) { e.preventDefault(); if (await send('', { courseId: Number(course), name, candidateIds: people, teachingChecklist: checklist.split('\n').map(x => x.trim()).filter(Boolean) })) { setName(''); setPeople([]) } }
  return <Panel title="Tạo đợt thẩm định"><form onSubmit={save} className="grid gap-3">
    <Field title="Tên đợt"><input required maxLength={200} className={input} value={name} onChange={e => setName(e.target.value)} /></Field>
    <Field title="Khóa PRODUCT và SOP đã phát hành"><select required className={input} value={course} onChange={e => setCourse(e.target.value)}><option value="">Chọn khóa đã công bố</option>{options.courses.map(c => <option key={c.id} value={c.id}>{c.title} · {c.recipeName} · v{c.versionNo}</option>)}</select></Field>
    <fieldset className="max-h-64 overflow-auto rounded-lg border p-3"><legend>Chọn ứng viên giảng viên</legend>{options.candidates.map(p => <label key={p.id} className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={people.includes(p.id)} onChange={e => setPeople(e.target.checked ? [...people, p.id] : people.filter(x => x !== p.id))} />{p.name}</label>)}</fieldset>
    <Field title="Checklist hướng dẫn (mỗi dòng một tiêu chí)"><textarea required rows={3} className={input} value={checklist} onChange={e => setChecklist(e.target.value)} /></Field><p className="text-sm">Checklist thực hiện được chốt từ các bước SOP. R&D duyệt cả hai checklist khi duyệt đợt.</p><Button disabled={busy || !people.length}>Tạo đợt và giao khóa học</Button>
  </form></Panel>
}
function ExpertForm({ view, options, me, send, busy }: { view: QualificationRoundView; options: QualificationOptions; me: number; send: Send; busy: boolean }) {
  const [expert, setExpert] = useState(''), [scope, setScope] = useState('BOTH'), [reason, setReason] = useState(''), [approval, setApproval] = useState('')
  const pending = view.round.state !== 'APPROVED'
  async function save(e: FormEvent) { e.preventDefault(); const assignment = { expertId: Number(expert), scope, rationale: reason }; if (await send(`/${view.round.id}/${pending ? 'approve' : 'experts'}`, pending ? { reason: approval, experts: [assignment] } : assignment)) { setExpert(''); setReason('') } }
  return <form className="grid gap-3 rounded-lg border p-4" onSubmit={save}><h3 className="font-semibold">{pending ? 'Duyệt nội dung và chỉ định chuyên gia' : 'Bổ sung phân công chuyên gia'}</h3><Field title="Chuyên gia R&D"><select required className={input} value={expert} onChange={e => setExpert(e.target.value)}><option value="">Chọn người đánh giá</option>{options.experts.filter(p => p.id !== me).map(p => <option key={p.id} value={p.id}>{p.name} · {p.role === 'RD_MANAGER' ? 'Quản lý R&D' : 'Chuyên gia R&D'}</option>)}</select></Field><p className="text-sm">Không cần chứng chỉ học viên SOP mới. Nếu bạn đánh giá, một RD_MANAGER khác phải phê duyệt phân công.</p><Field title="Phạm vi được đánh giá"><select className={input} value={scope} onChange={e => setScope(e.target.value)}><option value="BOTH">Thực hiện và hướng dẫn</option><option value="PERFORMANCE">Chỉ thực hiện</option><option value="TEACHING">Chỉ hướng dẫn</option></select></Field><Field title="Căn cứ chuyên môn của chuyên gia"><textarea required className={input} value={reason} onChange={e => setReason(e.target.value)} /></Field>{pending && <Field title="Nhận xét duyệt nội dung và hai checklist"><textarea required className={input} value={approval} onChange={e => setApproval(e.target.value)} /></Field>}<Button disabled={busy}>{pending ? 'Duyệt đợt và phân công' : 'Phê duyệt phân công bổ sung'}</Button></form>
}
function Revoke({ id, assignmentId, busy, send }: { id: number; assignmentId: number; busy: boolean; send: Send }) {
  const [reason, setReason] = useState('')
  return <form className="grid gap-2" onSubmit={e => { e.preventDefault(); void send(`/${id}/experts/${assignmentId}/revoke`, { reason }) }}><Field title={`Lý do thu hồi phân công ${assignmentId}`}><input required className={input} value={reason} onChange={e => setReason(e.target.value)} /></Field><Button variant="outline" disabled={busy}>Thu hồi phân công {assignmentId}</Button></form>
}
function SessionForm({ view, busy, send }: { view: QualificationRoundView; busy: boolean; send: Send }) {
  const [expert, setExpert] = useState(''), [start, setStart] = useState(''), [end, setEnd] = useState(''), [location, setLocation] = useState('')
  return <form className="grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); void send(`/${view.round.id}/sessions`, { expertAssignmentId: Number(expert), startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(), location }) }}><Field title="Chuyên gia hướng dẫn buổi"><select required className={input} value={expert} onChange={e => setExpert(e.target.value)}><option value="">Chọn phân công được duyệt</option>{view.experts.filter(a => !a.revokedAt).map(a => <option key={a.id} value={a.id}>{person(view, a.expertId)} · {a.scope === 'BOTH' ? 'Thực hiện và hướng dẫn' : a.scope === 'PERFORMANCE' ? 'Thực hiện' : 'Hướng dẫn'}</option>)}</select></Field><Field title="Địa điểm buổi hướng dẫn"><input required className={input} value={location} onChange={e => setLocation(e.target.value)} /></Field><Field title="Bắt đầu (giờ địa phương)"><input required type="datetime-local" className={input} value={start} onChange={e => setStart(e.target.value)} /></Field><Field title="Kết thúc (giờ địa phương)"><input required type="datetime-local" className={input} min={start || undefined} value={end} onChange={e => setEnd(e.target.value)} /></Field><Button disabled={busy}>Lưu buổi chuyên gia</Button></form>
}
function Candidate({ view, row, me, role, busy, send }: { view: QualificationRoundView; row: QualificationCandidateView; me: number; role: string; busy: boolean; send: Send }) {
  const id = row.candidate.id, base = `/${view.round.id}/candidates/${id}`
  const assigned = view.experts.filter(a => a.expertId === me && !a.revokedAt), isExpert = assigned.length > 0 && row.candidate.userId !== me && ['RD_SPECIALIST', 'RD_MANAGER'].includes(role)
  const [note, setNote] = useState(''), [sessionId, setSessionId] = useState(''), [present, setPresent] = useState(true), [file, setFile] = useState<File | null>(null)
  const [play, setPlay] = useState<number | null>(null)
  const ready = view.round.state === 'APPROVED' && row.currentCycle && row.theoryComplete && row.quizPassed && row.attended
  return <article data-testid={`qualification-candidate-${id}`} className="grid min-w-0 gap-4 rounded-xl border p-4"><h3 className="text-lg font-semibold">{row.name}</h3><p className="text-sm">Lượt học #{row.candidate.enrollmentId} · {row.currentCycle ? 'Đúng lượt hiện tại' : 'Hồ sơ lượt cũ, cần tạo đợt mới'}</p><ul className="grid gap-1 text-sm"><li>Lý thuyết: {row.theoryComplete ? 'Hoàn thành' : 'Chưa hoàn thành'} · Quiz: {row.quizPassed ? 'Đạt' : 'Chưa đạt'}</li><li>Buổi chuyên gia: {row.attended ? 'Đã tham dự' : 'Chưa xác nhận tham dự'}</li><li>Thực hiện SOP: {row.performancePassed ? 'Đạt' : 'Chưa đạt'} · Hướng dẫn: {row.teachingPassed ? 'Đạt' : 'Chưa đạt'}</li><li>Chứng chỉ: {row.certificateId ? `Đã cấp #${row.certificateId}` : 'Chưa cấp'} · {row.canTeach ? 'Đủ năng lực dạy workshop đúng phiên bản; vẫn cần phạm vi chi nhánh và lịch hợp lệ.' : 'Chưa đủ điều kiện phân dạy workshop.'}</li></ul>
    {row.candidate.userId === me && <Link className="underline" to={`../learning/${row.candidate.enrollmentId}`}>Mở lý thuyết và quiz PRODUCT</Link>}
    {isExpert && view.round.state === 'APPROVED' && row.currentCycle && <>
      <form className="grid gap-3" onSubmit={e => { e.preventDefault(); void send(`/${view.round.id}/sessions/${sessionId}/candidates/${id}/attendance`, { present, note }) }}><h4 className="font-semibold">Xác nhận tham dự buổi chuyên gia</h4><Field title="Buổi để điểm danh"><select required className={input} value={sessionId} onChange={e => setSessionId(e.target.value)}><option value="">Chọn buổi bạn hướng dẫn</option>{view.sessions.filter(s => assigned.some(a => a.id === s.expertAssignmentId)).map(s => <option key={s.id} value={s.id}>#{s.id} · {s.location}</option>)}</select></Field><label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={present} onChange={e => setPresent(e.target.checked)} />Có mặt</label><Field title="Căn cứ điểm danh"><input required className={input} value={note} onChange={e => setNote(e.target.value)} /></Field><Button disabled={busy}>Lưu điểm danh ứng viên</Button></form>
      {ready ? <form className="grid gap-3" onSubmit={async e => { e.preventDefault(); if (file) { const body = new FormData(); body.append('file', file); await send(base + '/recordings', body) } }}><h4 className="font-semibold">Bằng chứng video thật</h4><p className="text-sm">Ghi rõ phần thực hiện và phần hướng dẫn. Có thể dùng chung một video cho cả hai kết quả. MP4, MOV hoặc WebM, tối đa 200 MB.</p><Field title="Video đánh giá ứng viên"><input required type="file" accept=".mp4,.mov,.webm" className={input} onChange={e => setFile(e.target.files?.[0] ?? null)} /></Field><Button disabled={busy || !file}>Tải video thẩm định</Button></form> : <p className="text-sm">Chỉ mở đánh giá khi đã hoàn thành lý thuyết, quiz và tham dự buổi chuyên gia trong đợt được duyệt.</p>}
    </>}
    {row.recordings.length > 0 && <div className="grid gap-2"><h4 className="font-semibold">Video đã lưu</h4>{row.recordings.map(v => <Button key={v.id} variant="outline" className="h-auto min-h-11 whitespace-normal break-all" onClick={() => setPlay(v.id)}>Xem video #{v.id}: {v.fileName}</Button>)}{play && <QualificationVideo key={play} path={`/trainer-qualifications${base}/recordings/${play}/content`} />}</div>}
    {isExpert && ready && (['PERFORMANCE', 'TEACHING'] as const).map(part => !((part === 'PERFORMANCE' ? row.performancePassed : row.teachingPassed)) && assigned.some(a => a.scope === 'BOTH' || a.scope === part) && <Evaluation key={part} row={row} part={part} items={parse(part === 'PERFORMANCE' ? view.round.performanceChecklistJson : view.round.teachingChecklistJson)} labels={Object.fromEntries((view.performanceItems ?? []).map(i => [i.item, stepLabel(view, i.item)]))} me={me} busy={busy} send={send} base={base} />)}
    <details><summary className="min-h-11 cursor-pointer py-2 font-semibold">Lịch sử điểm danh và đánh giá ({row.evaluations.length} lần chấm)</summary><div className="grid gap-3">{view.attendance.filter(a => a.candidateId === id).map(a => <p key={a.id} className="text-sm">{date(a.markedAt)} · Buổi #{a.sessionId} · {a.present ? 'Có mặt' : 'Vắng'} · {person(view, a.markedBy)}: {a.note}</p>)}{row.evaluations.map(a => <div key={a.id} className="rounded-lg border p-3"><p className="font-semibold">{a.part === 'PERFORMANCE' ? 'Thực hiện' : 'Hướng dẫn'}: {a.passed ? 'Đạt' : 'Chưa đạt'}</p><p className="text-sm">{date(a.evaluatedAt)} · {person(view, a.evaluatedBy)} · video #{a.practicalVideoId}</p><p>{a.comment}</p><ul>{(JSON.parse(a.marksJson) as { Item: string; Passed: boolean; Note: string }[]).map(m => <li key={m.Item} className="text-sm">{a.part === 'PERFORMANCE' ? stepLabel(view, m.Item) : m.Item}: {m.Passed ? 'Đạt' : 'Chưa đạt'} — {m.Note}</li>)}</ul></div>)}</div></details>
  </article>
}
function Evaluation({ row, part, items, labels, me, busy, send, base }: { row: QualificationCandidateView; part: string; items: string[]; labels: Record<string, string>; me: number; busy: boolean; send: Send; base: string }) {
  const [video, setVideo] = useState(''), [marks, setMarks] = useState<Record<string, { passed: boolean; note: string }>>({}), [comment, setComment] = useState('')
  const [key, setKey] = useState(() => crypto.randomUUID())
  return <form data-testid={`evaluation-${part}`} className="grid gap-3 rounded-lg border p-3" onSubmit={async e => { e.preventDefault(); if (await send(base + '/evaluations', { part, practicalVideoId: Number(video), marks: items.map(item => ({ item, passed: marks[item]?.passed ?? false, note: marks[item]?.note ?? '' })), comment, submissionKey: key })) { setKey(crypto.randomUUID()); setVideo(''); setComment(''); setMarks({}) } }}><h4 className="font-semibold">Đánh giá {part === 'PERFORMANCE' ? 'thực hiện SOP' : 'năng lực hướng dẫn'}</h4><Field title="Video làm căn cứ"><select required className={input} value={video} onChange={e => setVideo(e.target.value)}><option value="">Chọn video do bạn ghi nhận</option>{row.recordings.filter(v => v.uploadedBy === me).map(v => <option key={v.id} value={v.id}>#{v.id} · {v.fileName}</option>)}</select></Field>
    {items.map(item => <fieldset className="grid gap-2 rounded-lg border p-3" key={item}><legend>{part === 'PERFORMANCE' ? labels[item] ?? 'Tiêu chí thực hiện SOP' : item}</legend><label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={marks[item]?.passed ?? false} onChange={e => setMarks({ ...marks, [item]: { passed: e.target.checked, note: marks[item]?.note ?? '' } })} />Đạt tiêu chí</label><Field title={`Nhận xét tiêu chí ${part === 'PERFORMANCE' ? labels[item] ?? 'thực hiện SOP' : item}`}><input required maxLength={500} className={input} value={marks[item]?.note ?? ''} onChange={e => setMarks({ ...marks, [item]: { passed: marks[item]?.passed ?? false, note: e.target.value } })} /></Field></fieldset>)}
    <Field title="Nhận xét kết quả"><textarea required className={input} value={comment} onChange={e => setComment(e.target.value)} /></Field><Button disabled={busy || !video}>Lưu kết quả {part === 'PERFORMANCE' ? 'thực hiện' : 'hướng dẫn'}</Button>
  </form>
}
function QualificationVideo({ path }: { path: string }) {
  const [state, setState] = useState<{ url?: string; error?: string }>({})
  useEffect(() => { let active = true, url: string | undefined; const controller = new AbortController()
    apiClient.get<Blob>(path, { responseType: 'blob', signal: controller.signal }).then(r => { if (active) { url = URL.createObjectURL(r.data); setState({ url }) } }).catch(e => { if (active) setState({ error: normalizeApiError(e).message }) })
    return () => { active = false; controller.abort(); if (url) URL.revokeObjectURL(url) }
  }, [path])
  if (state.error) return <p role="alert">{state.error}</p>
  return state.url ? <video aria-label="Video bằng chứng thẩm định" controls className="max-h-80 w-full rounded-lg bg-black" src={state.url} /> : <p role="status">Đang tải video…</p>
}
