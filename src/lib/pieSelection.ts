const PREFIX = 'bento.pieSelection.'

/** sessionStorage key for one pie instance so Digest and Subscriptions stay independent. */
export function pieSelectionStorageKey(persistKey: string): string {
  return `${PREFIX}${persistKey}`
}

/** Read the last selected slice id for this chart. Returns null when storage is empty or blocked. */
export function readPieSelection(persistKey: string | undefined): string | null {
  if (!persistKey || typeof sessionStorage === 'undefined') return null
  try {
    return sessionStorage.getItem(pieSelectionStorageKey(persistKey))
  } catch {
    return null
  }
}

/** Remember or clear the selected slice for this chart. */
export function writePieSelection(persistKey: string | undefined, id: string | null): void {
  if (!persistKey || typeof sessionStorage === 'undefined') return
  try {
    const key = pieSelectionStorageKey(persistKey)
    if (id) sessionStorage.setItem(key, id)
    else sessionStorage.removeItem(key)
  } catch {
    // Private mode can block storage; in-memory selection still works for this visit.
  }
}
