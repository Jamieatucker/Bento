/**
 * Pure foreign-key helpers (IndexedDB cannot enforce SQL FKs).
 * Repositories call these inside Dexie transactions.
 */

export class ForeignKeyError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ForeignKeyError'
  }
}

export function assertCategoryExists(
  categoryId: string | null | undefined,
  knownIds: Set<string>,
  field = 'categoryId',
): void {
  if (categoryId == null || categoryId === '') return
  if (!knownIds.has(categoryId)) {
    throw new ForeignKeyError(`${field} references unknown category: ${categoryId}`)
  }
}

export function assertSubscriptionExists(
  subscriptionId: string | null | undefined,
  knownIds: Set<string>,
): void {
  if (subscriptionId == null || subscriptionId === '') return
  if (!knownIds.has(subscriptionId)) {
    throw new ForeignKeyError(`subscriptionId references unknown subscription: ${subscriptionId}`)
  }
}

/** When a category is removed, dependents should point at fallbackId (Uncategorized). */
export function reassignCategoryId(
  current: string | null,
  deletedId: string,
  fallbackId: string,
): string | null {
  if (current === deletedId) return fallbackId
  return current
}

export function clearSubscriptionLink(
  current: string | null,
  deletedSubscriptionId: string,
): string | null {
  if (current === deletedSubscriptionId) return null
  return current
}
