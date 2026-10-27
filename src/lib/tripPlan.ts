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

/**
 * Trip limit used when saving: the typed limit, else the trip's cash on hand,
 * else the Planned Expenses total. Planned Expenses count as spend, so using
 * them as the limit would read 100% the moment a trip is saved.
 */
export function resolveTripLimit(typedLimit: number, cashOnHand: number, planned: number): number {
  if (Number.isFinite(typedLimit) && typedLimit > 0) return typedLimit
  if (Number.isFinite(cashOnHand) && cashOnHand > 0) return cashOnHand
  return Number.isFinite(planned) && planned > 0 ? planned : 0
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
