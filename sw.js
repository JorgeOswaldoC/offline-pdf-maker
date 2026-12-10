/**
 * Service Worker — cache-first strategy
 * Pre-caches all app assets on install
 */
const CACHE_NAME = 'ficha-medicion-v80';

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './Manual-Ficharium.pdf?v=80',
  './css/styles.css?v=80',
  './js/app.js?v=80',
  './js/db.js?v=45',
  './js/radon-calculation.js?v=62',
  './js/pdf.js?v=70',
  './js/experiments.js?v=56',
  './js/pdf-preview.js?v=1',
  './js/close-chamber.js?v=80',
  './js/xlsx.js',
  './js/water.js?v=70',
  './js/decimal-input.js?v=75',
  './js/evidence.js?v=80',
  './js/libs/jspdf.umd.min.js',
  './js/libs/jspdf.plugin.autotable.min.js',
  './icons/icon-ficharium.png',
];

// Install: pre-cache all assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(ASSETS.map(asset => new Request(asset, { cache: 'reload' })))
    )
      .then(() => self.skipWaiting())
  );
});

// Activate: delete old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: cache-first, fallback to network
self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  // Only handle same-origin requests
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      // Network fallback
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        // Cache new successful responses
        const cloned = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned));
        return response;
      });
    })
  );
});
