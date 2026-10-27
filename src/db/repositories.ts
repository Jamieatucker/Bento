import type { Table } from 'dexie'
import { db } from './database'
import type { Budget, Category, RemovedTrip, Subscription, Transaction } from './types'
import { normalizeBudget, normalizePlannedItems } from '../lib/budgetNormalize'
import { createId, nowIso, todayIsoDate } from '../lib/id'
import { requestPersistentStorage } from '../lib/storagePersist'
import { isRemovedTripExpired, REMOVED_TRIP_KEEP_DAYS } from '../lib/removedTrips'
import { expiredTripIds, loadTripRetentionDays, retentionCutoff } from '../lib/tripRetention'
import { addDaysIso } from '../lib/budgetPeriod'
import {
  budgetMatchKey,
  emptyWriteResult,
  subscriptionMatchKey,
  transactionMatchKey,
  type BulkWriteResult,
} from '../lib/importMatch'
import {
  assertCategoryExists,
  assertSubscriptionExists,
  clearSubscriptionLink,
  reassignCategoryId,
} from '../lib/fk'

const UNCATEGORIZED_ID = 'cat_uncategorized'

/** Stable seed IDs — required for idempotent bootstrap under React StrictMode. */
/** Categories the Subscriptions tab is expected to offer. */
export const SUBSCRIPTION_CATEGORY_NAMES = [
  'Housing',
  'Transport',
  'Food',
  'Insurance',
  'Other',
] as const

export const SEED_CATEGORIES: Omit<Category, 'createdAt'>[] = [
  { id: UNCATEGORIZED_ID, name: 'Uncategorized', kind: 'general' },
  { id: 'cat_housing', name: 'Housing', kind: 'expense' },
  { id: 'cat_food', name: 'Food', kind: 'expense' },
  { id: 'cat_transport', name: 'Transport', kind: 'expense' },
  { id: 'cat_insurance', name: 'Insurance', kind: 'expense' },
  { id: 'cat_other', name: 'Other', kind: 'expense' },
  { id: 'cat_subscriptions', name: 'Subscriptions', kind: 'expense' },
  { id: 'cat_income', name: 'Income', kind: 'income' },
]

export function getUncategorizedId(): string {
  return UNCATEGORIZED_ID
}

let seedInflight: Promise<void> | null = null

/**
 * Idempotent category seed. Concurrent callers share one in-flight promise
 * so StrictMode double-mount cannot race two bulkAdds on the same keys.
 */
export async function ensureSeedCategories(): Promise<void> {
  if (seedInflight) return seedInflight

  seedInflight = (async () => {
    const stamp = nowIso()
    await db.transaction('rw', db.categories, async () => {
      const existing = await db.categories.toArray()
      const byId = new Set(existing.map((c) => c.id))
      const byName = new Set(existing.map((c) => categoryKey(c.name)))
      for (const seed of SEED_CATEGORIES) {
        if (byId.has(seed.id) || byName.has(categoryKey(seed.name))) continue
        await db.categories.add({ ...seed, createdAt: stamp })
        byId.add(seed.id)
        byName.add(categoryKey(seed.name))
      }
    })
  })()

  try {
    await seedInflight
  } catch (err) {
    seedInflight = null
    throw err
  }
}

async function categoryIdSet(): Promise<Set<string>> {
  const all = await db.categories.toArray()
  return new Set(all.map((c) => c.id))
}

async function subscriptionIdSet(): Promise<Set<string>> {
  const all = await db.subscriptions.toArray()
  return new Set(all.map((s) => s.id))
}

/** Rows per `bulkAdd` transaction — bounds memory and quota blast radius. */
export const BULK_CHUNK_SIZE = 500

export type BulkProgress = (written: number, total: number) => void

function asQuotaAwareError(err: unknown, written: number): Error {
  const name = err instanceof Error ? err.name : ''
  if (name === 'QuotaExceededError' || /quota/i.test(String(err))) {
    return new Error(
      `Storage quota exceeded after writing ${written} row(s). Free device storage or split the file, then re-import the rest.`,
    )
  }
  return err instanceof Error ? err : new Error(String(err))
}

/**
 * Write in bounded chunks: one huge `bulkAdd` can blow the IndexedDB quota and
 * lose the whole batch, whereas chunks keep earlier rows committed and let the
 * UI report progress.
 */
async function bulkPutChunked<T>(
  table: Table<T, string>,
  rows: T[],
  onProgress?: BulkProgress,
): Promise<number> {
  let written = 0
  for (let i = 0; i < rows.length; i += BULK_CHUNK_SIZE) {
    const chunk = rows.slice(i, i + BULK_CHUNK_SIZE)
    try {
      await table.bulkPut(chunk)
    } catch (err) {
      throw asQuotaAwareError(err, written)
    }
    written += chunk.length
    onProgress?.(written, rows.length)
  }
  return written
}

/** Case- and whitespace-insensitive key for matching category names. */
export function categoryKey(name: string): string {
  return name.trim().toLowerCase()
}

export const categoriesRepo = {
  async list(): Promise<Category[]> {
    return db.categories.orderBy('name').toArray()
  },

  async add(name: string, kind: Category['kind'] = 'expense'): Promise<string> {
    const id = createId()
    await db.categories.add({ id, name: name.trim(), kind, createdAt: nowIso() })
    return id
  },

  /**
   * Resolve imported category names to IDs, creating any that don't exist yet.
   * Returns a map keyed by `categoryKey(name)`.
   */
  async ensureMany(
    names: (string | null | undefined)[],
    kind: Category['kind'] = 'expense',
  ): Promise<Map<string, string>> {
    const resolved = new Map<string, string>()
    const wanted = new Map<string, string>()
    for (const raw of names) {
      const name = raw?.trim()
      // First spelling wins so "Streaming" isn't renamed by a later "streaming".
      if (name && !wanted.has(categoryKey(name))) wanted.set(categoryKey(name), name)
    }
    if (wanted.size === 0) return resolved

    await db.transaction('rw', db.categories, async () => {
      const existing = await db.categories.toArray()
      const byKey = new Map(existing.map((c) => [categoryKey(c.name), c.id]))
      const stamp = nowIso()
      const created: Category[] = []

      for (const [key, name] of wanted) {
        const hit = byKey.get(key)
        if (hit) {
          resolved.set(key, hit)
          continue
        }
        const id = createId()
        created.push({ id, name, kind, createdAt: stamp })
        resolved.set(key, id)
      }

      if (created.length > 0) await db.categories.bulkAdd(created)
    })

    return resolved
  },

  async remove(id: string): Promise<void> {
    if (id === UNCATEGORIZED_ID) {
      throw new Error('Cannot delete the Uncategorized category')
    }
    await db.transaction(
      'rw',
      db.categories,
      db.subscriptions,
      db.budgets,
      db.transactions,
      async () => {
        const subs = await db.subscriptions.toArray()
        const budgets = await db.budgets.toArray()
        const txs = await db.transactions.toArray()
        await Promise.all([
          ...subs.map((s) =>
            db.subscriptions.update(s.id, {
              categoryId: reassignCategoryId(s.categoryId, id, UNCATEGORIZED_ID),
            }),
          ),
          ...budgets.map((b) =>
            db.budgets.update(b.id, {
              categoryId: reassignCategoryId(b.categoryId ?? null, id, UNCATEGORIZED_ID),
            }),
          ),
          ...txs.map((t) =>
            db.transactions.update(t.id, {
              categoryId: reassignCategoryId(t.categoryId, id, UNCATEGORIZED_ID),
            }),
          ),
        ])
        await db.categories.delete(id)
      },
    )
  },
}

export const subscriptionsRepo = {
  async list(): Promise<Subscription[]> {
    return db.subscriptions.orderBy('name').toArray()
  },

  async upsert(
    input: Omit<Subscription, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ): Promise<string> {
    const cats = await categoryIdSet()
    assertCategoryExists(input.categoryId, cats)
    const stamp = nowIso()
    if (input.id) {
      await db.subscriptions.update(input.id, { ...input, updatedAt: stamp })
      return input.id
    }
    const id = createId()
    await db.subscriptions.add({
      ...input,
      id,
      createdAt: stamp,
      updatedAt: stamp,
    })
    return id
  },

  async remove(id: string): Promise<void> {
    await db.transaction('rw', db.subscriptions, db.transactions, async () => {
      const txs = await db.transactions.where('subscriptionId').equals(id).toArray()
      await Promise.all(
        txs.map((t) =>
          db.transactions.update(t.id, {
            subscriptionId: clearSubscriptionLink(t.subscriptionId, id),
          }),
        ),
      )
      await db.subscriptions.delete(id)
    })
  },

  /** Patch a subset of fields (used by inline date edits). */
  async update(
    id: string,
    patch: Partial<Omit<Subscription, 'id' | 'createdAt'>>,
  ): Promise<void> {
    if (patch.categoryId !== undefined) {
      assertCategoryExists(patch.categoryId, await categoryIdSet())
    }
    await db.subscriptions.update(id, { ...patch, updatedAt: nowIso() })
  },

  async bulkAdd(
    drafts: Omit<Subscription, 'id' | 'createdAt' | 'updatedAt'>[],
    onProgress?: BulkProgress,
  ): Promise<BulkWriteResult> {
    const cats = await categoryIdSet()
    const stamp = nowIso()
    const existing = await db.subscriptions.toArray()
    const byKey = new Map(existing.map((s) => [subscriptionMatchKey(s.name), s]))
    const result = emptyWriteResult()
    const rows: Subscription[] = []

    for (const d of drafts) {
      assertCategoryExists(d.categoryId, cats)
      const key = subscriptionMatchKey(d.name)
      const hit = byKey.get(key)
      if (hit) {
        const next = { ...hit, ...d, id: hit.id, createdAt: hit.createdAt, updatedAt: stamp }
        rows.push(next)
        byKey.set(key, next)
        result.updated += 1
      } else {
        const next = { ...d, id: createId(), createdAt: stamp, updatedAt: stamp }
        rows.push(next)
        byKey.set(key, next)
        result.created += 1
      }
    }

    result.written = await bulkPutChunked(db.subscriptions, rows, onProgress)
    return result
  },
}

function completeBudgetDraft(
  input: Omit<Budget, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): Omit<Budget, 'id' | 'createdAt' | 'updatedAt'> & { id?: string } {
  const start = input.startDate
  const end = input.endDate && input.endDate >= start ? input.endDate : start
  return {
    ...input,
    startDate: start,
    endDate: end,
    cashOnHand: Number.isFinite(input.cashOnHand) ? input.cashOnHand : 0,
    plannedItems: normalizePlannedItems(input.plannedItems),
    categoryId: input.categoryId ?? null,
    period: input.period ?? null,
  }
}

export const budgetsRepo = {
  async list(): Promise<Budget[]> {
    const rows = await db.budgets.orderBy('name').toArray()
    return rows.map(normalizeBudget)
  },

  async upsert(
    input: Omit<Budget, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ): Promise<string> {
    const draft = completeBudgetDraft(input)
    const cats = await categoryIdSet()
    assertCategoryExists(draft.categoryId, cats)
    const stamp = nowIso()
    if (draft.id) {
      await db.budgets.update(draft.id, { ...draft, updatedAt: stamp })
      return draft.id
    }
    const id = createId()
    await db.budgets.add({
      ...draft,
      id,
      createdAt: stamp,
      updatedAt: stamp,
    })
    return id
  },

  async remove(id: string): Promise<void> {
    await db.budgets.delete(id)
  },

  /**
   * Move trips past the retention window into `removedTrips`, then drop archive
   * rows older than `REMOVED_TRIP_KEEP_DAYS`. The `endDate` index limits the
   * read to candidates. Blank end dates fall through that range and are checked
   * against the start date. Returns how many trips were archived.
   */
  async purgeExpired(
    today: string = todayIsoDate(),
    retentionDays: number = loadTripRetentionDays(),
  ): Promise<number> {
    const cutoff = retentionCutoff(today, retentionDays)
    const archiveBefore = addDaysIso(today, -REMOVED_TRIP_KEEP_DAYS)
    return db.transaction('rw', db.budgets, db.removedTrips, async () => {
      const candidates = await db.budgets.where('endDate').below(cutoff).toArray()
      const expired = candidates
        .map(normalizeBudget)
        .filter((row) => expiredTripIds([row], today, retentionDays).includes(row.id))
      if (expired.length > 0) {
        const removedAt = nowIso()
        const archived: RemovedTrip[] = expired.map((budget) => ({
          id: budget.id,
          name: budget.name,
          removedAt,
          budget,
        }))
        await db.removedTrips.bulkPut(archived)
        await db.budgets.bulkDelete(expired.map((row) => row.id))
      }
      const stale = await db.removedTrips.where('removedAt').below(archiveBefore).toArray()
      const forgotten = stale.filter((row) => isRemovedTripExpired(row.removedAt, today))
      if (forgotten.length > 0) {
        await db.removedTrips.bulkDelete(forgotten.map((row) => row.id))
      }
      return expired.length
    })
  },

  /** Patch a subset of fields (used by inline date edits). */
  async update(id: string, patch: Partial<Omit<Budget, 'id' | 'createdAt'>>): Promise<void> {
    if (patch.categoryId !== undefined) {
      assertCategoryExists(patch.categoryId, await categoryIdSet())
    }
    await db.budgets.update(id, { ...patch, updatedAt: nowIso() })
  },

  async bulkAdd(
    drafts: Omit<Budget, 'id' | 'createdAt' | 'updatedAt'>[],
    onProgress?: BulkProgress,
  ): Promise<BulkWriteResult> {
    const cats = await categoryIdSet()
    const stamp = nowIso()
    const existing = await db.budgets.toArray()
    const byKey = new Map(existing.map((b) => [budgetMatchKey(b.name), b]))
    const result = emptyWriteResult()
    const rows: Budget[] = []

    for (const raw of drafts) {
      const d = completeBudgetDraft(raw)
      assertCategoryExists(d.categoryId, cats)
      const key = budgetMatchKey(d.name)
      const hit = byKey.get(key)
      if (hit) {
        const next = normalizeBudget({
          ...hit,
          ...d,
          id: hit.id,
          createdAt: hit.createdAt,
          updatedAt: stamp,
        })
        rows.push(next)
        byKey.set(key, next)
        result.updated += 1
      } else {
        const next = normalizeBudget({
          ...d,
          id: createId(),
          createdAt: stamp,
          updatedAt: stamp,
        })
        rows.push(next)
        byKey.set(key, next)
        result.created += 1
      }
    }

    result.written = await bulkPutChunked(db.budgets, rows, onProgress)
    return result
  },
}

export const removedTripsRepo = {
  async list(): Promise<RemovedTrip[]> {
    return db.removedTrips.orderBy('removedAt').reverse().toArray()
  },

  /** Put the trip back on the Trip Budgets tab and drop the archive row. */
  async restore(id: string): Promise<void> {
    await db.transaction('rw', db.budgets, db.removedTrips, async () => {
      const row = await db.removedTrips.get(id)
      if (!row) return
      await db.budgets.put(normalizeBudget(row.budget))
      await db.removedTrips.delete(id)
    })
  },

  /** Drop an archive row before the 30 days are up. */
  async forget(id: string): Promise<void> {
    await db.removedTrips.delete(id)
  },
}

export const transactionsRepo = {
  async list(): Promise<Transaction[]> {
    return db.transactions.orderBy('date').reverse().toArray()
  },

  async upsert(
    input: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ): Promise<string> {
    const cats = await categoryIdSet()
    const subs = await subscriptionIdSet()
    assertCategoryExists(input.categoryId, cats)
    assertSubscriptionExists(input.subscriptionId, subs)
    const stamp = nowIso()
    if (input.id) {
      await db.transactions.update(input.id, { ...input, updatedAt: stamp })
      return input.id
    }
    const id = createId()
    await db.transactions.add({
      ...input,
      id,
      createdAt: stamp,
      updatedAt: stamp,
    })
    return id
  },

  /** Patch a subset of fields (used by inline date edits). */
  async update(
    id: string,
    patch: Partial<Omit<Transaction, 'id' | 'createdAt'>>,
  ): Promise<void> {
    if (patch.categoryId !== undefined) {
      assertCategoryExists(patch.categoryId, await categoryIdSet())
    }
    if (patch.subscriptionId !== undefined) {
      assertSubscriptionExists(patch.subscriptionId, await subscriptionIdSet())
    }
    await db.transactions.update(id, { ...patch, updatedAt: nowIso() })
  },

  async bulkAdd(
    drafts: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>[],
    onProgress?: BulkProgress,
  ): Promise<BulkWriteResult> {
    const cats = await categoryIdSet()
    const subs = await subscriptionIdSet()
    const stamp = nowIso()
    const existing = await db.transactions.toArray()
    const byKey = new Map(
      existing.map((t) => [transactionMatchKey(t.date, t.description), t]),
    )
    const result = emptyWriteResult()
    const rows: Transaction[] = []

    for (const d of drafts) {
      assertCategoryExists(d.categoryId, cats)
      assertSubscriptionExists(d.subscriptionId, subs)
      const key = transactionMatchKey(d.date, d.description)
      const hit = byKey.get(key)
      if (hit) {
        const next = { ...hit, ...d, id: hit.id, createdAt: hit.createdAt, updatedAt: stamp }
        rows.push(next)
        byKey.set(key, next)
        result.updated += 1
      } else {
        const next = { ...d, id: createId(), createdAt: stamp, updatedAt: stamp }
        rows.push(next)
        byKey.set(key, next)
        result.created += 1
      }
    }

    result.written = await bulkPutChunked(db.transactions, rows, onProgress)
    return result
  },

  async remove(id: string): Promise<void> {
    await db.transactions.delete(id)
  },
}

/** Expiry cleanup must never block the app from opening. */
export async function purgeExpiredTripsSafely(today?: string): Promise<number> {
  try {
    return await budgetsRepo.purgeExpired(today)
  } catch (err) {
    console.warn('Could not remove finished trips', err)
    return 0
  }
}

let bootstrapOnce: Promise<void> | null = null

export async function bootstrapDb(): Promise<void> {
  if (!bootstrapOnce) {
    bootstrapOnce = (async () => {
      void requestPersistentStorage()
      await ensureSeedCategories()
      await purgeExpiredTripsSafely()
    })().catch((err) => {
      bootstrapOnce = null
      throw err
    })
  }
  return bootstrapOnce
}
