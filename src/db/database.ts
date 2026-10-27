import Dexie, { type EntityTable } from 'dexie'
import type { Budget, Category, RemovedTrip, Subscription, Transaction } from './types'

export class FinanceDB extends Dexie {
  categories!: EntityTable<Category, 'id'>
  subscriptions!: EntityTable<Subscription, 'id'>
  budgets!: EntityTable<Budget, 'id'>
  transactions!: EntityTable<Transaction, 'id'>
  removedTrips!: EntityTable<RemovedTrip, 'id'>

  constructor() {
    super('FinanceTrackerDB')
    this.version(1).stores({
      categories: 'id, name, kind',
      subscriptions: 'id, name, categoryId, nextDueDate, active, cadence',
      budgets: 'id, name, categoryId, period, startDate',
      transactions: 'id, date, type, categoryId, subscriptionId, description',
    })
    this.version(2)
      .stores({
        categories: 'id, name, kind',
        subscriptions: 'id, name, categoryId, nextDueDate, active, cadence',
        budgets: 'id, name, startDate, endDate',
        transactions: 'id, date, type, categoryId, subscriptionId, description',
      })
      .upgrade(async (tx) => {
        const rows = await tx.table('budgets').toArray()
        for (const row of rows) {
          const start = typeof row.startDate === 'string' ? row.startDate : ''
          const end = typeof row.endDate === 'string' && row.endDate >= start ? row.endDate : start
          await tx.table('budgets').update(row.id, {
            endDate: end,
            cashOnHand: typeof row.cashOnHand === 'number' ? row.cashOnHand : 0,
            plannedItems: Array.isArray(row.plannedItems) ? row.plannedItems : [],
          })
        }
      })
    this.version(3).stores({
      categories: 'id, name, kind',
      subscriptions: 'id, name, categoryId, nextDueDate, active, cadence',
      budgets: 'id, name, startDate, endDate',
      transactions: 'id, date, type, categoryId, subscriptionId, description',
      removedTrips: 'id, removedAt, name',
    })
  }
}

export const db = new FinanceDB()
