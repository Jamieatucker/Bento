/** Shared pie-slice shape — D3 layout in the chart, data from any domain. */
export interface ChartSlice {
  id: string
  label: string
  value: number
  detail?: string
}
