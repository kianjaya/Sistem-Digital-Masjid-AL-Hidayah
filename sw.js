/* ============================================================================
 * sw.js — Service Worker PWA Sistem Takmir Digital Masjid Al-Hidayah
 * Aset statis: Cache-First + Segarkan di Latar; API GAS: Network-Only
 * ============================================================================ */

const CACHE_VERSION = 'takmir-alhidayah-pwa-v1.1.0';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png',
  './css/style.css',
  './js/config.js',
  './js/ikon.js',
  './js/core.js',
  './js/pdf-export.js',
  './js/demo.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((k) => (k !== CACHE_VERSION ? caches.delete(k) : Promise.resolve()))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  /* Jangan pernah cache panggilan API Google Apps Script, Google OAuth, atau POST */
  if (
    req.method !== 'GET' ||
    url.origin.includes('script.google.com') ||
    url.origin.includes('googleusercontent.com') ||
    url.origin.includes('accounts.google.com') ||
    url.pathname.endsWith('/exec')
  ) {
    return;
  }

  /* Navigasi HTML: Jaringan-dulu dengan cadangan cache offline */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  /* Aset statis: Tampilkan dari cache seketika, perbarui diam-diam di latar */
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
