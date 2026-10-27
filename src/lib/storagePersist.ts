export type PersistResult = 'persisted' | 'denied' | 'unsupported'

type StorageLike = Pick<StorageManager, 'persist' | 'persisted'>

/**
 * Ask the browser to mark this origin's storage as persistent so IndexedDB is
 * not evicted as "best-effort" data. Never throws: storage still works when denied.
 */
export async function requestPersistentStorage(
  storage: StorageLike | undefined = typeof navigator !== 'undefined' ? navigator.storage : undefined,
): Promise<PersistResult> {
  if (!storage || typeof storage.persist !== 'function') return 'unsupported'
  try {
    if (typeof storage.persisted === 'function' && (await storage.persisted())) return 'persisted'
    return (await storage.persist()) ? 'persisted' : 'denied'
  } catch {
    return 'denied'
  }
}
