/**
 * Categorical pie fills. Neighboring slices stay far apart while each
 * still meets WCAG 2 1.4.11 (3:1) against lacquer and the panel.
 * Legend labels cover 1.4.1 (not color-only).
 */
export const CHART_PALETTE = [
  '#FF8A7A', // shu
  '#E2C2A4', // wood
  '#F0D48A', // gold
  '#8FCB9B', // matcha
  '#F2A65A', // persimmon
  '#E07A5F', // clay
  '#D4A5C8', // sakura
  '#A8C5D4', // porcelain
  '#C9B27A', // straw
  '#FFB4A8', // light shu
] as const

/** Distinct fill for pie slice `index` of `count` (count kept for call-site symmetry). */
export function chartColor(index: number, _count?: number): string {
  const i = ((index % CHART_PALETTE.length) + CHART_PALETTE.length) % CHART_PALETTE.length
  return CHART_PALETTE[i]
}
