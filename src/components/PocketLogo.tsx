import { useId } from 'react'

/**
 * Pocket's logo: a wallet with a clasp, drawn as a flat silhouette in currentColor. The fold line
 * and the clasp outline are cut out (transparent), so it has no background. Keep in sync with
 * public/favicon.svg.
 */
export function PocketLogo({ className = '' }: { className?: string }) {
  const mask = `pocket-logo-${useId().replace(/[^\w-]/g, '')}`
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className} fill="currentColor">
      <defs>
        <mask id={mask}>
          <rect x="4" y="12" width="52" height="42" rx="9" fill="#fff" />
          <rect x="4" y="21" width="52" height="3.5" fill="#000" />
          <rect x="36" y="27" width="26" height="18" rx="6" fill="#000" />
          <rect x="39.5" y="30.5" width="22.5" height="11" rx="4" fill="#fff" />
          <circle cx="47" cy="36" r="2.5" fill="#000" />
        </mask>
      </defs>
      <rect width="64" height="64" mask={`url(#${mask})`} />
    </svg>
  )
}
