/* Beautiful Strength service worker (version 0.16.14). Offline-stöd + uppdateringar.
   index.html hämtas alltid från nätet först (med kontroll mot servern), cachen används bara när nätet saknas eller är för långsamt.
   Sidan laddas aldrig om av sig själv. */
const CACHE = 'bs-0.16.14';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
function networkFirst(req, ms) {
  return new Promise(resolve => {
    let done = false; const fallback = () => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('index.html'));
    const t = setTimeout(() => { if (!done) fallback().then(r => { if (r && !done) { done = true; resolve(r); } }); }, ms);
    fetch(req, {cache: 'no-cache'}).then(res => {
      clearTimeout(t); if (done) { if (res.ok) caches.open(CACHE).then(c => c.put(req, res.clone())); return; }
      done = true; if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } resolve(res);
    }).catch(() => { clearTimeout(t); if (!done) { done = true; fallback().then(r => resolve(r || Response.error())); } });
  });
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) { e.respondWith(networkFirst(req, 4000)); return; }
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })));
});
