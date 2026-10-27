import { describe, expect, it } from 'vitest'
import {
  budgetPeriodDays,
  horizonDays,
  loadCashPlanPref,
  describeCashPlanStatus,
  planCash,
  saveCashPlanPref,
  scaleAmount,
} from '../src/lib/cashPlan'

describe('cash plan', () => {
  it('converts a horizon into days', () => {
    expect(horizonDays(2, 'weeks')).toBe(14)
    expect(horizonDays(1, 'months')).toBeCloseTo(365.25 / 12)
    expect(horizonDays(1, 'years')).toBe(365.25)
    expect(horizonDays(0, 'weeks')).toBe(0)
    expect(horizonDays(-3, 'months')).toBe(0)
  })

  it('scales an envelope across a different window', () => {
    expect(scaleAmount(100, 14, 28)).toBe(200)
    expect(scaleAmount(1200, budgetPeriodDays('annually'), budgetPeriodDays('monthly'))).toBeCloseTo(
      100,
    )
  })

  it('shows remaining cash and a weekly allowance after envelopes and subscriptions', () => {
    const plan = planCash({
      cashOnHand: 2000,
      horizonCount: 1,
      horizonUnit: 'months',
      timelines: [{ limitAmount: 400, startDate: '2026-10-01', endDate: '2026-10-31' }],
      monthlySubscriptionBurn: 100,
      referenceDate: '2026-10-17',
    })
    expect(plan).not.toBeNull()
    expect(plan!.envelopeCommit).toBeCloseTo(400)
    expect(plan!.subscriptionCommit).toBeCloseTo(100)
    expect(plan!.remaining).toBeCloseTo(1500)
    expect(plan!.overcommitted).toBe(false)
    expect(plan!.perMonth).toBeCloseTo(1500)
    expect(plan!.perWeek).toBeCloseTo((1500 / (365.25 / 12)) * 7)
  })

  it('flags overcommitment when envelopes exceed cash', () => {
    const plan = planCash({
      cashOnHand: 200,
      horizonCount: 4,
      horizonUnit: 'weeks',
      timelines: [{ limitAmount: 400, startDate: '2026-10-17', endDate: '2026-11-10' }],
      monthlySubscriptionBurn: 0,
      referenceDate: '2026-10-17',
    })
    expect(plan!.overcommitted).toBe(true)
    expect(plan!.remaining).toBeLessThan(0)
  })

  it('round-trips the saved cash-plan preference', () => {
    const store: Record<string, string> = {}
    const memory = {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, value: string) => {
        store[key] = value
      },
      removeItem: (key: string) => {
        delete store[key]
      },
      clear: () => {
        for (const key of Object.keys(store)) delete store[key]
      },
      key: () => null,
      get length() {
        return Object.keys(store).length
      },
    }
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: memory })
    saveCashPlanPref({ cashOnHand: '500', horizonCount: '3', horizonUnit: 'weeks' })
    expect(loadCashPlanPref()).toEqual({
      cashOnHand: '500',
      horizonCount: '3',
      horizonUnit: 'weeks',
    })
  })

  it('states leftover after the horizon, or nothing left when overcommitted', () => {
    const ok = planCash({
      cashOnHand: 2000,
      horizonCount: 1,
      horizonUnit: 'months',
      timelines: [{ limitAmount: 400, startDate: '2026-10-01', endDate: '2026-10-31' }],
      monthlySubscriptionBurn: 100,
      referenceDate: '2026-10-17',
    })!
    expect(describeCashPlanStatus(ok, '1 month')).toBe(
      '$2,000.00 covers this period. $1,500.00 left over after 1 month.',
    )

    const tight = planCash({
      cashOnHand: 200,
      horizonCount: 4,
      horizonUnit: 'weeks',
      timelines: [{ limitAmount: 400, startDate: '2026-10-17', endDate: '2026-11-10' }],
      monthlySubscriptionBurn: 0,
      referenceDate: '2026-10-17',
    })!
    expect(describeCashPlanStatus(tight, '4 weeks')).toMatch(
      /^Overcommitted by \$[\d,.]+. Raise cash or lower trip timelines. Nothing left over after 4 weeks.$/,
    )
  })

  it('rejects missing cash or a zero horizon', () => {
    expect(
      planCash({
        cashOnHand: -1,
        horizonCount: 1,
        horizonUnit: 'weeks',
        timelines: [],
        monthlySubscriptionBurn: 0,
      }),
    ).toBeNull()
    expect(
      planCash({
        cashOnHand: 100,
        horizonCount: 0,
        horizonUnit: 'weeks',
        timelines: [],
        monthlySubscriptionBurn: 0,
      }),
    ).toBeNull()
  })
})
