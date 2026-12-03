import { useSyncExternalStore } from 'react'

/** Whether a CSS media query matches, live. `fallback` is used where matchMedia doesn't exist (tests, SSR). */
export function useMediaQuery(query: string, fallback = false): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== 'function') return () => {}
      const mq = window.matchMedia(query)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    () => (typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : fallback),
    () => fallback,
  )
}

/** Same breakpoint as the layout's `md:` (sidebar vs bottom nav). */
export const DESKTOP_QUERY = '(min-width: 768px)'
