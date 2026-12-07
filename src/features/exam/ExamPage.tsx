import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Clock, Expand, Lock, ShieldAlert, Wifi, WifiOff } from 'lucide-react'
import { useAppSelector } from '@/app/hooks'
import { Button } from '@/components/ui/button'
import { ErrorBox } from '@/components/common/Kit'
import { roleConfig } from '@/constants/roles'
import { brewforgeApi } from '@/services/brewforgeApi'
import { normalizeApiError } from '@/services/apiError'
import { cn } from '@/utils/cn'
import { moduleLabel } from '@/features/trainee/learnerFormat'
import { ScoreRing } from '@/features/trainee/learnerUi'
import type { ExamSessionDto } from '@/types/backend'

type Answers = Record<number, string | null>

const VIOLATION_TEXT: Record<string, string> = {
  TAB_HIDDEN: 'Rời khỏi tab thi',
  WINDOW_BLUR: 'Chuyển sang cửa sổ khác',
  FULLSCREEN_EXIT: 'Thoát chế độ toàn màn hình',
  COPY: 'Sao chép nội dung',
  CUT: 'Cắt nội dung',
  PASTE: 'Dán nội dung',
  CONTEXT_MENU: 'Mở menu chuột phải',
  DEVTOOLS: 'Mở công cụ nhà phát triển',
  PRINT_SCREEN: 'Chụp màn hình',
  RELOAD: 'Tải lại trang thi',
  MULTIPLE_SCREENS: 'Đang dùng nhiều màn hình',
}

const RULES = [
  'Bài thi chạy ở chế độ toàn màn hình. Thoát toàn màn hình, chuyển tab hoặc cửa sổ đều bị ghi là vi phạm.',
  'Không sao chép, dán, chuột phải, mở công cụ nhà phát triển hay chụp màn hình.',
  'Tải lại trang cũng bị tính là vi phạm. Bài làm được lưu liên tục nên không mất câu trả lời.',
  'Đồng hồ do máy chủ giữ: hết giờ, bài làm đã lưu được nộp tự động.',
]

function formatClock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function toAnswers(session: ExamSessionDto): Answers {
  return Object.fromEntries(session.answers.map((a) => [a.questionId, a.selectedOption]))
}

/**
 * The exam room: a quiz in lockdown mode in the manner of Safe Exam Browser. The page asks for full
 * screen, reports leaving it, switching away, copying and the like to the server, saves every answer
 * as it is chosen, and keeps the server's deadline. The server counts the violations and ends the
 * exam at the limit.
 */
export function ExamPage() {
  const { enrollmentId } = useParams()
  const role = useAppSelector((state) => state.auth.user?.role)
  const backTo = role === 'TRAINER' ? `${roleConfig.TRAINER.prefix}/my-learning` : `/trainee/quiz/${enrollmentId}`

  const [session, setSession] = useState<ExamSessionDto | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [current, setCurrent] = useState(0)
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [fullscreen, setFullscreen] = useState(() => Boolean(document.fullscreenElement))
  const [online, setOnline] = useState(() => navigator.onLine)
  const [flash, setFlash] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [offset, setOffset] = useState(0) // server time minus this browser's time
  const saveTimer = useRef<number | undefined>(undefined)
  const sessionRef = useRef<ExamSessionDto | null>(null)
  const answersRef = useRef<Answers>({})
  useEffect(() => {
    sessionRef.current = session
    answersRef.current = answers
  }, [session, answers])
  const lastReport = useRef<Record<string, number>>({})

  const active = session?.status === 'ACTIVE'
  const questions = useMemo(() => session?.quiz?.questions ?? [], [session])
  const question = questions[current]
  const answered = questions.filter((q) => answers[q.id] != null).length
  const remaining = session ? new Date(session.expiresAt).getTime() - (now + offset) : 0

  const accept = useCallback((next: ExamSessionDto, keepAnswers = false) => {
    sessionRef.current = next.quiz === null && sessionRef.current?.quiz ? { ...next, quiz: sessionRef.current.quiz } : next
    setOffset(new Date(next.serverNow).getTime() - Date.now())
    setSession((prev) => (next.quiz === null && prev?.quiz && next.status === 'ACTIVE' ? { ...next, quiz: prev.quiz } : next))
    if (!keepAnswers) setAnswers(toAnswers(next))
    if (next.status !== 'ACTIVE' && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
  }, [])

  const report = useCallback(async (type: string, detail?: string) => {
    const s = sessionRef.current
    if (!s || s.status !== 'ACTIVE') return
    // One report per kind every 3 seconds: a blur and a hidden tab often fire together.
    const last = lastReport.current[type] ?? 0
    if (Date.now() - last < 3000) return
    lastReport.current[type] = Date.now()
    if (VIOLATION_TEXT[type]) setFlash(VIOLATION_TEXT[type])
    try {
      accept(await brewforgeApi.exams.event(s.id, type, detail), true)
    } catch (err) {
      setError(normalizeApiError(err).message)
    }
  }, [accept])

  const persist = useCallback(async (next: Answers) => {
    const s = sessionRef.current
    if (!s || s.status !== 'ACTIVE') return
    try {
      const list = Object.entries(next).map(([id, opt]) => ({ questionId: Number(id), selectedOption: opt }))
      accept(await brewforgeApi.exams.saveAnswers(s.id, list), true)
    } catch (err) {
      setError(normalizeApiError(err).message)
    }
  }, [accept])

  const choose = (questionId: number, option: string) => {
    const next = { ...answersRef.current, [questionId]: option }
    answersRef.current = next
    setAnswers(next)
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => void persist(next), 400)
  }

  const submit = useCallback(async () => {
    const s = sessionRef.current
    if (!s || s.status !== 'ACTIVE') return
    setSubmitting(true)
    window.clearTimeout(saveTimer.current)
    try {
      const list = Object.entries(answersRef.current).map(([id, opt]) => ({ questionId: Number(id), selectedOption: opt }))
      accept(await brewforgeApi.exams.submit(s.id, list), true)
    } catch (err) {
      setError(normalizeApiError(err).message)
    } finally {
      setSubmitting(false)
    }
  }, [accept])

  const enterFullscreen = async () => {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      // The page only listens for changes once the exam is open; read the state here as well.
      setFullscreen(Boolean(document.fullscreenElement))
    } catch {
      setError('Trình duyệt không cho bật toàn màn hình. Hãy cho phép rồi thử lại.')
    }
  }

  const start = async () => {
    if (!enrollmentId) return
    setStarting(true)
    setError(null)
    try {
      await enterFullscreen()
      const multi = (window.screen as Screen & { isExtended?: boolean }).isExtended === true
      const s = await brewforgeApi.exams.start(Number(enrollmentId), `${navigator.userAgent.slice(0, 150)}${multi ? ' · multi-screen' : ''}`)
      accept(s)
      if (multi && s.status === 'ACTIVE') void report('MULTIPLE_SCREENS', 'screen.isExtended')
    } catch (err) {
      setError(normalizeApiError(err).message)
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    } finally {
      setStarting(false)
    }
  }

  // Clock.
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [active])

  // Hand in at the deadline.
  useEffect(() => {
    if (active && remaining <= 0 && !submitting) void submit()
  }, [active, remaining, submitting, submit])

  // Heartbeat, so the supervisor sees the learner online and the server's clock stays in step.
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => void report('HEARTBEAT'), 15000)
    return () => window.clearInterval(timer)
  }, [active, report])

  // What the exam browser watches.
  useEffect(() => {
    if (!active) return
    const onVisibility = () => void report(document.hidden ? 'TAB_HIDDEN' : 'TAB_VISIBLE')
    const onBlur = () => { if (!document.hidden) void report('WINDOW_BLUR') }
    const onFocus = () => void report('FOCUS')
    const onFullscreen = () => {
      const on = Boolean(document.fullscreenElement)
      setFullscreen(on)
      void report(on ? 'FULLSCREEN_ENTER' : 'FULLSCREEN_EXIT')
    }
    const block = (type: string) => (event: Event) => {
      event.preventDefault()
      void report(type)
    }
    const onCopy = block('COPY')
    const onCut = block('CUT')
    const onPaste = block('PASTE')
    const onContext = block('CONTEXT_MENU')
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      const devtools = key === 'f12' || ((event.ctrlKey || event.metaKey) && event.shiftKey && ['i', 'j', 'c'].includes(key)) || ((event.ctrlKey || event.metaKey) && key === 'u')
      if (devtools) { event.preventDefault(); void report('DEVTOOLS', event.key) }
      if (key === 'printscreen') { event.preventDefault(); void report('PRINT_SCREEN') }
      if ((event.ctrlKey || event.metaKey) && ['p', 's'].includes(key)) event.preventDefault()
      if (key === 'f5' || ((event.ctrlKey || event.metaKey) && key === 'r')) event.preventDefault()
    }
    const onBeforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault() }
    const onOffline = () => { setOnline(false); void report('NETWORK_OFFLINE') }
    const onOnline = () => { setOnline(true); void report('NETWORK_ONLINE') }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', onBlur)
    window.addEventListener('focus', onFocus)
    document.addEventListener('fullscreenchange', onFullscreen)
    document.addEventListener('copy', onCopy)
    document.addEventListener('cut', onCut)
    document.addEventListener('paste', onPaste)
    document.addEventListener('contextmenu', onContext)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('beforeunload', onBeforeUnload)
    window.addEventListener('offline', onOffline)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('fullscreenchange', onFullscreen)
      document.removeEventListener('copy', onCopy)
      document.removeEventListener('cut', onCut)
      document.removeEventListener('paste', onPaste)
      document.removeEventListener('contextmenu', onContext)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('beforeunload', onBeforeUnload)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('online', onOnline)
    }
  }, [active, report])

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 4000)
    return () => window.clearTimeout(timer)
  }, [flash])

  useEffect(() => () => window.clearTimeout(saveTimer.current), [])

  // ---------------------------------------------------------------- before the exam
  if (!session) {
    return (
      <div className="exam-gate">
        <div className="exam-gate-card">
          <Link to={backTo} className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Quay lại
          </Link>
          <div className="flex items-center gap-3">
            <span className="exam-lock"><Lock className="h-5 w-5" aria-hidden /></span>
            <div>
              <p className="kicker">Phòng thi trực tiếp · chế độ khóa</p>
              <h1 className="display-serif text-[30px] font-semibold leading-tight">Trước khi vào thi</h1>
            </div>
          </div>
          <ol className="exam-rules">
            {RULES.map((rule, i) => (
              <li key={rule}><span>{i + 1}</span>{rule}</li>
            ))}
            <li><span>!</span>Vi phạm 3 lần, bài thi dừng ngay và phần đã làm được nộp.</li>
          </ol>
          <ErrorBox error={error} />
          <label className="mt-2 flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--latte)]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            Tôi đã đọc quy chế và đồng ý để hệ thống ghi lại các hành vi trên trong lúc thi.
          </label>
          <Button className="mt-6 w-full" size="default" variant="accent" disabled={!agreed || starting} onClick={() => void start()}>
            <Expand /> {starting ? 'Đang mở phòng thi…' : 'Bật toàn màn hình và bắt đầu'}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">Nếu bạn đang có bài thi dở, bấm nút này để quay lại bài đó (tính là một lần tải lại).</p>
        </div>
      </div>
    )
  }

  // ---------------------------------------------------------------- after the exam
  if (!active) {
    const result = session.result
    const title = session.status === 'TERMINATED' ? 'Bài thi đã bị dừng' : session.status === 'EXPIRED' ? 'Hết giờ làm bài' : 'Đã nộp bài'
    return (
      <div className="exam-gate">
        <div className="exam-gate-card text-center">
          {result ? (
<div className="flex justify-center">
            <ScoreRing value={result.score} size={150} stroke={10} tone={result.passed ? 'success' : 'error'}>
              <span className="text-[42px] font-bold tabular-nums">{result.score}</span>
              <span className="block text-xs text-muted-foreground">/ 100</span>
            </ScoreRing>
            </div>
          ) : (
            <ShieldAlert className="mx-auto h-14 w-14 text-[var(--coral)]" aria-hidden />
          )}
          <h1 className="display-serif mt-5 text-[30px] font-semibold">{title}</h1>
          {result && (
            <p className={cn('mt-2 text-lg font-semibold', result.passed ? 'text-[var(--mint)]' : 'text-[var(--coral)]')}>
              {result.passed ? 'Đạt' : 'Chưa đạt'} · điểm chuẩn {result.passScore}% · lần thi {result.attemptNo}
            </p>
          )}
          {result && !result.passed && result.perModule.some((m) => m.correct < m.total) && (
            <div className="mx-auto mt-4 max-w-md rounded-xl border border-amber-500/40 bg-amber-950/35 p-3.5 text-left text-xs text-[var(--butter)]">
              <p className="font-semibold">
                Các học phần bạn làm sai đã được đặt lại trạng thái để ôn tập:
              </p>
              <ul className="mt-1.5 space-y-0.5 text-foreground/90">
                {result.perModule
                  .filter((m) => m.correct < m.total)
                  .map((m) => (
                    <li key={m.moduleType}>
                      • {m.moduleType} ({m.correct}/{m.total} câu đúng)
                    </li>
                  ))}
              </ul>
              <p className="mt-2 text-muted-foreground">
                Hãy quay về trang học, xem lại và đánh dấu hoàn thành các học phần trên để mở khóa lượt thi tiếp theo.
              </p>
            </div>
          )}
          {session.note && <p className="note note-warning mx-auto mt-4 max-w-md text-left">{session.note}</p>}
          <p className="mt-4 text-sm text-muted-foreground">Vi phạm ghi nhận: {session.violationCount}/{session.maxViolations}</p>
          {session.events.filter((e) => e.violation).length > 0 && (
            <ul className="mx-auto mt-3 max-w-md space-y-1 text-left text-xs text-muted-foreground">
              {session.events.filter((e) => e.violation).map((e) => (
                <li key={`${e.type}-${e.at}`}>{new Date(e.at).toLocaleTimeString('vi-VN')} · {VIOLATION_TEXT[e.type] ?? e.type}</li>
              ))}
            </ul>
          )}
          <Button asChild className="mt-7"><Link to={backTo}>Về trang học</Link></Button>
        </div>
      </div>
    )
  }

  // ---------------------------------------------------------------- the exam
  const urgent = remaining < 60_000
  // Portalled to <body>: the page wrapper is animated with a transform, which would pin a fixed
  // element to it instead of to the screen.
  return createPortal(
    <div className="app-shell exam-room" onDragStart={(e) => e.preventDefault()}>
      <header className="exam-bar">
        <div className="flex min-w-0 items-center gap-3">
          <span className="exam-lock is-small"><Lock className="h-4 w-4" aria-hidden /></span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{session.quiz?.title}</p>
            <p className="text-xs text-muted-foreground">Đã trả lời {answered}/{questions.length}</p>
          </div>
        </div>
        <div className={cn('exam-clock', urgent && 'is-urgent')} role="timer" aria-live={urgent ? 'assertive' : 'off'}>
          <Clock className="h-4 w-4" aria-hidden /> {formatClock(remaining)}
        </div>
        <div className="flex items-center gap-3">
          <span className={cn('exam-strikes', session.violationCount > 0 && 'has-strikes')} aria-label={`Vi phạm ${session.violationCount} trên ${session.maxViolations}`}>
            {Array.from({ length: session.maxViolations }, (_, i) => (
              <i key={i} className={i < session.violationCount ? 'on' : ''} />
            ))}
          </span>
          {online ? <Wifi className="h-4 w-4 text-[var(--mint)]" aria-label="Đang kết nối" /> : <WifiOff className="h-4 w-4 text-[var(--coral)]" aria-label="Mất kết nối" />}
          <Button size="sm" variant="accent" disabled={submitting} onClick={() => { if (window.confirm('Nộp bài ngay? Bạn không thể sửa sau khi nộp.')) void submit() }}>
            {submitting ? 'Đang nộp…' : 'Nộp bài'}
          </Button>
        </div>
      </header>

      {flash && (
        <div className="exam-flash" role="alert">
          <AlertTriangle className="h-4 w-4" aria-hidden /> Vi phạm: {flash}. Còn {Math.max(0, session.maxViolations - session.violationCount)} lần trước khi bài thi bị dừng.
        </div>
      )}
      <ErrorBox error={error} />

      {question && (
        <div className="exam-body">
          <section className="quiz-stage p-6 md:p-10" aria-labelledby={`eq-${question.id}`}>
            <p className="kicker">Câu {current + 1} / {questions.length} · {moduleLabel(question.moduleType)}</p>
            <h2 id={`eq-${question.id}`} className="quiz-q mt-3">{question.questionText}</h2>
            <fieldset className="mt-8 space-y-3">
              <legend className="sr-only">Chọn một đáp án</legend>
              {question.options.map((opt) => (
                <label key={opt.key} className="opt">
                  <input type="radio" name={`eq-${question.id}`} value={opt.key} checked={answers[question.id] === opt.key} onChange={() => choose(question.id, opt.key)} />
                  <span className="opt-key" aria-hidden>{opt.key}</span>
                  <span>{opt.text}</span>
                </label>
              ))}
            </fieldset>
            <div className="mt-10 flex items-center justify-between">
              <Button variant="ghost" disabled={current === 0} onClick={() => setCurrent(current - 1)}><ArrowLeft /> Câu trước</Button>
              <Button disabled={current >= questions.length - 1} onClick={() => setCurrent(current + 1)}>Câu tiếp <ArrowRight /></Button>
            </div>
          </section>
          <aside className="quiz-stage h-fit p-5" aria-label="Danh sách câu hỏi">
            <p className="text-sm font-semibold">Danh sách câu</p>
            <div className="qnav mt-4">
              {questions.map((q, i) => (
                <button key={q.id} type="button" className={cn(answers[q.id] != null && 'is-answered')} aria-current={i === current} onClick={() => setCurrent(i)} aria-label={`Câu ${i + 1}`}>
                  {i + 1}
                </button>
              ))}
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5 text-[var(--mint)]" aria-hidden /> Câu trả lời được lưu lên máy chủ ngay khi chọn.</p>
          </aside>
        </div>
      )}

      {!fullscreen && (
        <div className="exam-veil" role="alertdialog" aria-modal="true" aria-labelledby="veil-title">
          <div className="exam-gate-card text-center">
            <ShieldAlert className="mx-auto h-12 w-12 text-[var(--butter)]" aria-hidden />
            <h2 id="veil-title" className="display-serif mt-4 text-2xl font-semibold">Bạn đã thoát toàn màn hình</h2>
            <p className="mt-2 text-sm text-muted-foreground">Đồng hồ vẫn chạy. Quay lại toàn màn hình để tiếp tục làm bài.</p>
            <Button className="mt-6" variant="accent" onClick={() => void enterFullscreen()}><Expand /> Quay lại toàn màn hình</Button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}
