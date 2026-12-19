// Offline cache for the OBD dashboard. Bump VERSION to force an update.
const VERSION = 'obd-v11';
const CORE = ['./', './index.html', './gps.html', './manifest.json', './manifest-gps.json', './icon-192.png', './icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(u => c.add(new Request(u, {mode: u.startsWith('http') ? 'cors' : 'same-origin'})).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Page itself: try the network first so updates arrive, fall back to the cached copy offline.
  if (req.mode === 'navigate' || (url.origin === location.origin && /\/(index|gps)\.html$/.test(url.pathname))) {
    const home = /gps\.html$/.test(url.pathname) ? './gps.html' : './index.html';
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(home, copy)); return r; })
      .catch(() => caches.match(home).then(r => r || caches.match('./'))));
    return;
  }
  // Everything else (library, fonts, icons): cache first, then network, and keep a copy.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return r;
  })));
});
