/**
 * Categorical pie fills. Theme cyan/grey interpolation looked like one slice;
 * these hues stay far apart while each still meets WCAG 2 1.4.11 (3:1)
 * against black and the panel. Labels in the legend cover 1.4.1 (not color-only).
 */
export const CHART_PALETTE = [
  '#00E5FF', // cyan (theme)
  '#FFB020', // amber
  '#8B9BFF', // periwinkle
  '#3DDC97', // mint
  '#FF6B8A', // coral
  '#F4E04D', // yellow
  '#C9A0FF', // orchid
  '#FF8C42', // orange
  '#FF9CEE', // pink
  '#B6F25C', // lime
] as const

/** Distinct fill for pie slice `index` of `count` (count kept for call-site symmetry). */
export function chartColor(index: number, _count?: number): string {
  const i = ((index % CHART_PALETTE.length) + CHART_PALETTE.length) % CHART_PALETTE.length
  return CHART_PALETTE[i]
}
