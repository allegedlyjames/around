/* Offline support. Caches the app itself and its pictures. Never touches accounts or anything on another site. */
const CACHE = 'around-v1'
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './icon.svg'])).then(() => self.skipWaiting())) })
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())) })
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return
  const keep = (res) => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request.mode === 'navigate' ? './' : e.request, copy))) } return res }
  /* Pages: newest first, saved copy if offline. Files: saved copy first, since their names change with their contents. */
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).then(keep).catch(() => caches.match('./')))
  else if (/\/(assets|photos)\/|\.(woff|png|svg)$/.test(url.pathname)) e.respondWith(caches.match(e.request).then((hit) => hit ?? fetch(e.request).then(keep)))
})
