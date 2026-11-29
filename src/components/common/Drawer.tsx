import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Panel } from './Panel'

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/**
 * A panel that slides in from the right over the page. Escape, the close button and a click on the
 * backdrop close it; focus stays inside while it is open and goes back to where it was afterwards.
 */
export function Drawer({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  width = 'md',
}: {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  width?: 'md' | 'lg'
}) {
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Focus the first field rather than the close button, so typing can start at once.
    const first = panel.current?.querySelector<HTMLElement>('input,select,textarea') ??
      panel.current?.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        closeRef.current()
        return
      }
      if (event.key !== 'Tab' || !panel.current) return
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (items.length === 0) return
      const [head, tail] = [items[0], items[items.length - 1]]
      if (event.shiftKey && document.activeElement === head) {
        event.preventDefault()
        tail.focus()
      } else if (!event.shiftKey && document.activeElement === tail) {
        event.preventDefault()
        head.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      before?.focus?.()
    }
  }, [open])

  if (!open) return null
  return createPortal(
    <div className="app-shell drawer-root" role="presentation">
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={width === 'lg' ? 'drawer-panel drawer-lg' : 'drawer-panel'}
      >
        <header className="drawer-head">
          <div className="min-w-0">
            <p className="kicker">Chỉnh sửa</p>
            <h2 id={titleId} className="mt-1 truncate text-[19px] font-semibold tracking-[-0.015em]">{title}</h2>
            {description && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>}
          </div>
          <button type="button" className="icon-btn shrink-0" onClick={onClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="drawer-body">{children}</div>
        {footer && <footer className="drawer-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

/**
 * Where a create-or-edit form lives: on the page while creating, in a drawer while editing an
 * existing record, so editing never happens by scrolling back to the top of the page.
 */
export function EditSurface({
  editing,
  createTitle,
  editTitle,
  description,
  onClose,
  children,
}: {
  editing: boolean
  createTitle: string
  editTitle: string
  description?: string
  onClose: () => void
  children: ReactNode
}) {
  if (editing) {
    return (
      <Drawer open title={editTitle} description={description} onClose={onClose}>
        {children}
      </Drawer>
    )
  }
  return (
    <Panel title={createTitle} description={description}>
      {children}
    </Panel>
  )
}

/** Shows its children in place, or in a drawer while <c>drawer</c> is true. */
export function InlineOrDrawer({
  drawer,
  title,
  onClose,
  children,
}: {
  drawer: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return drawer ? (
    <Drawer open title={title} onClose={onClose}>
      {children}
    </Drawer>
  ) : (
    <>{children}</>
  )
}
