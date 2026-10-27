import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db/database'
import {
  budgetsRepo,
  BULK_CHUNK_SIZE,
  categoriesRepo,
  categoryKey,
  getUncategorizedId,
  SEED_CATEGORIES,
  subscriptionsRepo,
  transactionsRepo,
} from '../src/db/repositories'
import {
  mapSheetForTarget,
  mapSheetToBudgets,
  mapSheetToSubscriptions,
  mapSheetToTransactions,
  parseDelimitedText,
} from '../src/lib/spreadsheetParse'

const TODAY = '2026-09-08'

/** Fresh DB with only the default categories, independent of the memoized bootstrap. */
async function resetDb() {
  await db.open()
  await db.transaction(
    'rw',
    db.categories,
    db.subscriptions,
    db.budgets,
    db.transactions,
    async () => {
      await Promise.all([
        db.transactions.clear(),
        db.subscriptions.clear(),
        db.budgets.clear(),
        db.categories.clear(),
      ])
      await db.categories.bulkAdd(
        SEED_CATEGORIES.map((c) => ({ ...c, createdAt: new Date().toISOString() })),
      )
    },
  )
}

/** End-to-end: messy sheet → mapped drafts → IndexedDB → inline date edit. */
describe('import pipeline', () => {
  beforeEach(resetDb)

  it('commits transactions from a sheet with no date column, then edits the date', async () => {
    const sheet = parseDelimitedText('Item,Cost\nCoffee,4.50\nBagel,3.25', 'csv')
    const { drafts } = mapSheetToTransactions(sheet, TODAY)
    const written = await transactionsRepo.bulkAdd(
      drafts.map(({ categoryName: _ignored, ...d }) => ({
        ...d,
        categoryId: getUncategorizedId(),
        subscriptionId: null,
      })),
    )
    expect(written.written).toBe(2)
    expect(written.created).toBe(2)

    const rows = await transactionsRepo.list()
    expect(rows.every((r) => r.date === TODAY)).toBe(true)

    await transactionsRepo.update(rows[0].id, { date: '2026-01-15' })
    const updated = await db.transactions.get(rows[0].id)
    expect(updated?.date).toBe('2026-01-15')
    expect(updated?.description).toBe(rows[0].description)
  })

  it('commits subscriptions and budgets and allows editing their dates', async () => {
    const subs = mapSheetToSubscriptions(
      parseDelimitedText('Subscription,Monthly Cost\nHulu,17.99', 'csv'),
      TODAY,
    )
    await subscriptionsRepo.bulkAdd(
      subs.drafts.map(({ categoryName: _ignored, ...d }) => ({
        ...d,
        categoryId: getUncategorizedId(),
      })),
    )
    const [sub] = await subscriptionsRepo.list()
    expect(sub.nextDueDate).toBe(TODAY)
    await subscriptionsRepo.update(sub.id, { nextDueDate: '2026-12-01' })
    expect((await db.subscriptions.get(sub.id))?.nextDueDate).toBe('2026-12-01')

    const budgets = mapSheetToBudgets(
      parseDelimitedText('Category,Limit\nGroceries,400', 'csv'),
      TODAY,
    )
    await budgetsRepo.bulkAdd(
      budgets.drafts.map(({ categoryName: _ignored, ...d }) => ({
        ...d,
        categoryId: null,
        cashOnHand: 0,
        plannedItems: [],
      })),
    )
    const [budget] = await budgetsRepo.list()
    expect(budget.startDate).toBe(TODAY)
    await budgetsRepo.update(budget.id, { startDate: '2026-02-01' })
    expect((await db.budgets.get(budget.id))?.startDate).toBe('2026-02-01')
  })

  it('rejects an update that points at a missing category', async () => {
    await subscriptionsRepo.bulkAdd([
      {
        name: 'Test',
        amount: 1,
        cadence: 'monthly',
        nextDueDate: TODAY,
        notes: '',
        active: true,
        categoryId: getUncategorizedId(),
      },
    ])
    const [sub] = await subscriptionsRepo.list()
    await expect(subscriptionsRepo.update(sub.id, { categoryId: 'nope' })).rejects.toThrow()
  })

  it('edits an existing subscription in place by id', async () => {
    const id = await subscriptionsRepo.upsert({
      name: 'Hulu',
      amount: 10,
      cadence: 'monthly',
      nextDueDate: TODAY,
      notes: '',
      active: true,
      categoryId: getUncategorizedId(),
    })
    await subscriptionsRepo.upsert({
      id,
      name: 'Hulu Plus',
      amount: 18,
      cadence: 'annually',
      nextDueDate: '2026-12-01',
      notes: 'family',
      active: true,
      categoryId: getUncategorizedId(),
    })
    const rows = await subscriptionsRepo.list()
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      id,
      name: 'Hulu Plus',
      amount: 18,
      cadence: 'annually',
      notes: 'family',
    })
  })
})

describe('category resolution', () => {
  beforeEach(resetDb)

  it('matches existing categories case-insensitively and creates unseen ones', async () => {
    const before = await categoriesRepo.list()
    const map = await categoriesRepo.ensureMany(['  food  ', 'Streaming', 'streaming', null, ''])

    expect(map.get(categoryKey('Food'))).toBe(
      before.find((c) => c.name === 'Food')?.id,
    )
    expect(map.size).toBe(2)

    const after = await categoriesRepo.list()
    expect(after).toHaveLength(before.length + 1)
    expect(after.find((c) => c.name === 'Streaming')).toBeTruthy()
  })

  it('links imported rows to the category named in the sheet', async () => {
    const sheet = parseDelimitedText(
      'Date,Category,Amount\n2026-09-02,Groceries,54.20\n2026-09-03,Food,12.00',
      'csv',
    )
    const mapping = mapSheetForTarget(sheet, 'transactions', TODAY)
    const names: (string | null)[] = []
    for (const d of mapping.drafts) names.push(d.categoryName)
    const catMap = await categoriesRepo.ensureMany(names)

    if (mapping.target !== 'transactions') throw new Error('unexpected target')
    await transactionsRepo.bulkAdd(
      mapping.drafts.map(({ categoryName, ...d }) => ({
        ...d,
        categoryId: (categoryName ? catMap.get(categoryKey(categoryName)) : null) ?? getUncategorizedId(),
        subscriptionId: null,
      })),
    )

    const cats = await categoriesRepo.list()
    const groceries = cats.find((c) => c.name === 'Groceries')
    const food = cats.find((c) => c.name === 'Food')
    const rows = await transactionsRepo.list()

    expect(groceries).toBeTruthy()
    expect(rows.find((r) => r.amount === 54.2)?.categoryId).toBe(groceries?.id)
    expect(rows.find((r) => r.amount === 12)?.categoryId).toBe(food?.id)
    expect(rows.some((r) => r.categoryId === getUncategorizedId())).toBe(false)
  })
})

describe('chunked bulk writes', () => {
  beforeEach(resetDb)

  it('writes more rows than one chunk and reports progress per chunk', async () => {
    const total = BULK_CHUNK_SIZE * 2 + 25
    const drafts = Array.from({ length: total }, (_, i) => ({
      date: TODAY,
      description: `Row ${i}`,
      amount: i + 1,
      type: 'expense' as const,
      categoryId: getUncategorizedId(),
      subscriptionId: null,
    }))

    const seen: number[] = []
    const written = await transactionsRepo.bulkAdd(drafts, (done, all) => {
      expect(all).toBe(total)
      seen.push(done)
    })

    expect(written.written).toBe(total)
    expect(written.created).toBe(total)
    expect(await db.transactions.count()).toBe(total)
    expect(seen).toEqual([BULK_CHUNK_SIZE, BULK_CHUNK_SIZE * 2, total])
  })
})

describe('import replaces matching rows', () => {
  beforeEach(resetDb)

  it('updates a subscription with the same name instead of duplicating it', async () => {
    const first = await subscriptionsRepo.bulkAdd([
      {
        name: 'Netflix',
        amount: 15.99,
        cadence: 'monthly',
        nextDueDate: TODAY,
        notes: 'old',
        active: true,
        categoryId: getUncategorizedId(),
      },
    ])
    expect(first.created).toBe(1)

    const second = await subscriptionsRepo.bulkAdd([
      {
        name: '  netflix ',
        amount: 22.99,
        cadence: 'annually',
        nextDueDate: '2026-12-01',
        notes: 'renewed',
        active: true,
        categoryId: getUncategorizedId(),
      },
    ])
    expect(second.updated).toBe(1)
    expect(second.created).toBe(0)
    expect(await db.subscriptions.count()).toBe(1)

    const [row] = await subscriptionsRepo.list()
    expect(row.amount).toBe(22.99)
    expect(row.cadence).toBe('annually')
    expect(row.notes).toBe('renewed')
    expect(row.nextDueDate).toBe('2026-12-01')
  })

  it('updates a transaction with the same date and description', async () => {
    await transactionsRepo.bulkAdd([
      {
        date: TODAY,
        description: 'Coffee',
        amount: 4.5,
        type: 'expense',
        categoryId: getUncategorizedId(),
        subscriptionId: null,
      },
    ])
    const again = await transactionsRepo.bulkAdd([
      {
        date: TODAY,
        description: 'coffee',
        amount: 5.25,
        type: 'expense',
        categoryId: getUncategorizedId(),
        subscriptionId: null,
      },
    ])
    expect(again.updated).toBe(1)
    expect(await db.transactions.count()).toBe(1)
    expect((await transactionsRepo.list())[0].amount).toBe(5.25)
  })

  it('updates a budget with the same name', async () => {
    await budgetsRepo.bulkAdd([
      {
        name: 'Groceries',
        limitAmount: 400,
        startDate: TODAY,
        endDate: TODAY,
        cashOnHand: 0,
        plannedItems: [],
        categoryId: null,
      },
    ])
    const again = await budgetsRepo.bulkAdd([
      {
        name: 'groceries',
        limitAmount: 500,
        startDate: '2026-02-01',
        endDate: '2026-02-08',
        cashOnHand: 0,
        plannedItems: [],
        categoryId: null,
      },
    ])
    expect(again.updated).toBe(1)
    expect(await db.budgets.count()).toBe(1)
    const [row] = await budgetsRepo.list()
    expect(row.limitAmount).toBe(500)
    expect(row.endDate).toBe('2026-02-08')
  })
})
