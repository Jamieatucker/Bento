import { describe, expect, it } from 'vitest'
import {
  billDueTitle,
  calendarDaysUntil,
  subscriptionsDueSoon,
} from '../src/lib/subscriptionDue'

const today = '2026-12-16'

function sub(
  partial: Partial<{
    id: string
    name: string
    amount: number
    active: boolean
    nextDueDate: string
  }> = {},
) {
  return {
    id: partial.id ?? 'sub_1',
    name: partial.name ?? 'Netflix',
    amount: partial.amount ?? 15.99,
    active: partial.active ?? true,
    nextDueDate: partial.nextDueDate ?? today,
  }
}

describe('subscription due-soon alerts', () => {
  it('counts whole local calendar days until the due date', () => {
    expect(calendarDaysUntil('2026-12-19', today)).toBe(3)
    expect(calendarDaysUntil('2026-12-15', today)).toBe(-1)
    expect(calendarDaysUntil('not-a-date', today)).toBeNull()
  })

  it('includes overdue, today, and bills due within three days', () => {
    const alerts = subscriptionsDueSoon(
      [
        sub({ id: 'a', name: 'Phone', nextDueDate: '2026-12-14' }),
        sub({ id: 'b', name: 'Rent', nextDueDate: today }),
        sub({ id: 'c', name: 'Gym', nextDueDate: '2026-12-18' }),
        sub({ id: 'd', name: 'Later', nextDueDate: '2026-12-21' }),
        sub({ id: 'e', name: 'Paused', active: false, nextDueDate: today }),
      ],
      today,
    )

    expect(alerts.map((row) => row.id)).toEqual(['a', 'b', 'c'])
    expect(alerts.map((row) => row.kind)).toEqual(['overdue', 'today', 'soon'])
  })

  it('writes a plain-language title for each due kind', () => {
    const [overdue] = subscriptionsDueSoon([sub({ nextDueDate: '2026-12-10', name: 'Phone' })], today)
    const [dueToday] = subscriptionsDueSoon([sub({ name: 'Rent' })], today)
    const [tomorrow] = subscriptionsDueSoon([sub({ nextDueDate: '2026-12-17', name: 'Gym' })], today)
    const [soon] = subscriptionsDueSoon([sub({ nextDueDate: '2026-12-19', name: 'Cloud' })], today)

    expect(billDueTitle(overdue!)).toBe('Phone is overdue')
    expect(billDueTitle(dueToday!)).toBe('Rent is due today')
    expect(billDueTitle(tomorrow!)).toBe('Gym is due tomorrow')
    expect(billDueTitle(soon!)).toBe('Cloud is due in 3 days')
  })
})
