import type { BudgetPeriod } from '../db/types'
import { addDaysIso, rangesOverlap } from './budgetPeriod'
import { todayIsoDate } from './id'
import { formatMoney } from './money'

export type HorizonUnit = 'weeks' | 'months' | 'years'

export const HORIZON_UNITS: HorizonUnit[] = ['weeks', 'months', 'years']

const DAYS_PER: Record<HorizonUnit, number> = {
  weeks: 7,
  months: 365.25 / 12,
  years: 365.25,
}

export function horizonDays(count: number, unit: HorizonUnit): number {
  if (!Number.isFinite(count) || count <= 0) return 0
  return count * DAYS_PER[unit]
}

export function budgetPeriodDays(period: BudgetPeriod): number {
  switch (period) {
    case 'biweekly':
      return 14
    case 'monthly':
      return DAYS_PER.months
    case 'annually':
      return DAYS_PER.years
  }
}

export function scaleAmount(amount: number, fromDays: number, toDays: number): number {
  if (!Number.isFinite(amount) || fromDays <= 0 || toDays <= 0) return 0
  return (amount / fromDays) * toDays
}

export interface CashPlanInput {
  cashOnHand: number
  horizonCount: number
  horizonUnit: HorizonUnit
  timelines: { limitAmount: number; startDate: string; endDate: string }[]
  monthlySubscriptionBurn: number
  referenceDate?: string
}

export interface CashPlan {
  days: number
  cashOnHand: number
  envelopeCommit: number
  subscriptionCommit: number
  committed: number
  remaining: number
  perDay: number
  perWeek: number
  perMonth: number
  perYear: number
  overcommitted: boolean
}

/** How far the current cash goes over a chosen horizon after trip timelines + subscriptions. */
export function planCash(input: CashPlanInput): CashPlan | null {
  if (!Number.isFinite(input.cashOnHand) || input.cashOnHand < 0) return null
  const days = horizonDays(input.horizonCount, input.horizonUnit)
  if (days <= 0) return null

  const reference = input.referenceDate ?? todayIsoDate()
  const horizon = {
    start: reference,
    end: addDaysIso(reference, Math.max(0, Math.ceil(days) - 1)),
  }
  const envelopeCommit = input.timelines
    .filter((t) =>
      rangesOverlap({ start: t.startDate, end: t.endDate || t.startDate }, horizon),
    )
    .reduce((sum, t) => sum + t.limitAmount, 0)
  const subscriptionCommit = scaleAmount(input.monthlySubscriptionBurn, DAYS_PER.months, days)
  const committed = envelopeCommit + subscriptionCommit
  const remaining = input.cashOnHand - committed

  return {
    days,
    cashOnHand: input.cashOnHand,
    envelopeCommit,
    subscriptionCommit,
    committed,
    remaining,
    perDay: remaining / days,
    perWeek: (remaining / days) * DAYS_PER.weeks,
    perMonth: (remaining / days) * DAYS_PER.months,
    perYear: (remaining / days) * DAYS_PER.years,
    overcommitted: remaining < 0,
  }
}

export type AllowanceUnit = 'day' | 'week' | 'month' | 'year'

export interface AllowanceLine {
  unit: AllowanceUnit
  amount: number
}

const ALLOWANCE_UNIT: Record<HorizonUnit, AllowanceUnit> = {
  weeks: 'week',
  months: 'month',
  years: 'year',
}

/**
 * Allowance for the selected period unit first, then per day and the other
 * everyday units (week / month). Per year only appears when years is selected.
 */
export function allowanceBreakdown(
  plan: CashPlan,
  horizonUnit: HorizonUnit,
): { primary: AllowanceLine; secondary: AllowanceLine[] } {
  const amounts: Record<AllowanceUnit, number> = {
    day: plan.perDay,
    week: plan.perWeek,
    month: plan.perMonth,
    year: plan.perYear,
  }
  const primaryUnit = ALLOWANCE_UNIT[horizonUnit]
  const secondary = (['day', 'week', 'month'] as const)
    .filter((unit) => unit !== primaryUnit)
    .map((unit) => ({ unit, amount: amounts[unit] }))
  return { primary: { unit: primaryUnit, amount: amounts[primaryUnit] }, secondary }
}

/** Warning shown under the Spendable total when commitments exceed cash; `null` otherwise. */
export function overcommitMessage(plan: CashPlan, horizonLabel: string): string | null {
  if (!plan.overcommitted) return null
  return `Overcommitted by ${formatMoney(Math.abs(plan.remaining))}. Raise cash or lower trip timelines. Nothing left over after ${horizonLabel}.`
}

const PREF_KEY = 'ft.cashPlan.v1'

export interface CashPlanPref {
  cashOnHand: string
  horizonCount: string
  horizonUnit: HorizonUnit
}

const DEFAULT_PREF: CashPlanPref = {
  cashOnHand: '',
  horizonCount: '1',
  horizonUnit: 'months',
}

function isHorizonUnit(value: unknown): value is HorizonUnit {
  return value === 'weeks' || value === 'months' || value === 'years'
}

export function loadCashPlanPref(): CashPlanPref {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_PREF }
  try {
    const raw = localStorage.getItem(PREF_KEY)
    if (!raw) return { ...DEFAULT_PREF }
    const parsed = JSON.parse(raw) as Partial<CashPlanPref>
    return {
      cashOnHand: typeof parsed.cashOnHand === 'string' ? parsed.cashOnHand : '',
      horizonCount: typeof parsed.horizonCount === 'string' ? parsed.horizonCount : '1',
      horizonUnit: isHorizonUnit(parsed.horizonUnit) ? parsed.horizonUnit : 'months',
    }
  } catch {
    return { ...DEFAULT_PREF }
  }
}

export function saveCashPlanPref(pref: CashPlanPref): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(PREF_KEY, JSON.stringify(pref))
}
