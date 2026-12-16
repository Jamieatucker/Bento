import { useEffect, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'

/** Asks before applying a waiting service worker so a refresh cannot interrupt an edit. */
export function PwaUpdateToast() {
  const [needRefresh, setNeedRefresh] = useState(false)
  const [updateSW, setUpdateSW] = useState<((reload?: boolean) => Promise<void>) | null>(null)

  useEffect(() => {
    const update = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true)
      },
    })
    setUpdateSW(() => update)
  }, [])

  if (!needRefresh) return null

  return (
    <div
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div className="flex w-full max-w-lg flex-wrap items-center gap-2 rounded-2xl border-2 border-shu bg-void px-4 py-3">
        <p className="flex-1 font-body text-lg text-ink">A new Bento version is ready.</p>
        <button
          type="button"
          className="bento-btn bento-btn-primary"
          onClick={() => void updateSW?.(true)}
        >
          Refresh
        </button>
      </div>
    </div>
  )
}
