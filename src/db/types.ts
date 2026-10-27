/** Domain types shared across Dexie stores and UI. */

export type CategoryKind = 'expense' | 'income' | 'transfer' | 'general'

export type BudgetPeriod = 'biweekly' | 'monthly' | 'annually'

export type SubscriptionCadence = 'weekly' | 'biweekly' | 'monthly' | 'annually'

export type TransactionType = 'expense' | 'income'

export interface Category {
  id: string
  name: string
  kind: CategoryKind
  createdAt: string
}

export interface Subscription {
  id: string
  name: string
  amount: number
  cadence: SubscriptionCadence
  categoryId: string | null
  nextDueDate: string
  notes: string
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface PlannedItem {
  id: string
  label: string
  amount: number
  /** True when this amount is also a transaction, so the progress bar does not count it twice. */
  logged?: boolean
}

/** A trip / budget timeline: spend between startDate and endDate counts toward the limit. */
export interface Budget {
  id: string
  name: string
  limitAmount: number
  startDate: string
  endDate: string
  cashOnHand: number
  plannedItems: PlannedItem[]
  createdAt: string
  updatedAt: string
  /** @deprecated unused in the UI; kept so old backups and imports still load */
  period?: BudgetPeriod | null
  categoryId?: string | null
}

/** A trip removed by the retention cleanup, kept so it can be restored. */
export interface RemovedTrip {
  id: string
  name: string
  /** ISO timestamp of the automatic removal. */
  removedAt: string
  budget: Budget
}

export interface Transaction {
  id: string
  date: string
  description: string
  amount: number
  type: TransactionType
  categoryId: string | null
  subscriptionId: string | null
  createdAt: string
  updatedAt: string
}
