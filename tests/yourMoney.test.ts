import { describe, expect, it } from 'vitest'
import { allowanceBreakdown, overcommitMessage, planCash, type HorizonUnit } from '../src/lib/cashPlan'

function plan(horizonUnit: HorizonUnit, cashOnHand = 3652.5, horizonCount = 1) {
  const result = planCash({
    cashOnHand,
    horizonCount,
    horizonUnit,
    timelines: [],
    monthlySubscriptionBurn: 0,
    referenceDate: '2026-10-27',
  })
  if (!result) throw new Error('expected a plan')
  return result
}

describe('Allowance Breakdown', () => {
  it('leads with the selected month, then per day and per week', () => {
    const p = plan('months')
    const { primary, secondary } = allowanceBreakdown(p, 'months')
    expect(primary).toEqual({ unit: 'month', amount: p.perMonth })
    expect(primary.amount).toBeCloseTo(3652.5)
    expect(secondary.map((line) => line.unit)).toEqual(['day', 'week'])
    expect(secondary[0].amount).toBeCloseTo(3652.5 / (365.25 / 12))
  })

  it('leads with the week when weeks are selected, then per day and per month', () => {
    const p = plan('weeks', 700)
    const { primary, secondary } = allowanceBreakdown(p, 'weeks')
    expect(primary.unit).toBe('week')
    expect(primary.amount).toBeCloseTo(700)
    expect(secondary.map((line) => line.unit)).toEqual(['day', 'month'])
    expect(secondary[0].amount).toBeCloseTo(100)
  })

  it('leads with the year when years are selected, then per day, week, and month', () => {
    const p = plan('years', 36525)
    const { primary, secondary } = allowanceBreakdown(p, 'years')
    expect(primary.unit).toBe('year')
    expect(primary.amount).toBeCloseTo(36525)
    expect(secondary.map((line) => line.unit)).toEqual(['day', 'week', 'month'])
    expect(secondary[0].amount).toBeCloseTo(100)
  })

  it('scales the primary amount to one unit even across a multi-unit horizon', () => {
    const p = plan('months', 3000, 3)
    expect(allowanceBreakdown(p, 'months').primary.amount).toBeCloseTo(1000)
  })

  it('goes negative alongside the overcommitted warning instead of hiding the shortfall', () => {
    const p = planCash({
      cashOnHand: 100,
      horizonCount: 1,
      horizonUnit: 'months',
      timelines: [{ limitAmount: 400, startDate: '2026-10-20', endDate: '2026-11-02' }],
      monthlySubscriptionBurn: 0,
      referenceDate: '2026-10-27',
    })!
    expect(p.remaining).toBe(-300)
    expect(allowanceBreakdown(p, 'months').primary.amount).toBeCloseTo(-300)
    expect(overcommitMessage(p, '1 month')).toBe(
      'Overcommitted by $300.00. Raise cash or lower trip timelines. Nothing left over after 1 month.',
    )
  })
})
