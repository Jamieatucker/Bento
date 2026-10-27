import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/database'
import { normalizeBudget } from '../lib/budgetNormalize'

/** Shared live queries so feature pages do not each re-declare the same loaders. */
export function useCategories() {
  return useLiveQuery(() => db.categories.orderBy('name').toArray(), []) ?? []
}

export function useSubscriptions() {
  return useLiveQuery(() => db.subscriptions.orderBy('name').toArray(), []) ?? []
}

export function useBudgets() {
  const rows = useLiveQuery(() => db.budgets.orderBy('name').toArray(), []) ?? []
  return rows.map(normalizeBudget)
}

export function useRemovedTrips() {
  return useLiveQuery(() => db.removedTrips.orderBy('removedAt').reverse().toArray(), []) ?? []
}

export function useTransactions(order: 'asc' | 'desc' = 'desc') {
  return (
    useLiveQuery(async () => {
      const rows = await db.transactions.orderBy('date').toArray()
      return order === 'desc' ? rows.reverse() : rows
    }, [order]) ?? []
  )
}
