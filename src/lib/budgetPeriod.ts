import type { BudgetPeriod } from '../db/types'
import { todayIsoDate } from './id'

function parseDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d)
  next.setDate(next.getDate() + days)
  return next
}

export interface PeriodWindow {
  start: string
  end: string
}

/**
 * Resolve the budget period window that contains `referenceDate`
 * (defaults to today), anchored on `startDate`.
 */
export function resolveBudgetWindow(
  period: BudgetPeriod,
  startDate: string,
  referenceDate: string = todayIsoDate(),
): PeriodWindow {
  const start = parseDate(startDate)
  const ref = parseDate(referenceDate)

  if (period === 'biweekly') {
    const msPerDay = 86_400_000
    const diffDays = Math.floor((ref.getTime() - start.getTime()) / msPerDay)
    const cycle = Math.floor(diffDays / 14)
    const windowStart = addDays(start, cycle * 14)
    const windowEnd = addDays(windowStart, 13)
    return { start: toIsoDate(windowStart), end: toIsoDate(windowEnd) }
  }

  if (period === 'monthly') {
    const months =
      (ref.getFullYear() - start.getFullYear()) * 12 +
      (ref.getMonth() - start.getMonth())
    const windowStart = new Date(start.getFullYear(), start.getMonth() + months, start.getDate())
    // If day overflowed (e.g. Jan 31 → Feb), JS rolls; clamp by rebuilding
    if (windowStart.getDate() !== start.getDate()) {
      windowStart.setDate(0) // last day of previous month — rare; keep simple: use 1st of month offset
    }
    const windowEnd = addDays(
      new Date(windowStart.getFullYear(), windowStart.getMonth() + 1, windowStart.getDate()),
      -1,
    )
    return { start: toIsoDate(windowStart), end: toIsoDate(windowEnd) }
  }

  // annually
  const years = ref.getFullYear() - start.getFullYear()
  let windowStart = new Date(start.getFullYear() + years, start.getMonth(), start.getDate())
  if (windowStart > ref) {
    windowStart = new Date(start.getFullYear() + years - 1, start.getMonth(), start.getDate())
  }
  const windowEnd = addDays(
    new Date(windowStart.getFullYear() + 1, windowStart.getMonth(), windowStart.getDate()),
    -1,
  )
  return { start: toIsoDate(windowStart), end: toIsoDate(windowEnd) }
}

export function isDateInWindow(date: string, window: PeriodWindow): boolean {
  return date >= window.start && date <= window.end
}

export function addDaysIso(isoDate: string, days: number): string {
  const next = addDays(parseDate(isoDate), days)
  return toIsoDate(next)
}

export function rangesOverlap(a: PeriodWindow, b: PeriodWindow): boolean {
  return a.start <= b.end && b.start <= a.end
}

export function budgetUtilization(spent: number, limit: number): number {
  if (!Number.isFinite(limit) || limit <= 0) return spent > 0 ? 1 : 0
  return Math.max(0, spent / limit)
}
