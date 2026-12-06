import { useState } from 'react'

/** Only direct video URLs play inline. Provider pages remain explicit links. */
export function LessonVideo({ url }: { url: string }) {
  const [failed, setFailed] = useState(false)
  let direct: boolean
  try { const parsed = new URL(url); if (!['http:', 'https:'].includes(parsed.protocol)) return null; direct = /\.(mp4|webm|mov)$/i.test(parsed.pathname) } catch { return null }
  return <section className="lesson-video" aria-label="Video bài học">
    {direct && <video key={url} controls preload="none" playsInline src={url} onError={() => setFailed(true)} aria-label="Video bài học" style={{ width: '100%', maxHeight: 480 }}>Trình duyệt không phát được video này.</video>}
    {failed && <p role="alert">Không phát được video. Kiểm tra đường dẫn hoặc quyền truy cập; có thể mở video để thử lại.</p>}
    {!direct && <p className="field-help">Đường dẫn này mở trên trang của nhà cung cấp video.</p>}
    <a className="text-link" href={url} target="_blank" rel="noreferrer">Mở video bài học</a>
    <p className="field-help">Xem video không tự đánh dấu hoàn thành bài. Phụ đề phụ thuộc nguồn video; có thể đọc nội dung bài học bên cạnh.</p>
  </section>
}
