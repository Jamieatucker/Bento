import { useEffect } from 'react'
import { useSubscriptions } from './useFinanceLive'
import { notifyDueBills } from '../lib/billNotifications'

/** Recheck due bills when the tray is ready and whenever the app returns to the foreground. */
export function useBillDueNotifications(ready: boolean): void {
  const subscriptions = useSubscriptions()

  useEffect(() => {
    if (!ready) return
    void notifyDueBills(subscriptions)
  }, [ready, subscriptions])

  useEffect(() => {
    if (!ready) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') void notifyDueBills(subscriptions)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [ready, subscriptions])
}
