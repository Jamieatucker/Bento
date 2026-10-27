import { describe, expect, it } from 'vitest'
import type { Budget, Transaction } from '../src/db/types'
import { normalizeBudget } from '../src/lib/budgetNormalize'
import { budgetBars, tripSpend } from '../src/lib/budgetSpend'
import { resolveTripLimit } from '../src/lib/tripPlan'

function trip(partial: Partial<Budget> = {}): Budget {
  return {
    id: 'hawaii',
    name: 'Hawaii',
    limitAmount: 1000,
    startDate: '2026-10-10',
    endDate: '2026-10-16',
    cashOnHand: 1000,
    plannedItems: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    categoryId: null,
    period: null,
    ...partial,
  }
}

function expense(date: string, amount: number, type: Transaction['type'] = 'expense'): Transaction {
  return {
    id: `${date}-${amount}`,
    date,
    description: 'x',
    amount,
    type,
    categoryId: null,
    subscriptionId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('tripSpend: Planned Expenses count toward the progress bar', () => {
  it('a trip logged after the fact shows its Planned Expenses with no transactions', () => {
    const b = trip({
      plannedItems: [
        { id: 'food', label: 'Food', amount: 120 },
        { id: 'ride', label: 'Rideshare', amount: 80 },
      ],
    })
    expect(tripSpend(b, [])).toEqual({ planned: 200, alreadyLogged: 0, logged: 0, spent: 200 })
  })

  it('adds in-window expense transactions and ignores income and out-of-window rows', () => {
    const b = trip({ plannedItems: [{ id: 'food', label: 'Food', amount: 120 }] })
    const txs = [
      expense('2026-10-12', 40),
      expense('2026-10-09', 99),
      expense('2026-10-17', 99),
      expense('2026-10-13', 500, 'income'),
    ]
    expect(tripSpend(b, txs)).toEqual({ planned: 120, alreadyLogged: 0, logged: 40, spent: 160 })
  })

  it('ignores zero, negative, and malformed planned amounts', () => {
    const b = trip({
      plannedItems: [
        { id: 'a', label: 'A', amount: 0 },
        { id: 'b', label: 'B', amount: -10 },
        { id: 'c', label: 'C', amount: Number.NaN },
        { id: 'd', label: 'D', amount: 25 },
      ],
    })
    expect(tripSpend(b, []).spent).toBe(25)
  })

  it('leaves out Planned Expenses marked already logged so a matching transaction is not counted twice', () => {
    const b = trip({
      plannedItems: [
        { id: 'food', label: 'Food', amount: 120, logged: true },
        { id: 'ride', label: 'Rideshare', amount: 80 },
      ],
    })
    const txs = [expense('2026-10-12', 120)]
    expect(tripSpend(b, txs)).toEqual({
      planned: 80,
      alreadyLogged: 120,
      logged: 120,
      spent: 200,
    })
    expect(tripSpend(b, []).spent).toBe(80)
  })

  it('keeps a logged flag through normalize and drops any other logged value', () => {
    const b = trip({
      plannedItems: [
        { id: 'food', label: 'Food', amount: 40, logged: true },
        { id: 'ride', label: 'Rideshare', amount: 10, logged: false },
        { id: 'bad', label: 'Bad', amount: Number.NaN, logged: true },
      ],
    })
    const items = normalizeBudget(b).plannedItems
    expect(items.find((item) => item.id === 'food')?.logged).toBe(true)
    expect(items.find((item) => item.id === 'ride')?.logged).toBeUndefined()
    expect(items.some((item) => item.id === 'bad')).toBe(false)
    expect(tripSpend(b, []).spent).toBe(10)
  })

  it('Command bars use the same total, so the two tabs agree', () => {
    const b = trip({ limitAmount: 150, plannedItems: [{ id: 'food', label: 'Food', amount: 120 }] })
    const [bar] = budgetBars([b], [expense('2026-10-12', 40)])
    expect(bar.spent).toBe(160)
    expect(bar.remaining).toBe(-10)
    expect(bar.over).toBe(true)
  })
})

describe('resolveTripLimit', () => {
  it('prefers a typed limit', () => {
    expect(resolveTripLimit(300, 1000, 200)).toBe(300)
  })

  it('falls back to cash on hand so Planned Expenses do not read 100% on save', () => {
    expect(resolveTripLimit(Number(''), 1000, 200)).toBe(1000)
    expect(resolveTripLimit(0, 1000, 200)).toBe(1000)
  })

  it('then falls back to the Planned Expenses total, and 0 when nothing is set', () => {
    expect(resolveTripLimit(0, 0, 200)).toBe(200)
    expect(resolveTripLimit(Number.NaN, Number.NaN, 0)).toBe(0)
    expect(resolveTripLimit(-5, -5, -5)).toBe(0)
  })
})
