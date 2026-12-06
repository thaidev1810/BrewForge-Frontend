import { Fragment, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Counts up from 0 to a number the first time it is shown. Text values are shown as they are. */
export function CountUp({ value, duration = 1100 }: { value: string | number; duration?: number }) {
  const target = typeof value === 'number' ? value : Number(String(value).replace(/[^\d.-]/g, ''))
  const suffix = typeof value === 'string' ? String(value).replace(/^[\d.,\s-]+/, '') : ''
  const animatable = Number.isFinite(target) && (typeof value === 'number' || /^[\d.,\s-]+[%A-Za-zđ ]*$/.test(String(value)))
  const [shown, setShown] = useState(() => (animatable && !reduceMotion() ? 0 : target))

  useEffect(() => {
    if (!animatable || reduceMotion()) return
    let frame = 0
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 4)
      setShown(target * eased)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, duration, animatable])

  if (!animatable) return <>{value}</>
  const decimals = Number.isInteger(target) ? 0 : 1
  return <>{shown.toLocaleString('vi-VN', { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}{suffix}</>
}

/** A live HH:MM:SS clock. */
export function LiveClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    <span className="hero-clock" aria-label={`Bây giờ là ${now.toLocaleTimeString('vi-VN')}`}>
      {pad(now.getHours())}<span className="blink">:</span>{pad(now.getMinutes())}
      <small>{pad(now.getSeconds())}</small>
    </span>
  )
}

/** Splits a line into words that rise in one after another. */
export function RevealWords({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <>
      {text.split(' ').map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          <span className="reveal-word" style={{ animationDelay: `${delay + i * 70}ms` }}>
            <span>{word}</span>
          </span>{' '}
        </Fragment>
      ))}
    </>
  )
}

/** Tracks the pointer over its children so cards can light up where the pointer is (CSS --mx, --my). */
export function Spotlight({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const card = (event.target as HTMLElement).closest<HTMLElement>('[data-spot]')
    if (!card) return
    const box = card.getBoundingClientRect()
    card.style.setProperty('--mx', `${event.clientX - box.left}px`)
    card.style.setProperty('--my', `${event.clientY - box.top}px`)
  }
  return (
    <div ref={ref} className={className} onPointerMove={onMove}>
      {children}
    </div>
  )
}

/** An endless horizontal ticker. The content is repeated so the loop has no seam. */
export function Marquee({ items }: { items: ReactNode[] }) {
  if (items.length === 0) return null
  const row = (hidden: boolean) => (
    <div className="marquee-row" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <span key={i} className="marquee-item">{item}<span className="marquee-dot" aria-hidden>✺</span></span>
      ))}
    </div>
  )
  return (
    <div className="marquee" role="marquee" aria-label="Chỉ số nổi bật">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  )
}
