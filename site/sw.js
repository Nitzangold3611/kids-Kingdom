// Small service worker. Its jobs:
// 1. make the punch card and the register installable as apps (their own icon on the home screen);
// 2. let a saved punch card open without internet – the card page, its data and the files it needs are kept
//    (network first: online you always get fresh data; offline you see the last copy, QR included).
// Nothing else is cached; the admin is never touched.
const CACHE = 'kk-card-v1';
const KEEP = (u) => u.origin === location.origin && (/^\/k\//.test(u.pathname) || /^\/api\/card\//.test(u.pathname) || u.pathname === '/api/content' || /^\/assets\//.test(u.pathname) || u.pathname === '/card.html');

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!KEEP(url)) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreVary: true }).then((hit) => hit || Response.error())),
  );
});
