/* Bill-due helpers imported by the production Workbox worker. Paths stay relative. */
const NOTIFY_DB = 'BentoNotifyDB'
const FINANCE_DB = 'FinanceTrackerDB'
const SNAPSHOT_STORE = 'snapshots'
const SENT_STORE = 'sent'
const SNAPSHOT_ID = 'current'
const SOON_DAYS = 3

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = (event.notification.data && event.notification.data.url) || './#subscriptions'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(target)
          return client.focus()
        }
      }
      return self.clients.openWindow(target)
    }),
  )
})

function openDb(name, version, upgrade) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, version)
    request.onupgradeneeded = () => {
      if (upgrade) upgrade(request.result)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function req(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function todayIso() {
  const date = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function daysUntil(due, today) {
  const start = new Date(`${today}T00:00:00`)
  const end = new Date(`${due}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null
  return Math.round((end.getTime() - start.getTime()) / 86400000)
}

function titleFor(name, days) {
  if (days < 0) return `${name} is overdue`
  if (days === 0) return `${name} is due today`
  if (days === 1) return `${name} is due tomorrow`
  return `${name} is due in ${days} days`
}

async function readNotifyState() {
  const database = await openDb(NOTIFY_DB, 1, (db) => {
    if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) db.createObjectStore(SNAPSHOT_STORE, { keyPath: 'id' })
    if (!db.objectStoreNames.contains(SENT_STORE)) db.createObjectStore(SENT_STORE, { keyPath: 'id' })
  })
  try {
    const snapshot = await req(database.transaction(SNAPSHOT_STORE, 'readonly').objectStore(SNAPSHOT_STORE).get(SNAPSHOT_ID))
    const sentRows = await req(database.transaction(SENT_STORE, 'readonly').objectStore(SENT_STORE).getAll())
    const sent = {}
    for (const row of sentRows || []) sent[row.id] = row.day
    return { snapshot: snapshot || null, sent }
  } finally {
    database.close()
  }
}

async function writeSent(ids, day) {
  if (!ids.length) return
  const database = await openDb(NOTIFY_DB, 1)
  try {
    const tx = database.transaction(SENT_STORE, 'readwrite')
    const store = tx.objectStore(SENT_STORE)
    for (const id of ids) store.put({ id, day })
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    database.close()
  }
}

async function billsFromFinanceDb(today) {
  try {
    const database = await openDb(FINANCE_DB)
    try {
      if (!database.objectStoreNames.contains('subscriptions')) return []
      const rows = await req(database.transaction('subscriptions', 'readonly').objectStore('subscriptions').getAll())
      const bills = []
      for (const sub of rows || []) {
        if (!sub || !sub.active) continue
        const days = daysUntil(sub.nextDueDate, today)
        if (days === null || days > SOON_DAYS) continue
        bills.push({
          id: sub.id,
          title: titleFor(sub.name, days),
          body: `$${Number(sub.amount || 0).toFixed(2)} · due ${sub.nextDueDate}`,
          dueDate: sub.nextDueDate,
        })
      }
      return bills
    } finally {
      database.close()
    }
  } catch {
    return []
  }
}

async function showDueBills() {
  const today = todayIso()
  const { snapshot, sent } = await readNotifyState()
  if (snapshot && snapshot.permission && snapshot.permission !== 'granted') return
  const live = await billsFromFinanceDb(today)
  const bills = live.length > 0 ? live : snapshot && Array.isArray(snapshot.bills) ? snapshot.bills : []
  const pending = bills.filter((bill) => sent[bill.id] !== today)
  for (const bill of pending) {
    await self.registration.showNotification(bill.title, {
      body: bill.body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: `bento-bill-${bill.id}`,
      data: { url: './#subscriptions' },
    })
  }
  await writeSent(
    pending.map((bill) => bill.id),
    today,
  )
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag !== 'bento-bills-due') return
  event.waitUntil(showDueBills())
})

self.addEventListener('sync', (event) => {
  if (event.tag !== 'bento-bills-due') return
  event.waitUntil(showDueBills())
})

/* A future push sender can wake a closed installed PWA; this client has no push server. */
self.addEventListener('push', (event) => {
  let payload = { title: 'Bento', body: 'A subscription bill is soon due.' }
  try {
    if (event.data) payload = { ...payload, ...event.data.json() }
  } catch {
    /* keep the default reminder copy */
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: 'bento-bill-push',
      data: { url: './#subscriptions' },
    }),
  )
})
