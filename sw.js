/* Magic Bubbles service worker — caches only same-origin static GET assets.
   API/Supabase requests are never intercepted. */
const CACHE = 'magic-bubbles-v3';
const ASSETS = [
  'book.html',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'privacy.html',
  'support.html'
];
/* Premium v3 imagery — cached best-effort so a missing image never
   blocks installation of the app shell. */
const IMAGES = [
  'images/hero.jpg',
  'images/service-regular.jpg',
  'images/service-special.jpg',
  'images/service-vip.jpg',
  'images/cat-car.jpg',
  'images/cat-home.jpg',
  'images/cat-boat.jpg',
  'images/cat-laundry.jpg',
  'images/cat-tint.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS)
        .then(() => Promise.allSettled(IMAGES.map((img) => cache.add(img)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;                    // never touch POST (bookings)
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;     // never touch Supabase/CDN/fonts

  // Network-first for HTML so customers always get the latest app,
  // falling back to cache when offline.
  if (req.mode === 'navigate' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('book.html')))
    );
    return;
  }

  // Cache-first for static assets (icons, manifest).
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((cache) => cache.put(req, copy));
      return res;
    }))
  );
});
