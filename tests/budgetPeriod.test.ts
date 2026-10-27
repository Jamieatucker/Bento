import { describe, expect, it } from 'vitest'
import {
  budgetUtilization,
  isDateInWindow,
  rangesOverlap,
  resolveBudgetWindow,
} from '../src/lib/budgetPeriod'

describe('budget period windows', () => {
  it('resolves a biweekly window containing the reference date', () => {
    const window = resolveBudgetWindow('biweekly', '2026-01-01', '2026-01-20')
    expect(window.start).toBe('2026-01-15')
    expect(window.end).toBe('2026-01-28')
    expect(isDateInWindow('2026-01-20', window)).toBe(true)
    expect(isDateInWindow('2026-01-14', window)).toBe(false)
  })

  it('resolves monthly windows from an anchor day', () => {
    const window = resolveBudgetWindow('monthly', '2026-01-15', '2026-03-20')
    expect(window.start).toBe('2026-03-15')
    expect(window.end).toBe('2026-04-14')
  })

  it('resolves annual windows', () => {
    const window = resolveBudgetWindow('annually', '2025-06-01', '2026-07-01')
    expect(window.start).toBe('2026-06-01')
    expect(window.end).toBe('2027-05-31')
  })

  it('detects overlapping date ranges', () => {
    expect(
      rangesOverlap({ start: '2026-10-10', end: '2026-10-16' }, { start: '2026-10-15', end: '2026-10-20' }),
    ).toBe(true)
    expect(
      rangesOverlap({ start: '2026-10-10', end: '2026-10-16' }, { start: '2026-10-17', end: '2026-10-20' }),
    ).toBe(false)
  })

  it('computes utilization with zero-limit edge case', () => {
    expect(budgetUtilization(50, 100)).toBe(0.5)
    expect(budgetUtilization(0, 0)).toBe(0)
    expect(budgetUtilization(10, 0)).toBe(1)
  })
})
