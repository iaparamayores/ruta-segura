const CACHE_NAME = 'ruta-segura-v1';
const SUPABASE_URL = 'https://vqezdcdalprvjdtdrqzx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_5RI8bz70kqj7H2TIX6H8uQ_LlZnQtKO';

const urlsToCache = [
  '/',
  '/index.html',
  '/styles.css',
  '/app.js',
  '/icon-192.png',
  '/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : {};
  
  const options = {
    body: data.body || 'Nueva notificación',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [200, 100, 200],
    data: data.data || {},
    actions: [
      { action: 'abrir', title: 'Abrir app' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'Ruta Segura', options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  
  if (event.action === 'abrir') {
    event.waitUntil(
      clients.matchAll({ type: 'window' }).then(clientList => {
        for (const client of clientList) {
          if ('focus' in client) return client.focus();
        }
        if (clients.openWindow) return clients.openWindow('/');
      })
    );
  }
});

// ⭐ CLAVE: Manejar renovación automática de suscripción
self.addEventListener('pushsubscriptionchange', event => {
  console.log('🔄 [SW-RS] Push subscription changed, updating...');
  
  event.waitUntil(
    self.registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array('BPNYOprLuqwHuw2e00hIGveHLseTtCpqugXJII71hykXjXIcCafEfs_hCeKc2W0OzwtBwnPqQ2VEVyoQDY21eLI')
    })
    .then(newSubscription => {
      console.log('✅ [SW-RS] New subscription obtained');
      
      return self.clients.matchAll().then(clients => {
        clients.forEach(client => {
          client.postMessage({
            type: 'PUSH_SUBSCRIPTION_UPDATED',
            subscription: {
              endpoint: newSubscription.endpoint,
              keys: {
                p256dh: newSubscription.getKey('p256dh') ? btoa(String.fromCharCode(...new Uint8Array(newSubscription.getKey('p256dh')))) : null,
                auth: newSubscription.getKey('auth') ? btoa(String.fromCharCode(...new Uint8Array(newSubscription.getKey('auth')))) : null
              }
            }
          });
        });
      });
    })
    .catch(err => {
      console.error('❌ [SW-RS] Error renewing subscription:', err);
    })
  );
});

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
