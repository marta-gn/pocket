import { useEffect, useSyncExternalStore } from 'react'

/** "system" = no explicit choice saved yet: follow the OS. */
export type Theme = 'system' | 'light' | 'dark'

/** Same key and logic as the inline script in index.html, which applies it before first paint. */
const STORAGE_KEY = 'theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

function readTheme(): Theme {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

function systemIsDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches
}

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function applyTheme(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && systemIsDark())
  document.documentElement.classList.toggle('dark', dark)
  listeners.forEach((l) => l())
}

export function setTheme(theme: Theme) {
  try {
    if (theme === 'system') localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, theme)
  } catch { /* private mode: the choice just won't persist */ }
  applyTheme(theme)
}

const isDarkNow = () => document.documentElement.classList.contains('dark')

/** Whether dark mode is showing right now; with no saved choice, follows OS changes live. */
export function useIsDark(): boolean {
  const dark = useSyncExternalStore(subscribe, isDarkNow, () => false)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia(DARK_QUERY)
    const onChange = () => { if (readTheme() === 'system') applyTheme('system') }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return dark
}
