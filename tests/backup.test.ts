import { describe, expect, it } from 'vitest'
import {
  BACKUP_VERSION,
  backupDownloadName,
  backupToJson,
  isFinanceBackup,
  parseBackupJson,
} from '../src/lib/backup'
import type { FinanceBackup } from '../src/lib/backup'

function sampleBackup(): FinanceBackup {
  return {
    version: BACKUP_VERSION,
    exportedAt: '2026-09-08T12:00:00.000Z',
    categories: [
      { id: 'cat_uncategorized', name: 'Uncategorized', kind: 'general', createdAt: '2026-01-01' },
    ],
    subscriptions: [],
    budgets: [],
    transactions: [
      {
        id: 'tx1',
        date: '2026-09-01',
        description: 'Coffee',
        amount: 4,
        type: 'expense',
        categoryId: 'cat_uncategorized',
        subscriptionId: null,
        createdAt: '2026-09-01',
        updatedAt: '2026-09-01',
      },
    ],
  }
}

describe('JSON backup helpers', () => {
  it('round-trips backup JSON and rejects invalid payloads', () => {
    const json = backupToJson(sampleBackup())
    const parsed = parseBackupJson(json)
    expect(parsed.version).toBe(1)
    expect(parsed.transactions).toHaveLength(1)
    expect(isFinanceBackup({ version: 2, categories: [] })).toBe(false)
    expect(() => parseBackupJson('{not json')).toThrow(/not valid JSON/)
    expect(() => parseBackupJson('{"version":1}')).toThrow(/missing required/)
  })

  it('names the download bento-backup-[date].json', () => {
    expect(backupDownloadName('2026-12-16T08:45:00.000Z')).toBe('bento-backup-2026-12-16.json')
  })
})
