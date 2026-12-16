/* Bill-due helpers imported by the production Workbox worker. Paths stay relative. */
const DUE_CACHE = 'bento-due-bills-v1'
const DUE_SNAPSHOT = './due-bills.json'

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

async function showCachedDueBills() {
  const cache = await caches.open(DUE_CACHE)
  const response = await cache.match(DUE_SNAPSHOT)
  if (!response) return
  const payload = await response.json()
  const bills = Array.isArray(payload.bills) ? payload.bills : []
  for (const bill of bills) {
    await self.registration.showNotification(bill.title, {
      body: bill.body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: `bento-bill-${bill.id}`,
      data: { url: './#subscriptions' },
    })
  }
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag !== 'bento-bills-due') return
  event.waitUntil(showCachedDueBills())
})
