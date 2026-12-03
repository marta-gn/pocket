import { useId } from 'react'

/**
 * Pocket's logo: a chubby, slightly tilted wallet with a banknote peeking out and a few "freckles",
 * to match the Freckle Face wordmark. Flat silhouette in currentColor: the flap, the clasp, the
 * banknote's dot and the freckles are cut out (transparent), so it has no background. Keep in sync
 * with public/favicon.svg.
 */
export function PocketLogo({ className = '' }: { className?: string }) {
  const mask = `pocket-logo-${useId().replace(/[^\w-]/g, '')}`
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className} fill="currentColor">
      <defs>
        <mask id={mask}>
          <g transform="rotate(-6 32 35)">
            <g transform="rotate(-9 30 18)">
              <rect x="12" y="6" width="38" height="22" rx="4" fill="#fff" />
              <circle cx="31" cy="13" r="3" fill="#000" />
            </g>
            <rect x="2" y="17" width="56" height="42" rx="15" fill="#000" />
            <rect x="5" y="20" width="50" height="36" rx="12.5" fill="#fff" />
            <path d="M6 29 Q30 35 54 29" fill="none" stroke="#000" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="37" y="33" width="24" height="17" rx="8.5" fill="#000" />
            <rect x="40.5" y="36.5" width="20.5" height="10" rx="5" fill="#fff" />
            <circle cx="47" cy="41.5" r="2.6" fill="#000" />
            <circle cx="14" cy="41" r="2.3" fill="#000" />
            <circle cx="21" cy="46.5" r="1.7" fill="#000" />
            <circle cx="13" cy="49" r="1.4" fill="#000" />
          </g>
        </mask>
      </defs>
      <rect width="64" height="64" mask={`url(#${mask})`} />
    </svg>
  )
}

/** Logo + "Pocket" in the brand typeface (Freckle Face, loaded in index.html). */
export function PocketWordmark({ className = '', logoClassName = 'size-8' }: { className?: string; logoClassName?: string }) {
  return (
    <span className={`flex items-center gap-2 text-slate-900 ${className}`}>
      <PocketLogo className={logoClassName} />
      <span className="font-brand leading-none tracking-wide">Pocket</span>
    </span>
  )
}
