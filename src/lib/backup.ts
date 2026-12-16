import { db } from '../db/database'
import type { Budget, Category, RemovedTrip, Subscription, Transaction } from '../db/types'
import { normalizeBudget } from './budgetNormalize'
import { nowIso } from './id'

export const BACKUP_VERSION = 1 as const

export interface FinanceBackup {
  version: typeof BACKUP_VERSION
  exportedAt: string
  categories: Category[]
  subscriptions: Subscription[]
  budgets: Budget[]
  transactions: Transaction[]
  /** Present when the snapshot includes the 30-day removed-trip bin. */
  removedTrips?: RemovedTrip[]
}

export function isFinanceBackup(value: unknown): value is FinanceBackup {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    v.version === BACKUP_VERSION &&
    typeof v.exportedAt === 'string' &&
    Array.isArray(v.categories) &&
    Array.isArray(v.subscriptions) &&
    Array.isArray(v.budgets) &&
    Array.isArray(v.transactions)
  )
}

export async function buildBackup(): Promise<FinanceBackup> {
  const [categories, subscriptions, budgets, transactions, removedTrips] = await Promise.all([
    db.categories.toArray(),
    db.subscriptions.toArray(),
    db.budgets.toArray(),
    db.transactions.toArray(),
    db.removedTrips.toArray(),
  ])
  return {
    version: BACKUP_VERSION,
    exportedAt: nowIso(),
    categories,
    subscriptions,
    budgets,
    transactions,
    removedTrips,
  }
}

export function backupToJson(backup: FinanceBackup): string {
  return `${JSON.stringify(backup, null, 2)}\n`
}

export function parseBackupJson(text: string): FinanceBackup {
  let parsed: unknown
  try {
    parsed = JSON.parse(text) as unknown
  } catch {
    throw new Error('Backup file is not valid JSON')
  }
  if (!isFinanceBackup(parsed)) {
    throw new Error('Backup JSON is missing required FinanceTracker fields (version 1)')
  }
  return parsed
}

/** Replace-all restore inside one Dexie transaction (local-only; no network). */
export async function restoreBackup(backup: FinanceBackup): Promise<void> {
  await db.transaction(
    'rw',
    db.categories,
    db.subscriptions,
    db.budgets,
    db.transactions,
    db.removedTrips,
    async () => {
      await Promise.all([
        db.transactions.clear(),
        db.subscriptions.clear(),
        db.budgets.clear(),
        db.categories.clear(),
      ])
      await db.categories.bulkPut(backup.categories)
      await db.subscriptions.bulkPut(backup.subscriptions)
      await db.budgets.bulkPut(backup.budgets.map((b) => normalizeBudget(b as Budget)))
      await db.transactions.bulkPut(backup.transactions)
      if (Array.isArray(backup.removedTrips)) {
        await db.removedTrips.clear()
        await db.removedTrips.bulkPut(backup.removedTrips)
      }
    },
  )
}

/** Download name `bento-backup-[YYYY-MM-DD].json` from the snapshot timestamp. */
export function backupDownloadName(exportedAt: string): string {
  return `bento-backup-${exportedAt.slice(0, 10)}.json`
}

export function downloadBackupFile(backup: FinanceBackup, filename?: string): void {
  const blob = new Blob([backupToJson(backup)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename ?? backupDownloadName(backup.exportedAt)
  a.click()
  URL.revokeObjectURL(url)
}
