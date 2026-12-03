import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'

/**
 * Position (fixed, so a scrolling <dialog> doesn't clip it) for a popover of `width` px anchored
 * under `anchor`'s right edge, or above it when there is no room below. While open, a pointer down
 * outside anchor and popover, a scroll outside the popover or a resize calls `onDismiss`.
 * `pos` is null until measured: hide the popover until then. Re-measures when `remeasure` changes.
 */
export function useAnchoredPopover(
  open: boolean,
  onDismiss: () => void,
  anchor: RefObject<HTMLElement | null>,
  popover: RefObject<HTMLElement | null>,
  width: number,
  remeasure?: unknown,
) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const dismiss = useRef(onDismiss)
  useLayoutEffect(() => { dismiss.current = onDismiss })

  useLayoutEffect(() => {
    if (!open || !anchor.current) return
    const r = anchor.current.getBoundingClientRect()
    const h = popover.current?.offsetHeight ?? 340
    const below = r.bottom + 4
    const top = below + h > window.innerHeight && r.top - 4 - h > 0 ? r.top - 4 - h : below
    const left = Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8))
    // oxlint-disable-next-line react/set-state-in-effect -- position comes from measuring the DOM, before paint
    setPos({ top, left })
  }, [open, width, anchor, popover, remeasure])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (!anchor.current?.contains(t) && !popover.current?.contains(t)) dismiss.current()
    }
    const onMove = (e: Event) => { if (!popover.current?.contains(e.target as Node)) dismiss.current() }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onMove)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onMove)
    }
  }, [open, anchor, popover])

  return open ? pos : null
}
