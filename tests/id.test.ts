import { describe, expect, it } from 'vitest'
import { todayIsoDate } from '../src/lib/id'

describe('todayIsoDate', () => {
  it('returns the local calendar date, not the UTC date', () => {
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    const local = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    expect(todayIsoDate()).toBe(local)
    expect(todayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
