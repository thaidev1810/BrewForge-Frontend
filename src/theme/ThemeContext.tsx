import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

export type Theme = 'light' | 'dark'
const STORAGE_KEY = 'brewforge_theme'

interface ThemeContextValue {
  theme: Theme
  /** True while the theme follows prefers-color-scheme because the user never picked one. */
  followsSystem: boolean
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark',
  followsSystem: true,
  setTheme: () => {},
  toggleTheme: () => {},
})

const systemTheme = (): Theme =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'

function readSaved(): Theme | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'light' || saved === 'dark' ? saved : null
  } catch {
    return null
  }
}

/** Light and dark share one token set (index.css); this only flips data-theme on <html>. index.html applies it before first paint. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Theme | null>(readSaved)
  const [system, setSystem] = useState<Theme>(systemTheme)
  const theme = saved ?? system

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = () => setSystem(mq.matches ? 'light' : 'dark')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    // A short cross-fade instead of a hard flash; skipped when the user asked for less motion.
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!calm && root.dataset.theme && root.dataset.theme !== theme) {
      root.classList.add('theme-switching')
      window.setTimeout(() => root.classList.remove('theme-switching'), 400)
    }
    root.dataset.theme = theme
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', theme === 'light' ? '#faf8f5' : '#0e0a08'))
  }, [theme])

  const setTheme = useCallback((next: Theme) => {
    setSaved(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Private mode: the choice lasts for this tab only.
    }
  }, [])

  const toggleTheme = useCallback(() => setTheme(theme === 'light' ? 'dark' : 'light'), [setTheme, theme])

  return (
    <ThemeContext.Provider value={{ theme, followsSystem: saved === null, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
