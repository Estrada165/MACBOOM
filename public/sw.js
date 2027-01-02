// Service worker mínimo: hace la app instalable y recibe notificaciones push.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch (e) {}
  event.waitUntil(
    self.registration.showNotification(data.title || 'MacBoom', {
      body: data.body || 'Tu pedido tiene una actualización.',
      icon: '/icon.svg',
      data: { url: data.url || '/' },
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  // Solo se abren enlaces de este mismo sitio
  let url = '/'
  try { const u = new URL(event.notification.data.url, self.location.origin); if (u.origin === self.location.origin) url = u.href } catch (e) {}
  event.waitUntil(self.clients.openWindow(url))
})
