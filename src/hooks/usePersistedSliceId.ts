import { useState } from 'react'
import { readPieSelection, writePieSelection } from '../lib/pieSelection'

/**
 * Keep the selected pie slice across tab unmounts. A stored id that is no
 * longer in `sliceIds` is ignored so deleted rows cannot linger in the UI.
 */
export function usePersistedSliceId(
  persistKey: string | undefined,
  sliceIds: readonly string[],
): { activeId: string | null; setActiveId: (id: string | null) => void } {
  const [activeId, setActiveIdState] = useState<string | null>(() => readPieSelection(persistKey))
  const resolvedId = activeId && sliceIds.includes(activeId) ? activeId : null

  function setActiveId(id: string | null): void {
    setActiveIdState(id)
    writePieSelection(persistKey, id)
  }

  return { activeId: resolvedId, setActiveId }
}
