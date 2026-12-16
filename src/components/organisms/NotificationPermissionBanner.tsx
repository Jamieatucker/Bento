import { useState } from 'react'
import {
  NOTIFY_DISMISS_KEY,
  isIosNeedingInstall,
  notificationPermission,
  notificationsSupported,
  requestBillNotificationPermission,
} from '../../lib/billNotifications'

interface NotificationPermissionBannerProps {
  onGranted: () => void
}

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(NOTIFY_DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

/** Asks for iOS/Android notification permission so due subscription bills can surface. */
export function NotificationPermissionBanner({ onGranted }: NotificationPermissionBannerProps) {
  const [hidden, setHidden] = useState(() => wasDismissed())
  const [permission, setPermission] = useState(notificationPermission)
  const iosInstallHint = isIosNeedingInstall()

  function dismiss() {
    setHidden(true)
    try {
      localStorage.setItem(NOTIFY_DISMISS_KEY, '1')
    } catch {
      /* private mode can block storage */
    }
  }

  async function allow() {
    const next = await requestBillNotificationPermission()
    setPermission(next)
    if (next === 'granted') {
      onGranted()
      dismiss()
    }
  }

  if (hidden || permission === 'granted' || permission === 'denied') return null
  if (!notificationsSupported() && !iosInstallHint) return null

  const copy = iosInstallHint
    ? 'On iPhone or iPad, add Bento to the Home Screen first, then allow notifications so you know when a subscription bill is soon due.'
    : 'Allow notifications so Bento can warn you when a subscription bill is soon due.'

  return (
    <aside
      className="mb-4 rounded-2xl border-2 border-wood/40 bg-panel px-4 py-3"
      aria-label="Bill due notifications"
    >
      <p className="font-body text-lg text-ink">{copy}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {notificationsSupported() ? (
          <button type="button" className="bento-btn bento-btn-primary" onClick={() => void allow()}>
            Allow notifications
          </button>
        ) : null}
        <button type="button" className="bento-btn border-2 border-wood text-ink" onClick={dismiss}>
          Not now
        </button>
      </div>
    </aside>
  )
}
