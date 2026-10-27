import { describe, expect, it } from 'vitest'
import {
  budgetMatchKey,
  describeWriteResult,
  normalizeMatchName,
  subscriptionMatchKey,
  transactionMatchKey,
} from '../src/lib/importMatch'

describe('import match keys', () => {
  it('treats names as the same when only case and extra spaces differ', () => {
    expect(normalizeMatchName('  Netflix  ')).toBe('netflix')
    expect(subscriptionMatchKey('Netflix')).toBe(subscriptionMatchKey('  netflix '))
    expect(budgetMatchKey('Groceries')).toBe(budgetMatchKey('groceries'))
  })

  it('matches a transaction on date plus description, not amount', () => {
    expect(transactionMatchKey('2026-09-08', 'Coffee')).toBe(
      transactionMatchKey('2026-09-08', ' coffee '),
    )
    expect(transactionMatchKey('2026-09-08', 'Coffee')).not.toBe(
      transactionMatchKey('2026-09-09', 'Coffee'),
    )
  })

  it('describes create versus update counts for the import banner', () => {
    expect(describeWriteResult({ written: 2, created: 2, updated: 0 })).toBe('')
    expect(describeWriteResult({ written: 2, created: 0, updated: 2 })).toBe(
      ' 2 existing row(s) updated.',
    )
    expect(describeWriteResult({ written: 3, created: 1, updated: 2 })).toBe(' 1 new, 2 updated.')
  })
})
