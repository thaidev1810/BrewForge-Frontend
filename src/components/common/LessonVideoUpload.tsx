import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { LessonVideo } from './LessonVideo'
import { cloudinaryTestConfig, uploadTestLessonVideo } from '@/services/cloudinaryTestUpload'

export function LessonVideoUpload({ currentUrl, onChange, onBusy }: { currentUrl: string; onChange: (url: string) => void; onBusy: (busy: boolean) => void }) {
  const [file, setFile] = useState<File | null>(null), [busy, setBusy] = useState(false), [progress, setProgress] = useState(0), [url, setUrl] = useState(''), [error, setError] = useState('')
  const controller = useRef<AbortController | null>(null), mounted = useRef(true), busyCallback = useRef(onBusy)
  useEffect(() => { busyCallback.current = onBusy })
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; controller.current?.abort(); busyCallback.current(false) } }, [])
  if (!cloudinaryTestConfig.enabled) return null
  const configured = !!cloudinaryTestConfig.cloudName && !!cloudinaryTestConfig.preset
  async function upload() {
    if (controller.current || !file) return
    const pending = new AbortController(); controller.current = pending
    setBusy(true); onBusy(true); setError(''); setProgress(0)
    try {
      const saved = await uploadTestLessonVideo(file, pending.signal, setProgress)
      if (mounted.current) { setUrl(saved); onChange(saved) }
    } catch (error) { if (mounted.current) setError(error instanceof Error ? error.message : 'Không tải được video.') }
    finally { controller.current = null; if (mounted.current) { setBusy(false); busyCallback.current(false) } }
  }
  return <section className="space-y-3 mt-3" aria-label="Tải video bài giảng thử nghiệm">
    <p className="field-help">Chỉ dùng video tổng hợp được phép công khai. Ai có đường dẫn có thể xem; đây là tải lên thử nghiệm, không phải kho nội dung riêng tư. Hủy gửi không bảo đảm tệp chưa đến Cloudinary.</p>
    {!configured ? <p role="status">Chưa cấu hình tải video thử nghiệm.</p> : <>
      <label htmlFor="lesson-video-file">Video MP4, MOV hoặc WEBM; tối đa 20 MB</label>
      <input id="lesson-video-file" type="file" accept=".mp4,.mov,.webm" disabled={busy} onChange={e => { setFile(e.target.files?.[0] ?? null); setError('') }} />
      <div className="flex flex-wrap gap-2"><Button type="button" disabled={!file || busy} onClick={() => void upload()}>Tải video lên</Button>{busy && <Button type="button" variant="outline" onClick={() => controller.current?.abort()}>Hủy tải video</Button>}</div>
      {busy && <div role="status"><progress value={progress} max={100} aria-label="Tiến độ tải video" /> {progress}% · Đang tải video…</div>}
      {error && <p role="alert" className="field-error">{error}</p>}
      {url && url === currentUrl && <><p role="status">Video đã tải lên, bài học chưa được lưu. Bấm Lưu thông tin để gắn video vào bài học. Bỏ thay đổi không xóa tệp trên Cloudinary.</p><LessonVideo key={url} url={url} /></>}
    </>}
  </section>
}
