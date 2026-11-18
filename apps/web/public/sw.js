// OLHO Gestão Rural | Service Worker v5 (PWA Instalável + Atualização Imediata do Shell)
const CACHE_NAME = 'olho-rural-shell-v5';
const SHELL_ASSETS = ['/', '/manifest.webmanifest', '/icon-192.svg', '/icon-512.svg'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((oldKey) => caches.delete(oldKey)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function notifyClientsOnlineReady() {
  self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((clients) => {
      for (const client of clients) {
        client.postMessage({ type: 'OLHO_SW_ONLINE_READY' });
      }
    })
    .catch(() => undefined);
}

self.addEventListener('sync', (event) => {
  if (event.tag === 'olho-offline-sync') {
    event.waitUntil(Promise.resolve(notifyClientsOnlineReady()));
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (
    url.pathname.startsWith('/v1/') ||
    url.pathname.startsWith('/api/') ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // Cache-first para bundles estáticos imutáveis do Next.js (abertura instantânea na estrada)
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((networkRes) => {
            const clone = networkRes.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(req, clone))
              .catch(() => undefined);
            return networkRes;
          }),
      ),
    );
    return;
  }

  // Network-first para o shell HTML com fallback imediato ao cache offline
  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        const clone = networkRes.clone();
        caches
          .open(CACHE_NAME)
          .then((cache) => cache.put(req, clone))
          .catch(() => undefined);
        return networkRes;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('/'))),
  );
});
