import { useEffect, useState } from 'react'

export function OfflineBadge() {
  const [online, setOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  return (
    <span
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-wood/50 px-3 py-1.5 font-body text-base font-semibold text-shu"
      role="status"
      title={
        online
          ? 'Network available — data still stored only on this device'
          : 'Offline mode — all features remain available'
      }
    >
      <span
        className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-shu' : 'bg-grey animate-pulse'}`}
        aria-hidden
      />
      {online ? 'Online · local database' : 'offline · local db'}
    </span>
  )
}
