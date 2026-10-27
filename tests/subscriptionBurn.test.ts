import { describe, expect, it } from 'vitest'
import type { Subscription } from '../src/db/types'
import {
  monthlyEquivalent,
  monthlySubscriptionBurn,
  subscriptionPieSlices,
} from '../src/lib/subscriptionBurn'

function sub(partial: Partial<Subscription> & Pick<Subscription, 'id' | 'name' | 'amount' | 'cadence'>): Subscription {
  return {
    categoryId: null,
    nextDueDate: '2026-10-17',
    notes: '',
    active: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  }
}

describe('monthlyEquivalent', () => {
  it('normalizes mixed cadences onto a monthly basis', () => {
    expect(monthlyEquivalent(10, 'monthly')).toBe(10)
    expect(monthlyEquivalent(120, 'annually')).toBe(10)
    expect(monthlyEquivalent(10, 'weekly')).toBeCloseTo((10 * 52) / 12)
    expect(monthlyEquivalent(10, 'biweekly')).toBeCloseTo((10 * 26) / 12)
  })
})

describe('subscriptionPieSlices', () => {
  it('uses monthly equivalent, skips paused or zero-price rows, and sorts by value', () => {
    const slices = subscriptionPieSlices([
      sub({ id: 'a', name: 'Paused', amount: 50, cadence: 'monthly', active: false }),
      sub({ id: 'b', name: 'Free', amount: 0, cadence: 'monthly' }),
      sub({ id: 'c', name: 'Annual', amount: 120, cadence: 'annually' }),
      sub({ id: 'd', name: 'Weekly', amount: 10, cadence: 'weekly' }),
    ])
    expect(slices.map((s) => s.label)).toEqual(['Weekly', 'Annual'])
    expect(slices[0].value).toBeCloseTo((10 * 52) / 12)
    expect(slices[1].value).toBe(10)
    expect(slices[1].billed).toBe(120)
  })
})

describe('monthlySubscriptionBurn', () => {
  it('sums only active subscriptions', () => {
    expect(
      monthlySubscriptionBurn([
        sub({ id: 'a', name: 'A', amount: 20, cadence: 'monthly' }),
        sub({ id: 'b', name: 'B', amount: 20, cadence: 'monthly', active: false }),
      ]),
    ).toBe(20)
  })
})
