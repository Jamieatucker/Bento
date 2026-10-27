import { describe, expect, it } from 'vitest'
import {
  SEED_CATEGORIES,
  SUBSCRIPTION_CATEGORY_NAMES,
  getUncategorizedId,
} from '../src/db/repositories'

describe('seed categories', () => {
  it('uses stable unique ids so StrictMode remounts cannot collide on bulkAdd', () => {
    const ids = SEED_CATEGORIES.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain(getUncategorizedId())
    expect(ids.every((id) => id.startsWith('cat_'))).toBe(true)
  })

  it('includes Housing, Transport, Food, Insurance, and Other for subscriptions', () => {
    const names = SEED_CATEGORIES.map((c) => c.name)
    for (const name of SUBSCRIPTION_CATEGORY_NAMES) {
      expect(names).toContain(name)
    }
  })
})
