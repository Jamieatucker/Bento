import type { Subscription } from '../db/types'
import {
  loadSentBillDays,
  rememberSentBills,
  saveDueBillSnapshot,
} from './dueBillStore'
import { formatMoney } from './money'
import { todayIsoDate } from './id'
import {
  billDueTitle,
  subscriptionsDueSoon,
  type BillDueAlert,
} from './subscriptionDue'

export const NOTIFY_DISMISS_KEY = 'bento.notify.dismissed'
export const NOTIFY_SENT_KEY = 'bento.notify.sent'
const PERIODIC_TAG = 'bento-bills-due'
const SYNC_TAG = 'bento-bills-due'

export interface DueBillSnapshotItem {
  id: string
  title: string
  body: string
  dueDate: string
}

interface PeriodicSyncManager {
  register: (tag: string, options?: { minInterval?: number }) => Promise<void>
}

interface SyncManager {
  register: (tag: string) => Promise<void>
}

function legacySentMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(NOTIFY_SENT_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    return parsed as Record<string, string>
  } catch {
    return {}
  }
}

async function sentMap(): Promise<Record<string, string>> {
  const stored = await loadSentBillDays()
  if (Object.keys(stored).length > 0) return stored
  return legacySentMap()
}

async function rememberSent(ids: string[], today: string): Promise<void> {
  await rememberSentBills(ids, today)
  const next = { ...legacySentMap() }
  for (const id of ids) next[id] = today
  try {
    localStorage.setItem(NOTIFY_SENT_KEY, JSON.stringify(next))
  } catch {
    /* private mode can block storage */
  }
}

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  if (!notificationsSupported()) return 'unsupported'
  return Notification.permission
}

/** iOS only exposes Notifications after the site is installed to the Home Screen. */
export function isIosNeedingInstall(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const standalone =
    ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone)) ||
    window.matchMedia('(display-mode: standalone)').matches
  return iOS && !standalone
}

export async function requestBillNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported'
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission
  }
  return Notification.requestPermission()
}

function snapshotItems(alerts: BillDueAlert[]): DueBillSnapshotItem[] {
  return alerts.map((alert) => ({
    id: alert.id,
    title: billDueTitle(alert),
    body: `${formatMoney(alert.amount)} · due ${alert.nextDueDate}`,
    dueDate: alert.nextDueDate,
  }))
}

/** IndexedDB holds the due-bill snapshot so a cache clear cannot hide upcoming reminders. */
export async function persistDueBillSnapshot(
  subscriptions: readonly Subscription[],
  today: string = todayIsoDate(),
): Promise<void> {
  await saveDueBillSnapshot({
    today,
    permission: notificationPermission(),
    bills: snapshotItems(subscriptionsDueSoon(subscriptions, today)),
  })
}

async function registrationOrNull(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.ready
  } catch {
    return null
  }
}

async function showBillNotification(alert: BillDueAlert): Promise<void> {
  const title = billDueTitle(alert)
  const options: NotificationOptions = {
    body: `${formatMoney(alert.amount)} · due ${alert.nextDueDate}`,
    icon: './icon-192.png',
    badge: './icon-192.png',
    tag: `bento-bill-${alert.id}`,
    data: { url: './#subscriptions' },
  }
  const registration = await registrationOrNull()
  if (registration) {
    await registration.showNotification(title, options)
    return
  }
  if (notificationsSupported() && Notification.permission === 'granted') {
    new Notification(title, options)
  }
}

async function registerBillWakeups(): Promise<void> {
  const registration = await registrationOrNull()
  if (!registration) return
  const periodic = (registration as ServiceWorkerRegistration & { periodicSync?: PeriodicSyncManager })
    .periodicSync
  if (periodic) {
    try {
      await periodic.register(PERIODIC_TAG, { minInterval: 12 * 60 * 60 * 1000 })
    } catch {
      /* Chromium may deny periodic sync until the PWA is installed */
    }
  }
  const sync = (registration as ServiceWorkerRegistration & { sync?: SyncManager }).sync
  if (sync) {
    try {
      await sync.register(SYNC_TAG)
    } catch {
      /* Background Sync is Chromium-only and may be denied */
    }
  }
}

/**
 * When permission is granted, show one local notification per due bill per calendar day.
 * Closed-app iOS delivery still needs a push server; this client stores durable IndexedDB
 * snapshots so Chromium wakeups and later visits can remind without a Cache API copy.
 */
export async function notifyDueBills(
  subscriptions: readonly Subscription[],
  today: string = todayIsoDate(),
): Promise<void> {
  await persistDueBillSnapshot(subscriptions, today)
  if (notificationPermission() !== 'granted') return
  await registerBillWakeups()

  const already = await sentMap()
  const pending = subscriptionsDueSoon(subscriptions, today).filter((alert) => already[alert.id] !== today)
  for (const alert of pending) {
    await showBillNotification(alert)
  }
  if (pending.length > 0) await rememberSent(pending.map((alert) => alert.id), today)
}
