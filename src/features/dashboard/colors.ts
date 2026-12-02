import type { Slice } from '../../domain/stats'

/**
 * Chart palette (light mode). Validated with the dataviz skill's validate_palette.js:
 * - income/expense pair: CVD ΔE 8.3 (the Tailwind #16a34a/#dc2626 pair failed at 5.0) → always shown with a legend;
 * - categorical slots: fixed order, never cycled; slots 2–5 are below 3:1 contrast,
 *   so the donut always ships with its labelled legend list (relief rule).
 */
export const CHART = {
  income: '#008a17',
  expense: '#ec4647',
  savings: '#257de0',
  grid: '#e5e7eb',
  axis: '#6b7280',
  other: '#9ca3af', // "Otros" bucket: neutral, not a categorical slot
} as const

export const CATEGORICAL = [
  '#257de0', // blue
  '#f47230', // orange
  '#00b894', // aqua
  '#f2a600', // yellow
  '#ee7fac', // magenta
  '#008a17', // green
  '#6a4ce2', // violet
  '#ec4647', // red
] as const

export type ColoredSlice = Slice & { color: string }

/** Slots assigned in fixed order by rank in the month; "Otros" is neutral grey. */
export function colorSlices(slices: Slice[]): ColoredSlice[] {
  let slot = 0
  return slices.map((s) => ({ ...s, color: s.categoryId == null ? CHART.other : CATEGORICAL[slot++ % CATEGORICAL.length] }))
}
