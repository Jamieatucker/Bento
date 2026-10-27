import type { PlannedItem } from '../db/types'
import type { ChartSlice } from './chartSlice'

export const DEFAULT_TRIP_LABELS = ['Rideshare', 'Food', 'Events', 'Lodging', 'Other'] as const

export function defaultPlannedItems(): PlannedItem[] {
  return DEFAULT_TRIP_LABELS.map((label) => ({
    id: `plan_${label.toLowerCase()}`,
    label,
    amount: 0,
  }))
}

export function plannedTotal(items: { amount: number }[]): number {
  return items.reduce((sum, item) => sum + (Number.isFinite(item.amount) && item.amount > 0 ? item.amount : 0), 0)
}

export function plannedSlices(items: PlannedItem[]): ChartSlice[] {
  return items
    .filter((item) => item.amount > 0)
    .map((item) => ({
      id: item.id,
      label: item.label.trim() || 'Untitled',
      value: item.amount,
      detail: undefined,
    }))
    .sort((a, b) => b.value - a.value)
}

export interface PlannedVsCash {
  cash: number
  planned: number
  leftover: number
  over: boolean
  utilization: number
}

export function plannedVsCash(cashOnHand: number, planned: number): PlannedVsCash {
  const cash = Number.isFinite(cashOnHand) && cashOnHand > 0 ? cashOnHand : 0
  const safePlanned = Number.isFinite(planned) && planned > 0 ? planned : 0
  return {
    cash,
    planned: safePlanned,
    leftover: cash - safePlanned,
    over: safePlanned > cash && cash > 0,
    utilization: cash > 0 ? Math.max(0, safePlanned / cash) : safePlanned > 0 ? 1 : 0,
  }
}
