import { describe, expect, it } from 'vitest'
import type { Budget, Transaction } from '../src/db/types'
import {
  TRIP_TOAST_MS,
  budgetBars,
  describeTripMatch,
  spentInTimeline,
  timelinesForDate,
} from '../src/lib/budgetSpend'

function budget(
  partial: Partial<Budget> & Pick<Budget, 'id' | 'name' | 'limitAmount' | 'startDate' | 'endDate'>,
): Budget {
  return {
    cashOnHand: 0,
    plannedItems: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    categoryId: null,
    period: null,
    ...partial,
  }
}

function txn(
  partial: Partial<Transaction> & Pick<Transaction, 'id' | 'date' | 'description' | 'amount' | 'type'>,
): Transaction {
  return {
    categoryId: null,
    subscriptionId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  }
}

describe('budgetBars / spentInTimeline', () => {
  it('counts only expenses inside the trip start and end dates', () => {
    const trip = budget({
      id: 'beach',
      name: 'Beach',
      limitAmount: 200,
      startDate: '2026-10-10',
      endDate: '2026-10-16',
    })
    const txns = [
      txn({ id: '1', date: '2026-10-12', description: 'Dinner', amount: 40, type: 'expense' }),
      txn({ id: '2', date: '2026-10-09', description: 'Too early', amount: 99, type: 'expense' }),
      txn({ id: '3', date: '2026-10-17', description: 'Too late', amount: 99, type: 'expense' }),
      txn({ id: '4', date: '2026-10-15', description: 'Pay', amount: 200, type: 'income' }),
    ]
    expect(spentInTimeline(trip, txns)).toBe(40)
    const [bar] = budgetBars([trip], txns)
    expect(bar.spent).toBe(40)
    expect(bar.remaining).toBe(160)
    expect(bar.over).toBe(false)
    expect(bar.startDate).toBe('2026-10-10')
    expect(bar.endDate).toBe('2026-10-16')
  })

  it('flags a bar as over when spend exceeds the trip limit', () => {
    const [bar] = budgetBars(
      [budget({ id: 'tight', name: 'Tight', limitAmount: 10, startDate: '2026-10-01', endDate: '2026-10-31' })],
      [txn({ id: '1', date: '2026-10-05', description: 'Big', amount: 25, type: 'expense' })],
    )
    expect(bar.over).toBe(true)
    expect(bar.spent).toBe(25)
  })

  it('finds every trip timeline that contains a transaction date', () => {
    const beach = budget({
      id: 'beach',
      name: 'Beach',
      limitAmount: 200,
      startDate: '2026-10-10',
      endDate: '2026-10-16',
    })
    const work = budget({
      id: 'work',
      name: 'Work week',
      limitAmount: 80,
      startDate: '2026-10-12',
      endDate: '2026-10-16',
    })
    expect(timelinesForDate([beach, work], '2026-10-12').map((b) => b.id)).toEqual(['beach', 'work'])
    expect(timelinesForDate([beach, work], '2026-10-10').map((b) => b.id)).toEqual(['beach'])
    expect(timelinesForDate([beach, work], '2026-10-09')).toEqual([])
  })

  it('describes a trip-match toast and lasts four seconds', () => {
    expect(TRIP_TOAST_MS).toBe(4000)
    expect(describeTripMatch([])).toBeNull()
    expect(describeTripMatch([{ name: 'Hawaii' }])).toBe(
      'Hawaii — this transaction is in that trip timeline.',
    )
    expect(describeTripMatch([{ name: 'Hawaii' }, { name: 'Work week' }])).toBe(
      'Hawaii, Work week — this transaction is in those trip timelines.',
    )
  })
})
