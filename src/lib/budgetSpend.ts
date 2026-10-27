import type { Budget, Transaction } from '../db/types'
import { normalizeBudget } from './budgetNormalize'
import { budgetUtilization, isDateInWindow } from './budgetPeriod'
import { plannedTotal } from './tripPlan'

export interface BudgetBar {
  id: string
  name: string
  spent: number
  limit: number
  remaining: number
  utilization: number
  over: boolean
  startDate: string
  endDate: string
}

export function timelineWindow(budget: Budget): { start: string; end: string } {
  const row = normalizeBudget(budget)
  return { start: row.startDate, end: row.endDate }
}

export function spentInTimeline(budget: Budget, transactions: Transaction[]): number {
  const window = timelineWindow(budget)
  return transactions
    .filter((t) => t.type === 'expense' && isDateInWindow(t.date, window))
    .reduce((sum, t) => sum + t.amount, 0)
}

export interface TripSpend {
  /** Planned Expenses entered on the trip. */
  planned: number
  /** Expense transactions dated inside the trip window. */
  logged: number
  spent: number
}

/** What a trip has spent: its Planned Expenses plus in-window expense transactions. */
export function tripSpend(budget: Budget, transactions: Transaction[]): TripSpend {
  const row = normalizeBudget(budget)
  const planned = plannedTotal(row.plannedItems)
  const logged = spentInTimeline(row, transactions)
  return { planned, logged, spent: planned + logged }
}

export const TRIP_TOAST_MS = 4000

/** Timelines whose start/end window contains `date` (YYYY-MM-DD). */
export function timelinesForDate(budgets: Budget[], date: string): Budget[] {
  if (!date) return []
  return budgets.map(normalizeBudget).filter((b) => b.startDate && isDateInWindow(date, timelineWindow(b)))
}

export function describeTripMatch(timelines: { name: string }[]): string | null {
  const names = timelines.map((t) => t.name.trim()).filter(Boolean)
  if (names.length === 0) return null
  if (names.length === 1) {
    return `${names[0]} — this transaction is in that trip timeline.`
  }
  return `${names.join(', ')} — this transaction is in those trip timelines.`
}

export function budgetBars(budgets: Budget[], transactions: Transaction[]): BudgetBar[] {
  return budgets.map((raw) => {
    const b = normalizeBudget(raw)
    const { spent } = tripSpend(b, transactions)
    return {
      id: b.id,
      name: b.name,
      spent,
      limit: b.limitAmount,
      remaining: b.limitAmount - spent,
      utilization: budgetUtilization(spent, b.limitAmount),
      over: spent > b.limitAmount,
      startDate: b.startDate,
      endDate: b.endDate,
    }
  })
}
