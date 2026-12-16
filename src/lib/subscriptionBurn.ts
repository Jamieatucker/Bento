import type { Subscription, SubscriptionCadence } from '../db/types'
import type { ChartSlice } from './chartSlice'
import { formatMoney } from './money'

/** Convert a billed amount to a monthly equivalent so mixed cadences can be compared. */
export function monthlyEquivalent(amount: number, cadence: SubscriptionCadence): number {
  switch (cadence) {
    case 'weekly':
      return (amount * 52) / 12
    case 'biweekly':
      return (amount * 26) / 12
    case 'monthly':
      return amount
    case 'annually':
      return amount / 12
  }
}

export function monthlySubscriptionBurn(subscriptions: Subscription[]): number {
  return subscriptions
    .filter((s) => s.active)
    .reduce((sum, s) => sum + monthlyEquivalent(s.amount, s.cadence), 0)
}

export interface PieSlice {
  id: string
  label: string
  value: number
  billed: number
  cadence: SubscriptionCadence
}

/** Active subscriptions as pie slices, using monthly equivalent as the value. */
export function subscriptionPieSlices(subscriptions: Subscription[]): PieSlice[] {
  return subscriptions
    .filter((s) => s.active && s.amount > 0)
    .map((s) => ({
      id: s.id,
      label: s.name,
      value: monthlyEquivalent(s.amount, s.cadence),
      billed: s.amount,
      cadence: s.cadence,
    }))
    .sort((a, b) => b.value - a.value)
}

/** Monthly equivalent, plus the billed cadence only when that amount is different. */
export function subscriptionSliceDetail(slice: PieSlice): string {
  const monthly = `${formatMoney(slice.value)} / month`
  if (slice.cadence === 'monthly' || slice.value === slice.billed) return monthly
  return `${monthly} · billed ${formatMoney(slice.billed)} ${slice.cadence}`
}

export function subscriptionChartSlices(subscriptions: Subscription[]): ChartSlice[] {
  return subscriptionPieSlices(subscriptions).map((s) => ({
    id: s.id,
    label: s.label,
    value: s.value,
    detail: subscriptionSliceDetail(s),
  }))
}
