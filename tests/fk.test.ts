import { describe, expect, it } from 'vitest'
import {
  assertCategoryExists,
  assertSubscriptionExists,
  clearSubscriptionLink,
  ForeignKeyError,
  reassignCategoryId,
} from '../src/lib/fk'

describe('foreign key helpers', () => {
  it('allows null category and rejects unknown ids', () => {
    const known = new Set(['cat_a'])
    expect(() => assertCategoryExists(null, known)).not.toThrow()
    expect(() => assertCategoryExists('cat_a', known)).not.toThrow()
    expect(() => assertCategoryExists('missing', known)).toThrow(ForeignKeyError)
  })

  it('validates subscription FK the same way', () => {
    const known = new Set(['sub_1'])
    expect(() => assertSubscriptionExists('', known)).not.toThrow()
    expect(() => assertSubscriptionExists('sub_1', known)).not.toThrow()
    expect(() => assertSubscriptionExists('nope', known)).toThrow(/unknown subscription/)
  })

  it('reassigns deleted category to fallback', () => {
    expect(reassignCategoryId('gone', 'gone', 'uncat')).toBe('uncat')
    expect(reassignCategoryId('keep', 'gone', 'uncat')).toBe('keep')
    expect(reassignCategoryId(null, 'gone', 'uncat')).toBeNull()
  })

  it('clears subscription links on delete', () => {
    expect(clearSubscriptionLink('sub_1', 'sub_1')).toBeNull()
    expect(clearSubscriptionLink('sub_2', 'sub_1')).toBe('sub_2')
  })
})
