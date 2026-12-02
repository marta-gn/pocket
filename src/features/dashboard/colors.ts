import type { Slice } from '../../domain/stats'

/**
 * Chart palette. The hex values live in index.css as CSS variables so light/dark swap in
 * one place. Validated with the dataviz skill's validate_palette.js:
 * - income/expense pair: CVD ΔE 8.3 in both modes (the Tailwind #16a34a/#dc2626 pair failed at 5.0) → always shown with a legend;
 * - categorical slots: fixed order, never cycled; in light mode slots 2–5 are below 3:1 contrast,
 *   so the donut always ships with its labelled legend list (relief rule). Dark steps all pass on #0f172a.
 */
export const CHART = {
  income: 'var(--chart-income)',
  expense: 'var(--chart-expense)',
  savings: 'var(--chart-savings)',
  grid: 'var(--chart-grid)',
  axis: 'var(--chart-axis)',
  other: 'var(--chart-other)', // "Otros" bucket: neutral, not a categorical slot
  cursor: 'var(--chart-cursor)',
} as const

export const CATEGORICAL = [
  'var(--cat-1)', // blue
  'var(--cat-2)', // orange
  'var(--cat-3)', // aqua
  'var(--cat-4)', // yellow
  'var(--cat-5)', // magenta
  'var(--cat-6)', // green
  'var(--cat-7)', // violet
  'var(--cat-8)', // red
] as const

/** Recharts' default tooltip box is hard-coded white; this follows the theme. */
export const TOOLTIP_STYLE = {
  backgroundColor: 'var(--color-white)',
  borderColor: 'var(--color-slate-200)',
  color: 'var(--color-slate-900)',
} as const

export type ColoredSlice = Slice & { color: string }

/** Slots assigned in fixed order by rank in the month; "Otros" is neutral grey. */
export function colorSlices(slices: Slice[]): ColoredSlice[] {
  let slot = 0
  return slices.map((s) => ({ ...s, color: s.categoryId == null ? CHART.other : CATEGORICAL[slot++ % CATEGORICAL.length] }))
}
