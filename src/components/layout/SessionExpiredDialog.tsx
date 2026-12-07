import { useEffect, useRef, useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { useLang } from '@/i18n/LanguageContext'
import { login, logout } from '@/features/auth/authSlice'
import { toast } from '@/components/feedback/toastStore'

/**
 * A blocking dialog, one of the three cases that earn a modal (Playbook §5): the session ended while working.
 * The page underneath stays mounted, so drafts and form input survive; signing in again closes the dialog in place.
 */
export function SessionExpiredDialog() {
  const { user, expired, loading, error } = useAppSelector((state) => state.auth)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { t } = useLang()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [password, setPassword] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (expired && !dialog.open) dialog.showModal()
    if (!expired && dialog.open) dialog.close()
  }, [expired])

  if (!user) return null
  const identity = user.username ?? user.email

  return (
    <dialog
      ref={dialogRef}
      className="bf-dialog"
      aria-labelledby="session-title"
      aria-describedby="session-desc"
      // Escape must not dismiss it: the page behind cannot work without a session.
      onCancel={(e) => e.preventDefault()}
    >
      <form
        method="dialog"
        className="bf-dialog-body"
        onSubmit={async (e) => {
          e.preventDefault()
          const result = await dispatch(login(user.username ? { username: user.username, password } : { email: user.email, password }))
          if (login.fulfilled.match(result)) {
            setPassword('')
            toast.success(t('Đã đăng nhập lại. Bạn có thể tiếp tục.', 'Signed in again. Carry on where you were.'))
          }
        }}
      >
        <span className="bf-dialog-ico"><LockKeyhole className="size-5" aria-hidden="true" /></span>
        <h2 id="session-title" className="mt-4 text-[22px] font-semibold tracking-[-0.02em]">{t('Phiên đăng nhập đã hết', 'Your session has ended')}</h2>
        <p id="session-desc" className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {t('Nhập lại mật khẩu để tiếp tục. Trang và nội dung bạn đang nhập vẫn được giữ nguyên.', 'Enter your password to continue. This page and anything you typed are kept.')}
        </p>
        <div className="mt-5 space-y-3">
          <input className="field-ctl" value={identity} readOnly aria-label={t('Tài khoản', 'Account')} autoComplete="username" />
          <input
            className="field-ctl"
            type="password"
            autoComplete="current-password"
            placeholder={t('Mật khẩu', 'Password')}
            aria-label={t('Mật khẩu', 'Password')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
            aria-invalid={!!error}
            aria-describedby={error ? 'session-error' : undefined}
          />
          {error && <p id="session-error" role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="submit" className="btn-go flex-1" disabled={loading || !password}>
            {loading ? <span className="spinner" aria-hidden="true" /> : null}
            {loading ? t('Đang đăng nhập…', 'Signing in…') : t('Tiếp tục làm việc', 'Continue working')}
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              dispatch(logout())
              navigate('/login', { replace: true, state: { from: pathname } })
            }}
          >
            {t('Đăng xuất', 'Sign out')}
          </button>
        </div>
      </form>
    </dialog>
  )
}
