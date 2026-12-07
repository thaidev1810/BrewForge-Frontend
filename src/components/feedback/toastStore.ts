/** A tiny toast queue that any module can push to (pages, services, the API client), without a React context. */
export type ToastTone = 'success' | 'info' | 'warning' | 'error'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastItem {
  id: number
  tone: ToastTone
  title: string
  description?: string
  action?: ToastAction
  /** ms before it closes itself; 0 keeps it until dismissed. Errors stay by default (Playbook §5). */
  duration: number
}

type Listener = (items: ToastItem[]) => void
const MAX_VISIBLE = 3
let items: ToastItem[] = []
let nextId = 1
const listeners = new Set<Listener>()

const emit = () => listeners.forEach((listener) => listener(items))

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener)
  listener(items)
  return () => listeners.delete(listener)
}

export function dismissToast(id: number) {
  items = items.filter((item) => item.id !== id)
  emit()
}

export function toast(input: Omit<ToastItem, 'id' | 'duration' | 'tone'> & { tone?: ToastTone; duration?: number }): number {
  const tone = input.tone ?? 'success'
  // The same message twice in a row refreshes the visible toast instead of stacking a copy.
  const twin = items.find((item) => item.title === input.title && item.tone === tone)
  if (twin) dismissToast(twin.id)
  const id = nextId++
  const item: ToastItem = { ...input, id, tone, duration: input.duration ?? (tone === 'error' ? 0 : 5000) }
  items = [...items, item].slice(-MAX_VISIBLE)
  emit()
  return id
}

toast.success = (title: string, description?: string) => toast({ tone: 'success', title, description })
toast.info = (title: string, description?: string) => toast({ tone: 'info', title, description })
toast.warning = (title: string, description?: string) => toast({ tone: 'warning', title, description })
toast.error = (title: string, description?: string, action?: ToastAction) => toast({ tone: 'error', title, description, action })
