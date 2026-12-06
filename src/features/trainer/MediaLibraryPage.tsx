import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Images, Search } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorBox } from '@/components/common/Kit'
import { Lightbox } from '@/components/common/LessonMedia'
import { Button } from '@/components/ui/button'
import { brewforgeApi } from '@/services/brewforgeApi'
import { normalizeApiError } from '@/services/apiError'
import { cn } from '@/utils/cn'
import type { MediaLibraryDto } from '@/types/backend'

const PAGE_SIZE = 24
const KINDS = [
  { value: '', label: 'Tất cả' },
  { value: 'IMAGE', label: 'Ảnh' },
  { value: 'DOCUMENT', label: 'PDF' },
] as const

const sizeText = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)

/** Every image and PDF of every course in one place, with filters by course, kind, source page and text. */
export function MediaLibraryPage() {
  const [courseId, setCourseId] = useState('')
  const [kind, setKind] = useState<string>('')
  const [sourcePage, setSourcePage] = useState('')
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<MediaLibraryDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<number | null>(null)

  // The search waits for a pause in typing, so a request is not sent per letter.
  useEffect(() => {
    const timer = window.setTimeout(() => { setQuery(text.trim()); setPage(1) }, 350)
    return () => window.clearTimeout(timer)
  }, [text])

  useEffect(() => {
    let alive = true
    setLoading(true)
    brewforgeApi.courses
      .mediaLibrary({
        courseId: courseId ? Number(courseId) : undefined,
        kind: kind || undefined,
        sourcePage: sourcePage ? Number(sourcePage) : undefined,
        q: query || undefined,
        page,
        size: PAGE_SIZE,
      })
      .then((result) => { if (alive) { setData(result); setError(null) } })
      .catch((err) => { if (alive) setError(normalizeApiError(err).message) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [courseId, kind, sourcePage, query, page])

  const items = useMemo(() => data?.items ?? [], [data])
  const images = useMemo(() => items.filter((item) => item.kind === 'IMAGE'), [items])
  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1
  const filtered = Boolean(courseId || kind || sourcePage || query)

  const pick = (setter: (value: string) => void) => (event: React.ChangeEvent<HTMLSelectElement>) => {
    setter(event.target.value)
    setPage(1)
  }

  return (
    <>
      <PageHeader
        title="Thư viện ảnh & tài liệu"
        description="Toàn bộ ảnh và PDF đã gắn vào bài học của mọi khóa. Lọc theo khóa, loại file, trang của sách công thức Phê La hoặc gõ từ khóa; bấm ảnh để phóng to, bấm tên khóa để chỉnh trong trình soạn bài."
      />
      <ErrorBox error={error} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="stat-card"><Images className="h-5 w-5 text-[var(--latte)]" aria-hidden /><p className="stat-value">{data?.total ?? '–'}</p><p className="stat-desc">{filtered ? 'file khớp bộ lọc' : 'file trong thư viện'}</p></div>
        <div className="stat-card"><p className="stat-value">{data?.images ?? '–'}</p><p className="stat-desc">ảnh</p></div>
        <div className="stat-card"><FileText className="h-5 w-5 text-[var(--latte)]" aria-hidden /><p className="stat-value">{data?.documents ?? '–'}</p><p className="stat-desc">tài liệu PDF</p></div>
      </div>

      <section className="surface mb-6 p-5 md:p-6" aria-label="Bộ lọc">
        <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_auto]">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">Khóa học</span>
            <select className="field-ctl" value={courseId} onChange={pick(setCourseId)}>
              <option value="">Tất cả khóa ({data?.courses.reduce((n, c) => n + c.files, 0) ?? 0} file)</option>
              {data?.courses.map((course) => (
                <option key={course.courseId} value={course.courseId}>{course.courseTitle} ({course.files})</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">Trang trong PDF Phê La</span>
            <select className="field-ctl" value={sourcePage} onChange={pick(setSourcePage)} disabled={!data || data.sourcePages.length === 0}>
              <option value="">Mọi trang</option>
              {data?.sourcePages.map((n) => <option key={n} value={n}>Trang {n}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">Tìm</span>
            <span className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input className="field-ctl pl-9" value={text} onChange={(e) => setText(e.target.value)} placeholder="chú thích, tên file, bài học…" />
            </span>
          </label>
          <div className="flex items-end">
            <div className="inline-flex rounded-xl border border-border p-1" role="group" aria-label="Loại file">
              {KINDS.map((k) => (
                <button
                  key={k.value}
                  type="button"
                  aria-pressed={kind === k.value}
                  onClick={() => { setKind(k.value); setPage(1) }}
                  className={cn('rounded-lg px-3 py-1.5 text-sm font-medium transition-colors', kind === k.value ? 'bg-[var(--latte)] text-[#1c1410]' : 'text-muted-foreground hover:text-foreground')}
                >
                  {k.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        {filtered && (
          <button type="button" className="mt-3 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
            onClick={() => { setCourseId(''); setKind(''); setSourcePage(''); setText(''); setQuery(''); setPage(1) }}>
            Xóa bộ lọc
          </button>
        )}
      </section>

      {loading && !data ? (
        <p role="status" className="mb-6 inline-flex items-center gap-2.5 text-sm text-muted-foreground"><span className="spinner" />Đang tải…</p>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-input p-10 text-center text-sm text-muted-foreground">
          {filtered ? 'Không có file nào khớp bộ lọc.' : 'Chưa có ảnh hay PDF nào được gắn vào bài học.'}
        </p>
      ) : (
        <ul className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4', loading && 'opacity-60 transition-opacity')}>
          {items.map((item) => {
            const imageIndex = images.findIndex((i) => i.id === item.id)
            return (
              <li key={item.id} className="library-card">
                {item.kind === 'IMAGE' ? (
                  <button type="button" className="library-thumb" onClick={() => setOpen(imageIndex)} aria-label={`Phóng to: ${item.caption ?? item.fileName}`}>
                    <img src={item.url} alt={item.caption ?? item.fileName} loading="lazy" decoding="async" />
                  </button>
                ) : (
                  <a className="library-thumb library-doc" href={item.url} target="_blank" rel="noreferrer" aria-label={`Mở PDF: ${item.caption ?? item.fileName}`}>
                    <FileText className="h-10 w-10" aria-hidden />
                    <span>PDF · {sizeText(item.sizeBytes)}</span>
                  </a>
                )}
                <div className="library-body">
                  <p className="line-clamp-2 text-sm font-semibold leading-snug">{item.caption ?? item.fileName}</p>
                  <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{item.lessonTitle}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {item.sourcePage !== null && <button type="button" className="chip" onClick={() => { setSourcePage(String(item.sourcePage)); setPage(1) }} title="Lọc theo trang này">Trang {item.sourcePage}</button>}
                    <span className="chip chip-muted">{item.kind === 'IMAGE' ? sizeText(item.sizeBytes) : 'PDF'}</span>
                  </div>
                  <Link className="mt-2 line-clamp-1 block text-xs text-[var(--latte)] underline-offset-4 hover:underline" to={`/trainer/courses?course=${item.courseId}`}>
                    {item.courseTitle} →
                  </Link>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {data && pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-3" aria-label="Phân trang">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button>
          <span className="text-sm text-muted-foreground">Trang {page} / {pages}</span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Sau</Button>
        </nav>
      )}

      {open !== null && images.length > 0 && <Lightbox images={images} start={open} onClose={() => setOpen(null)} />}
    </>
  )
}
