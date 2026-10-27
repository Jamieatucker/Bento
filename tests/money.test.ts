import { describe, expect, it } from 'vitest'
import { parseMoney, formatMoney } from '../src/lib/money'

describe('money helpers', () => {
  it('parses currency-like strings and rejects junk', () => {
    expect(parseMoney('$1,234.50')).toBe(1234.5)
    expect(parseMoney('-20')).toBe(-20)
    expect(parseMoney('')).toBeNull()
    expect(parseMoney('n/a')).toBeNull()
  })

  it('formats USD for display', () => {
    expect(formatMoney(10)).toMatch(/\$10\.00/)
  })
})
