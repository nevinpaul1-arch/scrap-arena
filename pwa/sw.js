// Scrap Arena service worker: the game page loads from the network when online (so updates arrive right away)
// and from the cache when offline. Online play and leaderboards (/api/) always go to the network.
// The game's code and pictures have their content hash in the name, so once fetched they are kept and reused (also offline).
const CACHE = 'scrap-arena-v1', FILES = 'scrap-arena-files';
const HASHED = /\/(assets\/.+-[0-9a-f]{8}\.(webp|avif|jpg|png)|vendor\/[a-z0-9]+-[0-9a-f]{8}\.js|game-[0-9a-f]{8}\.(js|css))$/;
const CORE = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FILES).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./', cp)); } return r; })
      .catch(() => caches.match('./', { ignoreSearch: true })));
    return;
  }
  if (HASHED.test(u.pathname)) {
    e.respondWith(caches.open(FILES).then(c => c.match(req).then(m => m || fetch(req).then(r => { if (r.ok && !r.redirected && !/text\/html/.test(r.headers.get('content-type') || '')) c.put(req, r.clone()).then(() => c.keys()).then(ks => { for (const k of ks.slice(0, Math.max(0, ks.length - 400))) c.delete(k); }); return r; }))));
    return;
  }
  e.respondWith(caches.match(req).then(m => m || fetch(req)));
});
