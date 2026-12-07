import { useCallback, useEffect, useRef, useState } from 'react'
import { BellRing, KeyRound, LogOut, Monitor, Moon, Shield, Sun, X } from 'lucide-react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { useLang } from '@/i18n/LanguageContext'
import { useTheme } from '@/theme/ThemeContext'
import { isDemoMode, showSeedAccounts } from '@/constants/config'
import { dashboardPath, roleConfig } from '@/constants/roles'
import { login, signOut } from '@/features/auth/authSlice'
import { authService } from '@/features/auth/authService'
import { DEV_SEED_PASSWORD, seededDevAccounts, type MeProfile } from '@/features/auth/authTypes'
import { DEMO_PASSWORD, demoUsers } from '@/features/auth/mockAuthService'
import { brewforgeApi } from '@/services/brewforgeApi'
import { normalizeApiError } from '@/services/apiError'
import type { PushConfigDto, PushSubscriptionDto } from '@/types/backend'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { StatusBadge } from '@/components/common/StatusBadge'
import { toast } from '@/components/feedback/toastStore'
import { NotificationCenter } from './NotificationCenter'
import { NAV_VI } from './navLabels'

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replaceAll('-', '+').replaceAll('_', '/')
  const rawData = window.atob(base64)
  const buffer = new ArrayBuffer(rawData.length)
  const outputArray = new Uint8Array(buffer)
  for (let i = 0; i < rawData.length; i += 1) outputArray[i] = rawData.charCodeAt(i)
  return outputArray
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(-2).map((part) => part[0]?.toUpperCase()).join('') || 'BF'

/** Light / dark switch: one button, the icon shows what you will get. */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const { t } = useLang()
  const next = theme === 'light' ? t('giao diện tối', 'dark theme') : t('giao diện sáng', 'light theme')
  return (
    <button type="button" className="icon-btn theme-toggle" onClick={toggleTheme} aria-label={t(`Chuyển sang ${next}`, `Switch to ${next}`)} title={t(`Chuyển sang ${next}`, `Switch to ${next}`)}>
      <Sun className="theme-sun size-[17px]" aria-hidden="true" />
      <Moon className="theme-moon size-[17px]" aria-hidden="true" />
    </button>
  )
}

export function LanguageSwitch({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useLang()
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label={t('Ngôn ngữ', 'Language')}>
      {(['vi', 'en'] as const).map((code) => (
        <button key={code} type="button" aria-pressed={lang === code} onClick={() => setLang(code)} lang={code}>
          {code === 'vi' ? 'VN' : 'EN'}
        </button>
      ))}
    </div>
  )
}

export function AppHeader() {
  const { user, loading, error } = useAppSelector((state) => state.auth)
  const { lang, t } = useLang()
  const { theme, followsSystem, setTheme } = useTheme()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const navRef = useRef<HTMLElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const [navOverflowing, setNavOverflowing] = useState(false)

  // Keep the open page's tab in view and fade the edge when more tabs sit off-screen.
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const update = () => setNavOverflowing(nav.scrollWidth - nav.scrollLeft - nav.clientWidth > 4)
    nav.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    update()
    nav.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      nav.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [pathname, user?.role])

  const [openPanel, setOpenPanel] = useState<'notifications' | 'profile' | null>(null)
  const [pushConfig, setPushConfig] = useState<PushConfigDto | null>(null)
  const [pushSubs, setPushSubs] = useState<PushSubscriptionDto[]>([])
  const [meProfile, setMeProfile] = useState<MeProfile | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [pwError, setPwError] = useState<string | null>(null)
  const [pwBusy, setPwBusy] = useState(false)

  const setNotificationsOpen = useCallback((open: boolean) => setOpenPanel(open ? 'notifications' : null), [])

  // Close the account panel on Escape or outside click.
  useEffect(() => {
    if (openPanel !== 'profile') return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenPanel(null)
    const onDown = (e: PointerEvent) => {
      if (!profileRef.current?.contains(e.target as Node)) setOpenPanel(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [openPanel])

  if (!user) return null
  const config = roleConfig[user.role]
  const currentNav = config.nav.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
  const navLabel = (label: string) => (lang === 'vi' ? (NAV_VI[label] ?? label) : label)

  const toggleProfile = async () => {
    if (openPanel === 'profile') {
      setOpenPanel(null)
      return
    }
    setOpenPanel('profile')
    setPwError(null)
    try {
      if (authService.me) setMeProfile(await authService.me())
      if (!isDemoMode) {
        const [cfg, subs] = await Promise.all([
          brewforgeApi.notifications.getPushConfig(),
          brewforgeApi.notifications.listPushSubscriptions(),
        ])
        setPushConfig(cfg)
        setPushSubs(subs)
      }
    } catch (err) {
      setPwError(normalizeApiError(err).message)
    }
  }

  // Push opt-in lives with the account settings and explains itself before the browser prompt (Playbook §5).
  const handleSubscribeBrowserPush = async () => {
    if (!pushConfig?.enabled || !pushConfig.publicKey) {
      toast.warning(t('Máy chủ chưa bật thông báo đẩy.', 'Push notifications are not enabled on the server.'))
      return
    }
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      toast.warning(t('Trình duyệt này không hỗ trợ thông báo đẩy.', 'This browser does not support push notifications.'))
      return
    }
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(pushConfig.publicKey) })
      const json = sub.toJSON()
      await brewforgeApi.notifications.subscribePush(sub.endpoint, json.keys?.p256dh ?? '', json.keys?.auth ?? '')
      setPushSubs(await brewforgeApi.notifications.listPushSubscriptions())
      toast.success(t('Đã bật thông báo đẩy trên trình duyệt này.', 'Push notifications are on for this browser.'))
    } catch (err) {
      toast.error(t('Không bật được thông báo đẩy', 'Could not turn on push notifications'), normalizeApiError(err).message)
    }
  }

  const handleRemoveSub = async (endpoint: string) => {
    try {
      await brewforgeApi.notifications.unsubscribePush(endpoint)
      setPushSubs(await brewforgeApi.notifications.listPushSubscriptions())
      toast.success(t('Đã tắt thông báo đẩy cho thiết bị này.', 'Push turned off for that device.'))
    } catch (err) {
      toast.error(t('Không tắt được thông báo đẩy', 'Could not turn off push'), normalizeApiError(err).message)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!authService.changePassword) return
    setPwBusy(true)
    setPwError(null)
    try {
      await authService.changePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      toast.success(t('Đã đổi mật khẩu.', 'Password updated.'))
    } catch (err) {
      setPwError(normalizeApiError(err).message)
    } finally {
      setPwBusy(false)
    }
  }

  const switchAccount = async (credentials: { username?: string; email?: string; password: string }) => {
    const result = await dispatch(login(credentials))
    if (login.fulfilled.match(result)) {
      setOpenPanel(null)
      navigate(dashboardPath(result.payload.user.role), { replace: true })
    }
  }

  return (
    <header className="topbar">
      <div className="mx-auto max-w-[1440px] px-4 py-3 lg:px-6">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 lg:flex-nowrap">
          <Link to={dashboardPath(user.role)} className="flex shrink-0 items-center gap-2.5 lg:hidden" aria-label={t('BrewForge, về trang chủ', 'BrewForge home')}>
            <img src="/brewforge-icon.png" alt="" className="size-9 shrink-0 rounded-[10px] border border-border/60 object-cover" />
            <span className="hidden text-[17px] font-semibold tracking-[-0.01em] sm:inline">BrewForge</span>
          </Link>

          <nav ref={navRef} aria-label={t('Điều hướng chính', 'Main navigation')} className={`pillnav order-last w-full lg:hidden${navOverflowing ? ' is-overflowing' : ''}`}>
            {config.nav.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className="pill">
                <Icon aria-hidden="true" />
                <span>{navLabel(label)}</span>
              </NavLink>
            ))}
          </nav>

          <nav aria-label={t('Bạn đang ở', 'You are here')} className="crumbs hidden min-w-0 lg:flex">
            <span className="text-muted-foreground">{config.label}</span>
            <span aria-hidden="true" className="crumb-sep">/</span>
            <span aria-current="page" className="truncate font-medium text-foreground">{currentNav ? navLabel(currentNav.label) : t('Tổng quan', 'Dashboard')}</span>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageSwitch className="hidden sm:inline-flex" />
            <ThemeToggle />

            {isDemoMode && (
              <>
                <span className="hidden 2xl:inline-flex"><StatusBadge variant="warning">Demo</StatusBadge></span>
                <label className="sr-only" htmlFor="role-switch">{t('Đổi vai trò demo', 'Switch demo role')}</label>
                <select
                  id="role-switch"
                  className="hidden h-10 max-w-[200px] rounded-full border border-border bg-card px-4 text-xs outline-none 2xl:block"
                  value={user.email}
                  disabled={loading}
                  onChange={(event) => void switchAccount({ email: event.target.value, password: DEMO_PASSWORD })}
                >
                  {demoUsers.map((demo) => <option key={demo.id} value={demo.email}>{roleConfig[demo.role].label}</option>)}
                </select>
              </>
            )}
            {!isDemoMode && showSeedAccounts && (
              <>
                <label className="sr-only" htmlFor="seed-account-switch">{t('Đổi tài khoản thử nghiệm', 'Switch seeded account')}</label>
                <select
                  id="seed-account-switch"
                  className="hidden h-10 max-w-[200px] rounded-full border border-border bg-card px-4 text-xs outline-none 2xl:block"
                  value={seededDevAccounts.some((a) => a.username === user.username) ? user.username : ''}
                  disabled={loading}
                  onChange={(event) => event.target.value && void switchAccount({ username: event.target.value, password: DEV_SEED_PASSWORD })}
                >
                  <option value="" disabled>{t('Đổi tài khoản…', 'Switch account…')}</option>
                  {seededDevAccounts.map((acc) => <option key={acc.username} value={acc.username}>{acc.label}</option>)}
                </select>
              </>
            )}

            <NotificationCenter open={openPanel === 'notifications'} onOpenChange={setNotificationsOpen} />

            <div ref={profileRef} className="relative">
              <button type="button" className="user-chip" onClick={() => void toggleProfile()} aria-label={t('Tài khoản và cài đặt', 'Account and settings')} aria-expanded={openPanel === 'profile'} aria-haspopup="dialog">
                <span className="avatar">{initials(user.name)}</span>
                <span className="hidden min-w-0 text-left leading-tight md:block">
                  <span className="block max-w-[150px] truncate text-[13.5px] font-semibold">{user.name}</span>
                  <span className="block max-w-[150px] truncate text-[11.5px] text-muted-foreground">{config.label}{user.branchId ? ` · ${t('Chi nhánh', 'Branch')} #${user.branchId}` : ''}</span>
                </span>
              </button>

              {openPanel === 'profile' && (
                <div className="popover-panel profile-panel" role="dialog" aria-label={t('Tài khoản và cài đặt', 'Account and settings')}>
                  <div className="popover-head">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="avatar !size-11 !text-[15px]">{initials(user.name)}</span>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold">{meProfile?.username ? `@${meProfile.username}` : user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{meProfile?.email ?? user.email}</p>
                      </div>
                    </div>
                    <button type="button" className="icon-btn is-sm" onClick={() => setOpenPanel(null)} aria-label={t('Đóng', 'Close')}>
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="popover-body space-y-5">
                    <section>
                      <h3 className="popover-label"><Shield className="size-3.5" aria-hidden="true" /> {t('Vai trò', 'Role')}</h3>
                      <p className="text-sm">
                        <strong>{config.label}</strong>
                        <span className="text-muted-foreground"> · {meProfile?.branchId ?? user.branchId ? `${t('Chi nhánh', 'Branch')} #${meProfile?.branchId ?? user.branchId}` : t('Văn phòng chính', 'Head office')}</span>
                      </p>
                      {meProfile?.permissions && meProfile.permissions.length > 0 && (
                        <details className="mt-2 text-xs">
                          <summary className="cursor-pointer text-muted-foreground">{t(`Xem ${meProfile.permissions.length} quyền`, `Show ${meProfile.permissions.length} permissions`)}</summary>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {meProfile.permissions.map((perm) => <span key={perm} className="chip chip-muted font-mono">{perm}</span>)}
                          </div>
                        </details>
                      )}
                    </section>

                    <section>
                      <h3 className="popover-label">{t('Giao diện', 'Appearance')}</h3>
                      <div className="seg w-full" role="radiogroup" aria-label={t('Giao diện', 'Appearance')}>
                        {([
                          ['light', Sun, t('Sáng', 'Light')],
                          ['dark', Moon, t('Tối', 'Dark')],
                        ] as const).map(([value, Icon, label]) => (
                          <button key={value} type="button" role="radio" aria-checked={!followsSystem && theme === value} onClick={() => setTheme(value)} className="flex-1">
                            <Icon className="size-4" aria-hidden="true" /> {label}
                          </button>
                        ))}
                      </div>
                      {followsSystem && <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground"><Monitor className="size-3.5" aria-hidden="true" /> {t('Đang theo cài đặt của thiết bị.', 'Following your device setting.')}</p>}
                      <LanguageSwitch className="mt-2 sm:hidden" />
                    </section>

                    {!isDemoMode && pushConfig?.enabled && (
                      <section>
                        <h3 className="popover-label"><BellRing className="size-3.5" aria-hidden="true" /> {t('Thông báo đẩy', 'Push notifications')}</h3>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {t('Nhận nhắc lịch thực hành, khóa được giao và chứng chỉ ngay cả khi không mở BrewForge.', 'Get practical schedules, course assignments and certificates even when BrewForge is closed.')}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" type="button" onClick={() => void handleSubscribeBrowserPush()}>
                            {t('Bật trên trình duyệt này', 'Turn on for this browser')}
                          </Button>
                          {pushSubs.map((sub, i) => (
                            <Button key={sub.id} size="sm" variant="ghost" type="button" onClick={() => void handleRemoveSub(sub.endpoint)}>
                              {t(`Tắt thiết bị ${i + 1}`, `Turn off device ${i + 1}`)}
                            </Button>
                          ))}
                        </div>
                      </section>
                    )}

                    {authService.changePassword && (
                      <form className="space-y-2" onSubmit={(e) => void handlePasswordChange(e)}>
                        <h3 className="popover-label"><KeyRound className="size-3.5" aria-hidden="true" /> {t('Đổi mật khẩu', 'Change password')}</h3>
                        <label className="sr-only" htmlFor="hdr-cur-pw">{t('Mật khẩu hiện tại', 'Current password')}</label>
                        <Input id="hdr-cur-pw" type="password" autoComplete="current-password" placeholder={t('Mật khẩu hiện tại', 'Current password')} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
                        <label className="sr-only" htmlFor="hdr-new-pw">{t('Mật khẩu mới', 'New password')}</label>
                        <Input id="hdr-new-pw" type="password" autoComplete="new-password" minLength={8} placeholder={t('Mật khẩu mới, ít nhất 8 ký tự', 'New password, 8+ characters')} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required aria-describedby={pwError ? 'pw-error' : undefined} />
                        {pwError && <p id="pw-error" role="alert" className="text-xs text-destructive">{pwError}</p>}
                        <Button size="sm" type="submit" disabled={pwBusy}>{pwBusy ? t('Đang cập nhật…', 'Updating…') : t('Cập nhật mật khẩu', 'Update password')}</Button>
                      </form>
                    )}
                  </div>

                  <div className="popover-foot">
                    <button
                      type="button"
                      className="link-btn text-destructive"
                      onClick={() => void dispatch(signOut()).finally(() => navigate('/login', { replace: true }))}
                    >
                      <LogOut className="size-4" aria-hidden="true" /> {t('Đăng xuất', 'Sign out')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>
        )}
      </div>
    </header>
  )
}
