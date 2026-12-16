import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  NOTIFY_DB_NAME,
  loadDueBillSnapshot,
  loadSentBillDays,
  rememberSentBills,
  saveDueBillSnapshot,
} from '../src/lib/dueBillStore'

async function resetNotifyDb(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(NOTIFY_DB_NAME)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
    request.onblocked = () => resolve()
  })
}

describe('due-bill IndexedDB snapshot', () => {
  beforeEach(async () => {
    await resetNotifyDb()
  })

  it('round-trips a due-bill snapshot that survives outside Cache Storage', async () => {
    await saveDueBillSnapshot({
      today: '2026-12-16',
      permission: 'granted',
      bills: [
        {
          id: 'sub_1',
          title: 'Netflix is due today',
          body: '$15.99 · due 2026-12-16',
          dueDate: '2026-12-16',
        },
      ],
    })

    const snapshot = await loadDueBillSnapshot()
    expect(snapshot?.today).toBe('2026-12-16')
    expect(snapshot?.permission).toBe('granted')
    expect(snapshot?.bills).toHaveLength(1)
    expect(snapshot?.bills[0]?.title).toBe('Netflix is due today')
  })

  it('remembers which bills already notified on a calendar day', async () => {
    await rememberSentBills(['sub_1', 'sub_2'], '2026-12-16')
    await expect(loadSentBillDays()).resolves.toEqual({
      sub_1: '2026-12-16',
      sub_2: '2026-12-16',
    })
  })
})
