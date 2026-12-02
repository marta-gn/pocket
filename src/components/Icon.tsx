import type { IconName } from './iconFont'

/**
 * Decorative Material Symbols icon (aria-hidden): pair it with visible text. `filled` uses the
 * font's FILL axis. The ligature name is drawn by CSS from data-icon (index.css), so it never
 * ends up in copied text.
 */
export function Icon({ name, filled = false, className = '' }: { name: IconName; filled?: boolean; className?: string }) {
  return (
    <span aria-hidden data-icon={name} className={`material-symbols-rounded select-none ${className}`}
      style={{ fontVariationSettings: `'FILL' ${filled ? 1 : 0}` }} />
  )
}
