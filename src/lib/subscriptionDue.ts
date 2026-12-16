import type { Subscription } from '../db/types'
import { todayIsoDate } from './id'

/** Bills due today through this many days ahead, plus overdue active bills. */
export const BILL_DUE_SOON_DAYS = 3

export type BillDueKind = 'overdue' | 'today' | 'soon'

export interface BillDueAlert {
  id: string
  name: string
  amount: number
  nextDueDate: string
  daysUntil: number
  kind: BillDueKind
}

function parseIsoDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }
  return date
}

/** Whole local calendar days from `from` to `to`. Negative means `to` is in the past. */
export function calendarDaysUntil(to: string, from: string = todayIsoDate()): number | null {
  const start = parseIsoDate(from)
  const end = parseIsoDate(to)
  if (!start || !end) return null
  return Math.round((end.getTime() - start.getTime()) / 86_400_000)
}

function kindForDays(daysUntil: number): BillDueKind | null {
  if (daysUntil < 0) return 'overdue'
  if (daysUntil === 0) return 'today'
  if (daysUntil <= BILL_DUE_SOON_DAYS) return 'soon'
  return null
}

/** Active subscriptions whose next due date is overdue or within the soon window. */
export function subscriptionsDueSoon(
  subscriptions: readonly Pick<Subscription, 'id' | 'name' | 'amount' | 'active' | 'nextDueDate'>[],
  today: string = todayIsoDate(),
): BillDueAlert[] {
  const alerts: BillDueAlert[] = []
  for (const sub of subscriptions) {
    if (!sub.active) continue
    const daysUntil = calendarDaysUntil(sub.nextDueDate, today)
    if (daysUntil === null) continue
    const kind = kindForDays(daysUntil)
    if (!kind) continue
    alerts.push({
      id: sub.id,
      name: sub.name,
      amount: sub.amount,
      nextDueDate: sub.nextDueDate,
      daysUntil,
      kind,
    })
  }
  return alerts.sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name))
}

export function billDueTitle(alert: BillDueAlert): string {
  if (alert.kind === 'overdue') return `${alert.name} is overdue`
  if (alert.kind === 'today') return `${alert.name} is due today`
  if (alert.daysUntil === 1) return `${alert.name} is due tomorrow`
  return `${alert.name} is due in ${alert.daysUntil} days`
}
