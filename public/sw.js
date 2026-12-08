/* EduReward service worker: app shell + downloaded lesson assets only.
 * API responses (rewards, assessments, dashboards) are never cached.
 */
const SHELL_CACHE = 'edureward-shell-v1';
const LESSON_ASSET_CACHE = 'edureward-lesson-assets-v1';
const SHELL_URLS = ['/', '/app.webmanifest'];

const OFFLINE_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>EduReward — offline</title>
<style>body{font-family:system-ui,sans-serif;background:#f4f6f9;color:#0f1a28;padding:2rem;line-height:1.6}main{max-width:34rem;margin:12vh auto;background:#fff;border:1px solid #cdd6e1;border-radius:16px;padding:1.5rem}h1{font-size:1.3rem}a{color:#0d8b83;font-weight:700}</style>
</head><body><main><h1>You are offline</h1>
<p>Reconnect once to refresh the EduReward app shell. Downloaded lessons stay in this browser's storage.</p>
<p><a href="/downloads">Try My downloaded lessons</a></p></main></body></html>`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      let html = '';
      try {
        const response = await fetch('/', { cache: 'reload' });
        if (response.ok) {
          html = await response.clone().text();
          await cache.put('/', response.clone());
          await cache.put('/index.html', response);
        }
      } catch {
        // Installed while offline: keep whatever shell is already available.
      }

      const discovered = new Set(SHELL_URLS);
      for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)) {
        discovered.add(match[1]);
      }
      for (const match of html.matchAll(/<link[^>]+rel="manifest"[^>]+href="([^"]+)"/g)) {
        discovered.add(match[1]);
      }
      await Promise.allSettled([...discovered].map((url) => cache.add(url).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('edureward-shell-') && key !== SHELL_CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

async function networkFirstNavigation(request) {
  try {
    return await fetch(request);
  } catch {
    const cached =
      (await caches.match(request)) ||
      (await caches.match('/index.html')) ||
      (await caches.match('/'));
    if (cached) return cached;
    return new Response(OFFLINE_HTML, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(SHELL_CACHE);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

// Versioned lesson assets belong to the offline download manager. It writes them
// only after verification; the service worker must never fill this cache itself.
async function versionedLessonAsset(request) {
  try {
    const cache = await caches.open(LESSON_ASSET_CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    return await fetch(request);
  } catch {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (url.pathname.startsWith('/lesson-assets/') && url.searchParams.has('edureward_version')) {
    event.respondWith(versionedLessonAsset(request));
    return;
  }

  if (
    url.pathname.startsWith('/lesson-assets/') ||
    url.pathname.startsWith('/assets/') ||
    url.pathname === '/app.webmanifest' ||
    /\.(?:js|css|svg|png|jpe?g|webp|woff2?)$/i.test(url.pathname)
  ) {
    event.respondWith(cacheFirst(request));
  }
});
