import { useEffect, useId, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useAppSelector } from '@/app/hooks'
import { executeOperation, canCall } from '@/services/backend/operations'
import type { EvidenceDto } from '@/services/backend/contracts'
import { ApiError, normalizeApiError } from '@/services/apiError'
import { ErrorState } from './AsyncState'
const invalidImage = (issue: string) => new ApiError(issue, 400, { file: [issue] }, { code: 'VALIDATION_FAILED' })
export function EvidenceInput({ value, onChange, onBusy }: { value: unknown; onChange: (value: unknown) => void; onBusy?: (busy: boolean, key?: string) => void }) {
  const user = useAppSelector(s => s.auth.user), key = useId()
  const [file, setFile] = useState<File | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<unknown>(null), [notice, setNotice] = useState('')
  const request = useRef<AbortController | null>(null), busyCallback = useRef(onBusy), changeCallback = useRef(onChange)
  useEffect(() => { busyCallback.current = onBusy }, [onBusy])
  useEffect(() => { changeCallback.current = onChange }, [onChange])
  useEffect(() => () => { if (request.current) { request.current.abort(); request.current = null; busyCallback.current?.(false, key) } }, [key])
  function cancel() {
    request.current?.abort(); request.current = null
    setBusy(false); busyCallback.current?.(false, key); setNotice('Đã dừng chờ tải ảnh trên thiết bị. Máy chủ có thể đã nhận tệp; kiểm tra minh chứng trước khi tải lại hoặc lưu.'); setError(null)
  }
  async function upload() {
    if (request.current) return
    const controller = new AbortController(); request.current = controller
    setBusy(true); busyCallback.current?.(true, key); setError(null); setNotice('')
    try {
    if (!file || !/\.(jpg|jpeg|png|webp)$/i.test(file.name) || file.size === 0 || file.size > 5 * 1024 * 1024) throw invalidImage('Chọn ảnh JPG/PNG/WEBP không rỗng, tối đa 5 MB.')
    const bytes = new Uint8Array(await file.slice(0,12).arrayBuffer())
    const starts = (signature: number[]) => signature.every((v,i) => bytes[i] === v)
    const kind = starts([137,80,78,71,13,10,26,10]) ? 'png' : starts([255,216,255]) ? 'jpeg' : starts([82,73,70,70]) && [87,69,66,80].every((v,i) => bytes[i+8] === v) ? 'webp' : ''
    const extension = file.name.split('.').at(-1)!.toLowerCase().replace('jpg','jpeg')
    if (!kind || extension !== kind || file.type && file.type !== 'application/octet-stream' && file.type !== 'image/' + kind) throw invalidImage('Nội dung ảnh không khớp loại tệp. Chọn ảnh JPG, PNG hoặc WEBP hợp lệ.')
    if (request.current !== controller) return
    const form = new FormData(); form.append('file', file)
    const data = await executeOperation('BranchAudits.UploadEvidence', { body: form }, { signal: controller.signal }) as EvidenceDto
    if (request.current !== controller) return
    changeCallback.current(data.url); setNotice('Ảnh đã tải lên; minh chứng chỉ được gắn khi lưu kiểm định.')
  } catch (e) { if (request.current === controller) setError(normalizeApiError(e)) }
  finally { if (request.current === controller) { request.current = null; setBusy(false); busyCallback.current?.(false, key) } } }
  return <div className="space-y-2"><Input aria-label="Đường dẫn ảnh minh chứng" disabled={busy} value={String(value ?? '')} onChange={e => onChange(e.target.value || null)} placeholder="Đường dẫn minh chứng (nếu đã có)" />{canCall('BranchAudits.UploadEvidence', user?.role) && <div className="flex flex-wrap gap-2"><input aria-label="Chọn ảnh minh chứng" type="file" accept=".jpg,.jpeg,.png,.webp" disabled={busy} onChange={e => { setFile(e.target.files?.[0] ?? null); setError(null); setNotice('') }} /><Button type="button" variant="outline" disabled={!file || busy} onClick={() => void upload()}>{busy ? 'Đang tải…' : 'Tải ảnh & gắn minh chứng'}</Button>{busy && <Button type="button" variant="outline" onClick={cancel}>Hủy tải ảnh</Button>}</div>}{error !== null && <ErrorState error={error} />}{notice && <p role="status" className="field-help">{notice}</p>}{!!value && <p className="field-help">Ảnh/đường dẫn sẽ được gắn vào tiêu chí khi lưu kiểm định.</p>}</div>
}
