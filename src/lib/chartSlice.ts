import { formatMoney } from './money'

/** Shared pie-slice shape — D3 layout in the chart, data from any domain. */
export interface ChartSlice {
  id: string
  label: string
  value: number
  detail?: string
}

/** One caption for pie slices, name chips, and the details pane. */
export function sliceCaption(slice: ChartSlice): string {
  return `${slice.label}: ${slice.detail ?? formatMoney(slice.value)}`
}
