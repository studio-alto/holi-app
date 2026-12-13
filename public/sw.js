self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// A no-op fetch handler — some browsers (notably Chrome on Android) only
// treat the app as installable once an active service worker intercepts
// fetches, even without offline caching behind it.
self.addEventListener('fetch', () => {});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }

  const title = data.title || 'HOLÍ';
  const options = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: data.url || '/' },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // La app ya está abierta: la traemos al frente y le pedimos que vaya a
      // la pantalla de la notificación (agua, medicamentos, frase…).
      const screen = new URL(url, self.location.origin).searchParams.get('screen');
      for (const client of windowClients) {
        if ('focus' in client) {
          if (screen) client.postMessage({ type: 'navigate', screen });
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});
