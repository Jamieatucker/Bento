import { describe, expect, it } from 'vitest'
import { defaultPlannedItems, plannedSlices, plannedTotal, plannedVsCash } from '../src/lib/tripPlan'

describe('trip planner math', () => {
  it('sums only positive planned amounts', () => {
    expect(
      plannedTotal([
        { amount: 40 },
        { amount: 0 },
        { amount: -5 },
        { amount: 12.5 },
      ]),
    ).toBe(52.5)
  })

  it('builds pie slices from planned items and compares them to cash', () => {
    const items = defaultPlannedItems().map((item) =>
      item.label === 'Food' ? { ...item, amount: 80 } : item.label === 'Rideshare' ? { ...item, amount: 40 } : item,
    )
    const slices = plannedSlices(items)
    expect(slices.map((s) => s.label)).toEqual(['Food', 'Rideshare'])
    expect(plannedTotal(items)).toBe(120)

    const vs = plannedVsCash(200, 120)
    expect(vs.leftover).toBe(80)
    expect(vs.over).toBe(false)
    expect(plannedVsCash(50, 120).over).toBe(true)
  })
})
