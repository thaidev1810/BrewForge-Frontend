import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, FileText, ImagePlus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { brewforgeApi } from '@/services/brewforgeApi'
import { normalizeApiError } from '@/services/apiError'
import type { LessonMediaDto } from '@/types/backend'

const sizeText = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)

/** A full-screen viewer for the images of a lesson, with arrows and Escape. */
export function Lightbox({ images, start, onClose }: { images: Pick<LessonMediaDto, 'url' | 'caption' | 'fileName'>[]; start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start)
  const image = images[index]
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') setIndex((i) => (i + 1) % images.length)
      if (event.key === 'ArrowLeft') setIndex((i) => (i - 1 + images.length) % images.length)
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [images.length, onClose])

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={image.caption ?? image.fileName} onClick={onClose}>
      <button type="button" className="lightbox-close icon-btn" onClick={onClose} aria-label="Đóng"><X className="h-5 w-5" /></button>
      {images.length > 1 && (
        <>
          <button type="button" className="lightbox-nav left" aria-label="Ảnh trước" onClick={(e) => { e.stopPropagation(); setIndex((i) => (i - 1 + images.length) % images.length) }}><ChevronLeft /></button>
          <button type="button" className="lightbox-nav right" aria-label="Ảnh sau" onClick={(e) => { e.stopPropagation(); setIndex((i) => (i + 1) % images.length) }}><ChevronRight /></button>
        </>
      )}
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={image.url} alt={image.caption ?? image.fileName} />
        <figcaption>{image.caption ?? image.fileName} · {index + 1}/{images.length}</figcaption>
      </figure>
    </div>,
    document.body,
  )
}

/** The images and PDFs of a lesson, as a learner sees them. */
export function LessonMediaGallery({ media, compact = false }: { media: LessonMediaDto[] | undefined; compact?: boolean }) {
  const [open, setOpen] = useState<number | null>(null)
  const [preview, setPreview] = useState<number | null>(null)
  const list = media ?? []
  const images = list.filter((m) => m.kind === 'IMAGE')
  const documents = list.filter((m) => m.kind === 'DOCUMENT')
  if (list.length === 0) return null

  return (
    <div className="lesson-media mt-4">
      {images.length > 0 && (
        <div className={compact ? 'media-grid is-compact' : 'media-grid'}>
          {images.map((image, i) => (
            <button key={image.id} type="button" className={i === 0 && !compact ? 'media-tile is-lead' : 'media-tile'} onClick={() => setOpen(i)} aria-label={`Phóng to: ${image.caption ?? image.fileName}`}>
              <img src={image.url} alt={image.caption ?? image.fileName} loading="lazy" decoding="async" />
              {image.caption && !compact && <span className="media-cap">{image.caption}</span>}
            </button>
          ))}
        </div>
      )}
      {documents.length > 0 && (
        <ul className="mt-3 space-y-2">
          {documents.map((doc) => (
            <li key={doc.id} className="doc-card">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 shrink-0 text-[var(--latte)]" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{doc.caption ?? doc.fileName}</p>
                  <p className="text-xs text-muted-foreground">PDF · {sizeText(doc.sizeBytes)}</p>
                </div>
                {!compact && (
                  <Button size="sm" variant="ghost" onClick={() => setPreview(preview === doc.id ? null : doc.id)}>
                    {preview === doc.id ? 'Ẩn' : 'Xem tại đây'}
                  </Button>
                )}
                <Button size="sm" variant="outline" asChild><a href={doc.url} target="_blank" rel="noreferrer">Mở PDF</a></Button>
              </div>
              {preview === doc.id && <iframe title={doc.caption ?? doc.fileName} src={doc.url} className="mt-3 h-[70vh] w-full rounded-xl border border-border bg-white" />}
            </li>
          ))}
        </ul>
      )}
      {open !== null && <Lightbox images={images} start={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

/** Upload, caption, reorder and remove the images and PDFs of one lesson. Changes are saved at once. */
export function LessonMediaManager({ lessonId, media, onChange }: { lessonId: number; media: LessonMediaDto[] | undefined; onChange: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [captions, setCaptions] = useState<Record<number, string>>({})
  const list = media ?? []

  const run = useCallback(async (label: string, work: () => Promise<unknown>) => {
    setBusy(label)
    setError(null)
    try {
      await work()
      onChange()
    } catch (err) {
      setError(normalizeApiError(err).message)
    } finally {
      setBusy(null)
    }
  }, [onChange])

  const upload = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const chosen = [...files]
    void run('upload', async () => {
      let order = list.length === 0 ? 0 : Math.max(...list.map((m) => m.sortOrder)) + 1
      for (const [i, file] of chosen.entries()) {
        setBusy(`Đang tải ${i + 1}/${chosen.length}: ${file.name}`)
        const uploaded = await brewforgeApi.courses.uploadLessonMedia(file)
        await brewforgeApi.courses.attachLessonMedia(lessonId, { url: uploaded.url, fileName: uploaded.fileName, caption: file.name.replace(/\.[^.]+$/, ''), sortOrder: order++ })
      }
    })
    if (input.current) input.current.value = ''
  }

  const move = (item: LessonMediaDto, delta: number) => {
    const sorted = [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
    const i = sorted.findIndex((m) => m.id === item.id)
    const other = sorted[i + delta]
    if (!other) return
    void run('move', async () => {
      await brewforgeApi.courses.editLessonMedia(item.id, { caption: item.caption, sortOrder: other.sortOrder === item.sortOrder ? other.sortOrder + delta : other.sortOrder })
      await brewforgeApi.courses.editLessonMedia(other.id, { caption: other.caption, sortOrder: item.sortOrder })
    })
  }

  return (
    <div className="media-manager mt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold">Ảnh & tài liệu ({list.length})</p>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf" multiple className="sr-only" id={`media-${lessonId}`} onChange={(e) => upload(e.target.files)} />
        <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => input.current?.click()}>
          <ImagePlus /> Tải ảnh / PDF lên
        </Button>
      </div>
      {busy && busy !== 'move' && <p role="status" className="mt-2 text-xs text-muted-foreground">{busy === 'upload' ? 'Đang tải lên…' : busy}</p>}
      {error && <p role="alert" className="note note-error mt-2 text-xs">{error}</p>}
      {list.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {list.map((item, i) => (
            <li key={item.id} className="media-row">
              {item.kind === 'IMAGE' ? <img src={item.url} alt="" loading="lazy" /> : <span className="media-row-doc"><FileText className="h-4 w-4" aria-hidden /></span>}
              <input
                className="media-caption"
                aria-label={`Chú thích cho ${item.fileName}`}
                value={captions[item.id] ?? item.caption ?? ''}
                placeholder={item.fileName}
                onChange={(e) => setCaptions((c) => ({ ...c, [item.id]: e.target.value }))}
                onBlur={() => {
                  const next = captions[item.id]
                  if (next !== undefined && next !== (item.caption ?? '')) void run('caption', () => brewforgeApi.courses.editLessonMedia(item.id, { caption: next, sortOrder: item.sortOrder }))
                }}
              />
              <button type="button" className="media-icon" disabled={i === 0 || busy !== null} onClick={() => move(item, -1)} aria-label="Đưa lên"><ArrowUp className="h-3.5 w-3.5" /></button>
              <button type="button" className="media-icon" disabled={i === list.length - 1 || busy !== null} onClick={() => move(item, 1)} aria-label="Đưa xuống"><ArrowDown className="h-3.5 w-3.5" /></button>
              <button type="button" className="media-icon is-danger" disabled={busy !== null} onClick={() => void run('remove', () => brewforgeApi.courses.detachLessonMedia(item.id))} aria-label={`Gỡ ${item.fileName}`}><Trash2 className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
