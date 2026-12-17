/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const SHELL_CACHE = 'ayahpulse-shell-v11';
const ASSETS_CACHE = 'ayahpulse-assets-v9';
const FONTS_CACHE = 'ayahpulse-fonts-v8';
const API_CACHE = 'ayahpulse-api-v9';
const CRITICAL_CACHE_NAME = 'ayahpulse-critical-v2';

const ALLOWED_CACHES = new Set([
  SHELL_CACHE,
  ASSETS_CACHE,
  FONTS_CACHE,
  API_CACHE,
  CRITICAL_CACHE_NAME,
]);

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/ayahpulse-logo.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
];

const SHELL_NETWORK_TIMEOUT_MS = 1800;

function isCacheableResponse(response) {
  return (
    response &&
    response.status === 200 &&
    (response.type === 'basic' || response.type === 'cors' || response.type === 'default')
  );
}

async function fetchWithTimeout(request, timeoutMs) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timerId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(request, controller ? { signal: controller.signal } : undefined);
  } finally {
    if (timerId !== null) clearTimeout(timerId);
  }
}

async function staleWhileRevalidate(event, request, cacheName) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);

  const networkPromise = fetch(request)
    .then((networkResponse) => {
      if (isCacheableResponse(networkResponse)) {
        cache.put(request, networkResponse.clone()).catch(() => {});
      }
      return networkResponse;
    })
    .catch(() => null);

  if (cachedResponse) {
    event.waitUntil(networkPromise);
    return cachedResponse;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) return networkResponse;
  return new Response('{}', {
    status: 503,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const networkResponse = await fetch(request);
  if (isCacheableResponse(networkResponse)) {
    cache.put(request, networkResponse.clone()).catch(() => {});
  }
  return networkResponse;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !ALLOWED_CACHES.has(key)).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (!event.request.url.startsWith('http') || event.request.method !== 'GET') return;
  if (event.request.headers.has('range')) return;
  const url = new URL(event.request.url);

  // Bypass Vite dev internals and HMR
  if (
    url.pathname.startsWith('/@') ||
    url.pathname.includes('/node_modules/') ||
    url.pathname.includes('hot-update')
  ) {
    return;
  }

  // Google Fonts: Cache-first for immutable woff2 font binaries, SWR for font CSS
  if (url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      cacheFirst(event.request, FONTS_CACHE).catch(
        () => new Response('', { status: 504 })
      )
    );
    return;
  }

  if (url.hostname === 'fonts.googleapis.com') {
    event.respondWith(staleWhileRevalidate(event, event.request, FONTS_CACHE));
    return;
  }

  // Same-origin requests
  if (url.origin === self.location.origin) {
    // 1. Hashed Vite static bundles (/assets/*): Cache-first for instant repeat loads
    if (url.pathname.startsWith('/assets/')) {
      event.respondWith(
        cacheFirst(event.request, ASSETS_CACHE).catch(
          () => new Response('Asset unavailable offline', { status: 503 })
        )
      );
      return;
    }

    // 2. Same-origin API endpoints (/api/*): Stale-while-revalidate unless forced refresh
    if (url.pathname.startsWith('/api/')) {
      if (url.searchParams.get('forceRefresh') === 'true') {
        return;
      }
      event.respondWith(staleWhileRevalidate(event, event.request, API_CACHE));
      return;
    }

    // 3. App shell / HTML navigations: fast network race with short timeout + cached fallback
    if (
      event.request.mode === 'navigate' ||
      url.pathname === '/' ||
      url.pathname === '/index.html'
    ) {
      event.respondWith(
        (async () => {
          const shellCache = await caches.open(SHELL_CACHE);
          try {
            const networkResponse = await fetchWithTimeout(
              event.request,
              SHELL_NETWORK_TIMEOUT_MS
            );
            if (isCacheableResponse(networkResponse)) {
              shellCache.put(event.request, networkResponse.clone()).catch(() => {});
              if (url.pathname === '/' || event.request.mode === 'navigate') {
                shellCache.put('/index.html', networkResponse.clone()).catch(() => {});
              }
              return networkResponse;
            }
            if (networkResponse.status >= 500) {
              const cachedOnServerErr =
                (await shellCache.match(event.request)) ||
                (await shellCache.match('/index.html')) ||
                (await shellCache.match('/'));
              if (cachedOnServerErr) return cachedOnServerErr;
            }
            return networkResponse;
          } catch {
            const cached =
              (await shellCache.match(event.request)) ||
              (await shellCache.match('/index.html')) ||
              (await shellCache.match('/'));
            if (cached) return cached;
            return new Response('App unavailable offline', {
              status: 503,
              statusText: 'Service Unavailable',
            });
          }
        })()
      );
      return;
    }

    // 4. Static public icons & manifest: Stale-while-revalidate
    event.respondWith(staleWhileRevalidate(event, event.request, SHELL_CACHE));
    return;
  }

  // External Quran, Hadith, Tafsir, and Prayer APIs: Stale-While-Revalidate (checks critical cache too)
  if (
    url.hostname.includes('alquran.cloud') ||
    url.hostname.includes('aladhan.com') ||
    url.hostname.includes('jsdelivr.net') ||
    url.hostname.includes('api.quran.com')
  ) {
    event.respondWith(
      (async () => {
        const cachedAnywhere = await caches.match(event.request);
        const apiCache = await caches.open(API_CACHE);

        const networkPromise = fetch(event.request)
          .then((networkResponse) => {
            if (isCacheableResponse(networkResponse)) {
              apiCache.put(event.request, networkResponse.clone()).catch(() => {});
            }
            return networkResponse;
          })
          .catch(() => null);

        if (cachedAnywhere) {
          event.waitUntil(networkPromise);
          return cachedAnywhere;
        }

        const networkResponse = await networkPromise;
        if (networkResponse) return networkResponse;
        return new Response('{}', {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      })()
    );
  }
});
