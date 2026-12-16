import type { DueBillSnapshotItem } from './billNotifications'

/** Separate from FinanceTrackerDB so reminder metadata never rides along in money backups. */
export const NOTIFY_DB_NAME = 'BentoNotifyDB'
export const NOTIFY_DB_VERSION = 1
export const SNAPSHOT_STORE = 'snapshots'
export const SENT_STORE = 'sent'
export const SNAPSHOT_ID = 'current'

export interface DueBillSnapshot {
  id: typeof SNAPSHOT_ID
  today: string
  permission: NotificationPermission | 'unsupported'
  bills: DueBillSnapshotItem[]
}

export interface SentBillRow {
  id: string
  day: string
}

function openNotifyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(NOTIFY_DB_NAME, NOTIFY_DB_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(SNAPSHOT_STORE)) {
        database.createObjectStore(SNAPSHOT_STORE, { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains(SENT_STORE)) {
        database.createObjectStore(SENT_STORE, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('BentoNotifyDB open failed'))
  })
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'))
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'))
  })
}

/** Persist the due-bill snapshot the service worker reads after a cache clear. */
export async function saveDueBillSnapshot(
  snapshot: Omit<DueBillSnapshot, 'id'>,
): Promise<void> {
  if (typeof indexedDB === 'undefined') return
  const database = await openNotifyDb()
  try {
    const tx = database.transaction(SNAPSHOT_STORE, 'readwrite')
    tx.objectStore(SNAPSHOT_STORE).put({ id: SNAPSHOT_ID, ...snapshot })
    await transactionDone(tx)
  } finally {
    database.close()
  }
}

export async function loadDueBillSnapshot(): Promise<DueBillSnapshot | null> {
  if (typeof indexedDB === 'undefined') return null
  const database = await openNotifyDb()
  try {
    const tx = database.transaction(SNAPSHOT_STORE, 'readonly')
    const row = await requestToPromise(tx.objectStore(SNAPSHOT_STORE).get(SNAPSHOT_ID))
    await transactionDone(tx)
    return (row as DueBillSnapshot | undefined) ?? null
  } finally {
    database.close()
  }
}

export async function loadSentBillDays(): Promise<Record<string, string>> {
  if (typeof indexedDB === 'undefined') return {}
  const database = await openNotifyDb()
  try {
    const tx = database.transaction(SENT_STORE, 'readonly')
    const rows = (await requestToPromise(tx.objectStore(SENT_STORE).getAll())) as SentBillRow[]
    await transactionDone(tx)
    return Object.fromEntries(rows.map((row) => [row.id, row.day]))
  } finally {
    database.close()
  }
}

export async function rememberSentBills(ids: readonly string[], day: string): Promise<void> {
  if (typeof indexedDB === 'undefined' || ids.length === 0) return
  const database = await openNotifyDb()
  try {
    const tx = database.transaction(SENT_STORE, 'readwrite')
    const store = tx.objectStore(SENT_STORE)
    for (const id of ids) store.put({ id, day })
    await transactionDone(tx)
  } finally {
    database.close()
  }
}
