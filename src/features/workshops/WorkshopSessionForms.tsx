import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ErrorState, LoadingState } from '@/components/common/AsyncState'
import { useReadQuery, rowsOf } from '@/services/backend/operations'
import type { AssignmentDto, PagedResult } from '@/services/backend/contracts'
import type { Workshop } from './workshopApi'

type Send = (path: string, body: unknown, method?: 'post' | 'put') => Promise<boolean>
const input = 'min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring'

// Mount with the session ID as key: a draft must never follow the user to another session.
export function WorkshopRosterForm({ workshop, send, busy }: { workshop: Workshop; send: Send; busy: boolean }) {
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<number[]>([])
  const query = useReadQuery({ operation: 'Assignments.List', query: { courseId: workshop.session.courseId, branchId: workshop.session.branchId, page, size: 20 } })
  const data = query.currentData as PagedResult<AssignmentDto> | undefined
  const existing = new Set(workshop.participants.map(p => p.participant.enrollmentId))
  const pending = selected.filter(id => !existing.has(id))
  return <form aria-label="Chọn học viên workshop" className="mb-4 grid gap-3" onSubmit={async event => {
    event.preventDefault()
    if (pending.length && !query.isFetching && !query.error && await send('/' + workshop.session.id + '/participants', { enrollmentIds: pending })) setSelected([])
  }}>
    <fieldset className="grid max-h-80 gap-2 overflow-auto" disabled={busy || query.isFetching || !!query.error}>
      <legend className="font-semibold">Chọn nhiều học viên (giữ lựa chọn khi chuyển trang)</legend>
      {data?.items.map(person => {
        const added = existing.has(person.enrollmentId)
        const current = ['ASSIGNED', 'IN_PROGRESS', 'ELIGIBLE'].includes(person.enrollmentState)
        return <label className="flex min-h-11 items-center gap-3" key={person.enrollmentId}>
          <input type="checkbox" checked={added || selected.includes(person.enrollmentId)} disabled={added || !current} onChange={event => setSelected(previous => event.target.checked ? [...previous, person.enrollmentId] : previous.filter(id => id !== person.enrollmentId))} />
          {person.fullName ?? 'Học viên'} • lượt {person.enrollmentId}{added ? ' • Đã có trong buổi' : !current ? ' • Lượt học đã hoàn tất, đóng hoặc khóa' : ''}
        </label>
      })}
    </fieldset>
    {query.isFetching && <LoadingState label="Đang tải danh sách học viên…" />}
    {query.error && <ErrorState error={query.error} retry={() => void query.refetch()} />}
    {data && !data.items.length && <p>Không có lượt học trong trang này. Giao khóa cho học viên trước khi thêm vào workshop.</p>}
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" variant="outline" disabled={page === 1 || query.isFetching || busy} onClick={() => setPage(p => p - 1)}>Trang trước</Button>
      <span>Trang {page} • {data?.total ?? '…'} lượt học</span>
      <Button type="button" variant="outline" disabled={!data || page * 20 >= data.total || query.isFetching || busy} onClick={() => setPage(p => p + 1)}>Trang sau</Button>
    </div>
    <p role="status">Đã chọn {pending.length} học viên</p>
    <Button disabled={!pending.length || busy || query.isFetching || !!query.error}>Thêm học viên đã chọn</Button>
  </form>
}

export function WorkshopUsageForm({ sessionId, send, busy }: { sessionId: number; send: Send; busy: boolean }) {
  const [form, setForm] = useState({ ingredientId: '', quantity: '', reason: '' })
  const ingredients = useReadQuery({ operation: 'Ingredients.List', query: { size: 100 } })
  return <form className="mt-5 grid gap-3" onSubmit={async event => {
    event.preventDefault()
    if (await send('/' + sessionId + '/usage', { ingredientId: Number(form.ingredientId), quantity: Number(form.quantity), reason: form.reason }, 'put')) setForm({ ingredientId: '', quantity: '', reason: '' })
  }}>
    <h3 className="font-semibold">Xác nhận tổng nguyên liệu thực dùng (không tính doanh số)</h3>
    <label className="grid gap-1 text-sm font-medium">Nguyên liệu thực dùng<select aria-label="Nguyên liệu thực dùng" required className={input} value={form.ingredientId} onChange={event => setForm({ ...form, ingredientId: event.target.value })}>
      <option value="">Chọn nguyên liệu</option>{rowsOf(ingredients.currentData).map(i => <option key={String(i.id)} value={String(i.id)}>{String(i.name)} ({String(i.unit)})</option>)}
    </select></label>
    <label className="grid gap-1 text-sm font-medium">Tổng lượng thực dùng theo đơn vị cơ sở<input required type="number" min="0" step="0.001" className={input} value={form.quantity} onChange={event => setForm({ ...form, quantity: event.target.value })} /></label>
    <label className="grid gap-1 text-sm font-medium">Lý do ghi / chỉnh tổng<input required className={input} value={form.reason} onChange={event => setForm({ ...form, reason: event.target.value })} /></label>
    {ingredients.error && <ErrorState error={ingredients.error} retry={() => void ingredients.refetch()} />}
    <Button disabled={busy || ingredients.isFetching || !!ingredients.error}>Lưu tổng thực dùng</Button>
  </form>
}
